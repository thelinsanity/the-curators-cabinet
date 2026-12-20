// CrazyGames SDK v3 Bridge — Strict Host Gating, Deduplicated & Throttled (>=1150ms), Zero-Error Safe
(function() {
  const MIN_GAMEPLAY_INTERVAL_MS = 1150;

  function safeCall(fn) {
    try {
      const res = fn();
      if (res && typeof res.then === "function" && typeof res.catch === "function") {
        res.catch(() => {});
      }
      return res;
    } catch (e) {
      return undefined;
    }
  }

  function shouldInjectRemoteSdk() {
    try {
      if (typeof location === "undefined") return false;
      const isHttp = location.protocol === "http:" || location.protocol === "https:";
      if (!isHttp) return false;
      const onCGHost = /(^|\.)crazygames\./i.test(location.hostname || "");
      const hasCgFlag = /(?:^|[?&])cg=1(?:&|$)/i.test(location.search || "");
      return onCGHost || hasCgFlag;
    } catch (e) {
      return false;
    }
  }

  class CGBridgeClass {
    constructor() {
      this.sdk = null;
      this.sdkReady = false;
      this.sdkLoading = false;
      this.adActive = false;

      // Deduplication + >=1150ms throttle state for gameplayStart / gameplayStop
      this._lastSentGameplayState = null; // "start" | "stop" | null
      this._desiredGameplayState = null;
      this._lastGameplayCallAt = 0;
      this._gameplayTimer = null;

      this.stats = {
        sdkLoaded: false,
        gameplayStartCount: 0,
        gameplayStopCount: 0,
        sdkGameplayStartSent: 0,
        sdkGameplayStopSent: 0,
        happytimeCount: 0,
        rewardedAdsCount: 0,
        midgameAdsCount: 0
      };
      this._initPromise = null;
    }

    init() {
      if (this._initPromise) return this._initPromise;
      this._initPromise = new Promise((resolve) => {
        try {
          if (window.CrazyGames && window.CrazyGames.SDK) {
            this._bootSdk(resolve);
            return;
          }

          if (!shouldInjectRemoteSdk()) {
            resolve(false);
            return;
          }

          this.sdkLoading = true;
          const script = document.createElement("script");
          script.src = "https://sdk.crazygames.com/crazygames-sdk-v3.js";
          script.async = true;
          script.onload = () => {
            this.sdkLoading = false;
            this._bootSdk(resolve);
          };
          script.onerror = () => {
            this.sdkLoading = false;
            resolve(false);
          };
          document.head.appendChild(script);
        } catch (e) {
          this.sdkLoading = false;
          resolve(false);
        }
      });
      return this._initPromise;
    }

    async _bootSdk(resolve) {
      try {
        if (window.CrazyGames && window.CrazyGames.SDK) {
          if (typeof window.CrazyGames.SDK.init === "function") {
            await Promise.resolve(window.CrazyGames.SDK.init()).catch(() => {});
          }
          this.sdk = window.CrazyGames.SDK;
          this.sdkReady = true;
          this.stats.sdkLoaded = true;
          // Flush any gameplay state requested before init completed
          if (this._desiredGameplayState && this._desiredGameplayState !== this._lastSentGameplayState) {
            this._scheduleGameplayState(this._desiredGameplayState);
          }
          resolve(true);
          return;
        }
      } catch (e) {
        // Silent fallback when outside CrazyGames portal
      }
      resolve(false);
    }

    _sendGameplayToSdk(state) {
      if (!this.sdkReady || !this.sdk || !this.sdk.game) return;
      if (state === this._lastSentGameplayState) return;
      this._lastSentGameplayState = state;
      this._lastGameplayCallAt = Date.now();
      if (state === "start") {
        this.stats.sdkGameplayStartSent++;
        if (typeof this.sdk.game.gameplayStart === "function") {
          safeCall(() => this.sdk.game.gameplayStart());
        }
      } else if (state === "stop") {
        this.stats.sdkGameplayStopSent++;
        if (typeof this.sdk.game.gameplayStop === "function") {
          safeCall(() => this.sdk.game.gameplayStop());
        }
      }
    }

    _scheduleGameplayState(state) {
      this._desiredGameplayState = state;
      if (!this.sdkReady || !this.sdk || !this.sdk.game) return;

      // Deduplicate: if desired state matches what was already sent, cancel any pending flip
      if (this._desiredGameplayState === this._lastSentGameplayState) {
        if (this._gameplayTimer) {
          clearTimeout(this._gameplayTimer);
          this._gameplayTimer = null;
        }
        return;
      }

      const now = Date.now();
      const elapsed = now - this._lastGameplayCallAt;

      if (this._lastGameplayCallAt === 0 || elapsed >= MIN_GAMEPLAY_INTERVAL_MS) {
        if (this._gameplayTimer) {
          clearTimeout(this._gameplayTimer);
          this._gameplayTimer = null;
        }
        this._sendGameplayToSdk(this._desiredGameplayState);
        return;
      }

      // Within throttle window: coalesce rapid switches into a single trailing call
      if (!this._gameplayTimer) {
        const waitMs = Math.max(50, MIN_GAMEPLAY_INTERVAL_MS - elapsed + 25);
        this._gameplayTimer = setTimeout(() => {
          this._gameplayTimer = null;
          if (this._desiredGameplayState && this._desiredGameplayState !== this._lastSentGameplayState) {
            this._sendGameplayToSdk(this._desiredGameplayState);
          }
        }, waitMs);
      }
    }

    gameplayStart() {
      this.stats.gameplayStartCount++;
      this._scheduleGameplayState("start");
    }

    gameplayStop() {
      this.stats.gameplayStopCount++;
      this._scheduleGameplayState("stop");
    }

    happytime() {
      this.stats.happytimeCount++;
      if (this.sdkReady && this.sdk && this.sdk.game && typeof this.sdk.game.happytime === "function") {
        safeCall(() => this.sdk.game.happytime());
      }
    }

    _onAdStart() {
      this.adActive = true;
      this.gameplayStop();
      try {
        if (window.CabinetAudio && window.CabinetAudio.pauseForAd) {
          window.CabinetAudio.pauseForAd();
        }
      } catch (e) {}
    }

    _onAdEnd() {
      this.adActive = false;
      try {
        if (window.CabinetAudio && window.CabinetAudio.resumeAfterAd) {
          window.CabinetAudio.resumeAfterAd();
        }
      } catch (e) {}
    }

    _runSimulatedAd(type, label, onFinish) {
      this._onAdStart();
      const overlay = document.getElementById("ad-sim-overlay");
      const titleEl = document.getElementById("ad-sim-title");
      const fillEl = document.getElementById("ad-sim-fill");
      if (overlay && titleEl && fillEl) {
        titleEl.textContent = label || (type === "rewarded" ? "Rewarded Ad — Unlocking..." : "Intermission...");
        fillEl.style.transition = "none";
        fillEl.style.width = "0%";
        overlay.classList.remove("hidden");
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            fillEl.style.transition = "width 1.15s linear";
            fillEl.style.width = "100%";
          });
        });
      }
      setTimeout(() => {
        if (overlay) overlay.classList.add("hidden");
        this._onAdEnd();
        if (typeof onFinish === "function") onFinish();
      }, 1200);
    }

    requestRewardedAd(onReward, onError, label) {
      if (this.adActive) return;
      this.stats.rewardedAdsCount++;

      if (this.sdkReady && this.sdk && this.sdk.ad && typeof this.sdk.ad.requestAd === "function") {
        try {
          const p = this.sdk.ad.requestAd("rewarded", {
            adStarted: () => { this._onAdStart(); },
            adFinished: () => {
              this._onAdEnd();
              if (typeof onReward === "function") onReward();
            },
            adError: (err) => {
              this._onAdEnd();
              if (typeof onError === "function") onError(err);
            }
          });
          if (p && typeof p.catch === "function") p.catch(() => { this._onAdEnd(); });
          return;
        } catch (e) {
          this._onAdEnd();
        }
      }

      // Local / offline / non-CrazyGames simulation using identical lifecycle
      this._runSimulatedAd("rewarded", label || "Sponsor Message — Unlocking Reward...", () => {
        if (typeof onReward === "function") onReward();
      });
    }

    requestMidgameAd(onDone, label) {
      if (this.adActive) {
        if (typeof onDone === "function") onDone();
        return;
      }
      this.stats.midgameAdsCount++;

      if (this.sdkReady && this.sdk && this.sdk.ad && typeof this.sdk.ad.requestAd === "function") {
        try {
          const p = this.sdk.ad.requestAd("midgame", {
            adStarted: () => { this._onAdStart(); },
            adFinished: () => {
              this._onAdEnd();
              if (typeof onDone === "function") onDone();
            },
            adError: () => {
              this._onAdEnd();
              if (typeof onDone === "function") onDone();
            }
          });
          if (p && typeof p.catch === "function") p.catch(() => { this._onAdEnd(); if (typeof onDone === "function") onDone(); });
          return;
        } catch (e) {
          this._onAdEnd();
        }
      }

      // Local / offline / non-CrazyGames simulation using identical lifecycle
      this._runSimulatedAd("midgame", label || "Curator's Intermission...", () => {
        if (typeof onDone === "function") onDone();
      });
    }
  }

  window.CGBridge = new CGBridgeClass();
})();
