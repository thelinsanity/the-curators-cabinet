// Main Game Controller: 3-Chapter Anthology, CrazyGames SDK v3, localStorage Persistence & Portrait Mobile Camera
(function() {
  const Audio = window.CabinetAudio;
  const CG = window.CGBridge;
  const Chapters = window.CabinetChapters;
  const STORAGE_KEY = "curators_cabinet_anthology_v1";

  function formatTime(totalSec) {
    const s = Math.max(0, Math.floor(totalSec || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return m + "m " + String(r).padStart(2, "0") + "s";
  }

  class CuratorsCabinetGame {
    constructor() {
      this.started = false;
      this.completed = false;
      this.activeChapterId = "ch1";
      this.selectedItem = null;
      this.unlockedHintByStage = {}; // stage -> max unlocked tier (1..3)
      this.lastTickMs = performance.now();
      this.lastSaveMs = performance.now();

      // Load persistent anthology data from localStorage (try/catch safe)
      this.saveData = this.loadFromStorage();
      this.activeChapterId = this.saveData.activeChapter || "ch1";
      this.chapter = Chapters.get(this.activeChapterId);
      this.loadChapterRecordIntoRuntime(this.activeChapterId);

      // Camera & Orbit state
      this.viewMode = "orbit";
      this.orbit = {
        azimuth: 0.42,
        targetAzimuth: 0.42,
        elevation: 0.24,
        targetElevation: 0.24,
        radius: 4.55,
        targetRadius: 4.55,
        lookAt: new THREE.Vector3(0, 1.38, 0)
      };
      this.camPos = new THREE.Vector3(2.0, 2.35, 4.1);
      this.camLook = new THREE.Vector3(0, 1.38, 0);

      this.setupRenderer();
      this.cabinet = new window.CabinetScene(this.scene, this.activeChapterId, this.renderer);
      this.syncVisualsFromState(true);
      this.setupInput();
      this.setupUI();
      this.applyChapterUI();
      this.updateTitleScreen();
      this.exposeDebug();

      // Initialize CrazyGames SDK v3 safely
      if (CG && CG.init) CG.init();

      // Apply saved mute state
      if (this.saveData.muted) {
        Audio.setMuted(true);
        const mBtn = document.getElementById("btn-mute");
        if (mBtn) mBtn.textContent = "🔇";
      }

      this.clock = new THREE.Clock();
      this.animate();
    }

    // ---------- localStorage Persistence ----------
    createDefaultChapterRecord(chId) {
      const ch = Chapters.get(chId);
      return {
        state: ch.initialState(),
        inventory: [],
        elapsedSec: 0,
        hintsUsed: 0,
        completed: false,
        bestTimeSec: null,
        unlockedHintByStage: {}
      };
    }

    createDefaultSave() {
      return {
        version: 1,
        activeChapter: "ch1",
        muted: false,
        hasStartedAny: false,
        unlockedChapters: { ch1: true, ch2: false, ch3: false },
        chapters: {
          ch1: this.createDefaultChapterRecord("ch1"),
          ch2: this.createDefaultChapterRecord("ch2"),
          ch3: this.createDefaultChapterRecord("ch3")
        }
      };
    }

    loadFromStorage() {
      const def = this.createDefaultSave();
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return def;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") return def;
        const merged = Object.assign({}, def, parsed);
        merged.unlockedChapters = Object.assign({}, def.unlockedChapters, parsed.unlockedChapters || {});
        merged.unlockedChapters.ch1 = true;
        merged.chapters = Object.assign({}, def.chapters);
        Chapters.ORDER.forEach((id) => {
          const baseRec = this.createDefaultChapterRecord(id);
          const savedRec = parsed.chapters && parsed.chapters[id];
          if (savedRec && typeof savedRec === "object") {
            merged.chapters[id] = Object.assign({}, baseRec, savedRec, {
              state: Object.assign({}, baseRec.state, savedRec.state || {}),
              inventory: Array.isArray(savedRec.inventory) ? savedRec.inventory.slice() : [],
              unlockedHintByStage: Object.assign({}, savedRec.unlockedHintByStage || {})
            });
          }
        });
        return merged;
      } catch (e) {
        return def;
      }
    }

    saveToStorage() {
      try {
        this.saveData.activeChapter = this.activeChapterId;
        this.saveData.muted = !!Audio.muted;
        const rec = this.saveData.chapters[this.activeChapterId];
        if (rec) {
          rec.state = JSON.parse(JSON.stringify(this.state));
          rec.inventory = this.inventory.slice();
          rec.elapsedSec = this.elapsedSec;
          rec.hintsUsed = this.hintsUsed;
          rec.completed = this.completed;
          rec.unlockedHintByStage = Object.assign({}, this.unlockedHintByStage);
        }
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.saveData));
      } catch (e) {
        // Ignore storage quota or private browsing errors
      }
    }

    resetAllProgress() {
      try { window.localStorage.removeItem(STORAGE_KEY); } catch (e) {}
      this.saveData = this.createDefaultSave();
      this.switchChapter("ch1", false, true);
      this.started = false;
      this.closeModals();
      document.getElementById("hud").classList.add("hidden");
      document.getElementById("title-screen").classList.remove("hidden");
      this.updateTitleScreen();
      this.toast("Saved progress cleared.");
    }

    loadChapterRecordIntoRuntime(chId) {
      const rec = this.saveData.chapters[chId] || this.createDefaultChapterRecord(chId);
      this.saveData.chapters[chId] = rec;
      this.state = JSON.parse(JSON.stringify(rec.state));
      this.inventory = Array.isArray(rec.inventory) ? rec.inventory.slice() : [];
      this.elapsedSec = rec.elapsedSec || 0;
      this.hintsUsed = rec.hintsUsed || 0;
      this.completed = !!rec.completed;
      this.unlockedHintByStage = Object.assign({}, rec.unlockedHintByStage || {});
      this.selectedItem = null;
    }

    getChapterProgressPct(chId) {
      const rec = this.saveData.chapters[chId];
      if (!rec) return 0;
      if (rec.completed) return 100;
      const s = rec.state;
      let done = 0;
      if (s.lotusSolved) done++;
      if (s.dialSolved) done++;
      if (s.hasLens && s.hasWeights) done++;
      if (s.scaleSolved) done++;
      if (s.vaultSolved) done++;
      return Math.round((done / 5) * 100);
    }

    // ---------- Renderer & Responsive Portrait Camera ----------
    setupRenderer() {
      const container = document.getElementById("canvas-wrap");
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x0c0a0b);
      this.scene.fog = new THREE.FogExp2(0x0c0a0b, 0.075);

      this.camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 45);
      this.updateCameraProjection();
      this.camera.position.copy(this.camPos);

      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 0.96;
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      container.appendChild(this.renderer.domElement);

      // True AAA Post-Processing: EffectComposer + SSAOPass + UnrealBloomPass + OutputPass
      this.composer = null;
      this.ssaoPass = null;
      this.bloomPass = null;
      if (window.THREE_ADDONS && window.THREE_ADDONS.EffectComposer) {
        const { EffectComposer, RenderPass, SSAOPass, UnrealBloomPass, OutputPass } = window.THREE_ADDONS;
        const w = window.innerWidth;
        const h = window.innerHeight;
        this.composer = new EffectComposer(this.renderer);
        this.composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        this.composer.setSize(w, h);

        const renderPass = new RenderPass(this.scene, this.camera);
        this.composer.addPass(renderPass);

        this.ssaoPass = new SSAOPass(this.scene, this.camera, w, h);
        this.ssaoPass.kernelRadius = 0.36;
        this.ssaoPass.minDistance = 0.0012;
        this.ssaoPass.maxDistance = 0.085;
        this.ssaoPass.output = SSAOPass.OUTPUT.Default;
        this.composer.addPass(this.ssaoPass);

        this.bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.18, 0.35, 0.98);
        this.composer.addPass(this.bloomPass);

        const outputPass = new OutputPass();
        this.composer.addPass(outputPass);
      }

      window.addEventListener("resize", () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        this.updateCameraProjection();
        this.renderer.setSize(w, h);
        if (this.composer) {
          this.composer.setSize(w, h);
          if (this.ssaoPass) this.ssaoPass.setSize(w, h);
          if (this.bloomPass) this.bloomPass.setSize(w, h);
        }
      });
    }

    isPortrait() {
      return (window.innerWidth / Math.max(1, window.innerHeight)) < 1.0;
    }

    updateCameraProjection() {
      const aspect = window.innerWidth / Math.max(1, window.innerHeight);
      this.camera.aspect = aspect;
      // Widen FOV to ~60 deg on mobile portrait so cabinet + side markers never crop
      this.camera.fov = aspect < 1.0 ? 60 : 40;
      this.camera.updateProjectionMatrix();
    }

    getEffectiveOrbitRadius(baseRadius) {
      const aspect = window.innerWidth / Math.max(1, window.innerHeight);
      if (aspect >= 1.0) return this.activeChapterId === "ch1" ? baseRadius : baseRadius * 1.24;
      // Pull back orbit camera gently in portrait so side markers at x=+-1.32 stay well inside 390px width
      const factor = Math.min(1.38, Math.max(1.06, 0.62 / Math.max(aspect, 0.42)));
      return baseRadius * factor;
    }

    getEffectiveViewPos(v) {
      const p = new THREE.Vector3(v.pos[0], v.pos[1], v.pos[2]);
      const t = new THREE.Vector3(v.target[0], v.target[1], v.target[2]);
      if (this.isPortrait()) {
        const dir = p.clone().sub(t).multiplyScalar(1.24);
        p.copy(t).add(dir);
      }
      return { pos: p, target: t };
    }

    // ---------- Visual Sync from Saved / Current State ----------
    syncVisualsFromState(instant = true) {
      const s = this.state;
      const a = this.cabinet.animState;
      const ch = this.chapter;

      if (this.activeChapterId === "ch1") {
        for (let i = 0; i < 4; i++) {
          a.stripTargetY[i] = (s.lotusOffsets?.[i] || 0) * 0.085;
          if (instant) a.stripY[i] = a.stripTargetY[i];
        }
        for (let i = 0; i < 5; i++) {
          a.ringTargetRot[i] = (s.ringIndices?.[i] || 0) * (Math.PI * 2 / 5);
          if (instant) a.ringRot[i] = a.ringTargetRot[i];
        }
        const total = (s.placedWeights || []).reduce((acc, w) => acc + w, 0);
        const diff = total - ch.targetWeight;
        a.balanceTargetTilt = Math.max(-0.28, Math.min(0.28, diff * 0.04));
        if (instant) a.balanceTilt = a.balanceTargetTilt;
        if (this.cabinet.placedWeightMeshes) {
          ch.weightValues.forEach((wv, idx) => {
            const m = this.cabinet.placedWeightMeshes[idx];
            if (m) m.visible = (s.placedWeights || []).includes(wv);
          });
        }
      } else if (this.activeChapterId === "ch2") {
        const steps = s.gearSteps || [4, 1, 1];
        for (let i = 0; i < 3; i++) {
          a.ch2GearTargetRot[i] = -steps[i] * (Math.PI / 3);
          if (instant) a.ch2GearRot[i] = a.ch2GearTargetRot[i];
        }
        const pIdx = s.planetIndices || [2, 4, 5, 1];
        for (let i = 0; i < 4; i++) {
          a.ch2PlanetTargetRot[i] = pIdx[i] * (Math.PI / 3);
          if (instant) a.ch2PlanetRot[i] = a.ch2PlanetTargetRot[i];
        }
        a.ch2QuadrantTargetDeg = typeof s.quadrantDeg === "number" ? s.quadrantDeg : 6;
        if (instant) a.ch2QuadrantDeg = a.ch2QuadrantTargetDeg;
      } else if (this.activeChapterId === "ch3") {
        const board = s.jadeTiles || [1, 3, 5, 4, 2, 0, 7, 8, 6];
        a.ch3TileTargetPos = {};
        if (this.cabinet._ch3CellXY) {
          board.forEach((num, idx) => {
            if (num > 0) {
              const xy = this.cabinet._ch3CellXY(idx);
              a.ch3TileTargetPos[num] = xy;
              if (instant && this.cabinet.ch3Tiles && this.cabinet.ch3Tiles[num]) {
                this.cabinet.ch3Tiles[num].position.x = xy.x;
                this.cabinet.ch3Tiles[num].position.y = xy.y;
              }
            }
          });
        }
        a.ch3CenserLit = s.dialUnlocked ? 1 : 0;
        a.ch3SmokeReveal = s.dialSolved ? 1 : 0;
        const vents = s.ventRings || [1, 2, 3];
        for (let i = 0; i < 3; i++) {
          a.ch3VentTargetRot[i] = vents[i] * (Math.PI / 2);
          if (instant) a.ch3VentRot[i] = a.ch3VentTargetRot[i];
        }
        this._syncCh3CrucibleVisuals();
      }

      a.drawerOpen = s.lotusSolved ? 1 : 0;
      if (this.cabinet.drawerKeyGroup) this.cabinet.drawerKeyGroup.visible = !s.hasKey;
      if (this.cabinet.drawerJournalGroup) this.cabinet.drawerJournalGroup.visible = !s.hasJournal;

      a.keyInserted = s.dialUnlocked ? 1 : 0;
      a.coverOpen = s.dialUnlocked ? 1 : 0;
      a.topLidOpen = s.dialSolved ? 1 : 0;
      this.cabinet.setHotspotVisible("top", !!s.dialSolved);

      if (this.cabinet.topLensGroup) this.cabinet.topLensGroup.visible = !s.hasLens;
      if (this.cabinet.topWeightsGroup) this.cabinet.topWeightsGroup.visible = !s.hasWeights;
      const lensBtn = document.getElementById("btn-lens");
      if (lensBtn) lensBtn.classList.toggle("hidden", !s.hasLens);

      a.gearsSpinning = !!s.scaleSolved;
      a.doorsOpen = s.scaleSolved ? 1 : 0;
      this.cabinet.setHotspotVisible("vault", !!s.scaleSolved);

      const tLen = ch.tumblers.length;
      const tStep = (Math.PI * 2) / tLen;
      for (let i = 0; i < tLen; i++) {
        a.tumblerTargetRot[i] = (s.tumblerIndices?.[i] || 0) * tStep;
        if (instant) a.tumblerRot[i] = a.tumblerTargetRot[i];
      }
      a.vaultLidOpen = s.vaultSolved ? 1 : 0;

      // Lens state
      this.setLensInstant(!!s.lensActive);

      if (instant) {
        if (this.cabinet.drawerGroup) {
          const baseZ = this.activeChapterId === "ch2" ? 0.92 : 0.68;
          this.cabinet.drawerGroup.position.z = baseZ + a.drawerOpen * 0.54;
        }
        if (this.cabinet.dialCoverPivot) this.cabinet.dialCoverPivot.rotation.y = a.coverOpen * 2.25;
        if (this.cabinet.topLidPivot) this.cabinet.topLidPivot.rotation.x = -a.topLidOpen * 1.45;
        if (this.cabinet.leftDoorPivot) this.cabinet.leftDoorPivot.rotation.y = -a.doorsOpen * 1.90;
        if (this.cabinet.rightDoorPivot) this.cabinet.rightDoorPivot.rotation.y = a.doorsOpen * 1.90;
        if (this.cabinet.vaultLidPivot) this.cabinet.vaultLidPivot.rotation.x = -a.vaultLidOpen * 1.68;
        if (a.doorsOpen > 0.08 && this.cabinet.frontInkMesh) this.cabinet.frontInkMesh.visible = false;
      }

      this.renderInventory();
    }

    _syncCh3CrucibleVisuals() {
      if (this.activeChapterId !== "ch3") return;
      const s = this.state;
      const a = this.cabinet.animState;
      const pours = s.cruciblePours || [];
      a.ch3CrucibleLevel = pours.length;
      if (this.cabinet.ch3CrucibleMat) {
        if (s.scaleSolved) {
          this.cabinet.ch3CrucibleMat.color.setHex(0x66ffbb);
          this.cabinet.ch3CrucibleMat.emissive.setHex(0x28c77a);
          this.cabinet.ch3CrucibleMat.emissiveIntensity = 1.1;
        } else if (pours.length === 2) {
          this.cabinet.ch3CrucibleMat.color.setHex(0x9fd4ff);
          this.cabinet.ch3CrucibleMat.emissive.setHex(0x3a6ea8);
          this.cabinet.ch3CrucibleMat.emissiveIntensity = 0.85;
        } else if (pours.length === 1) {
          this.cabinet.ch3CrucibleMat.color.setHex(0xe64533);
          this.cabinet.ch3CrucibleMat.emissive.setHex(0x8a1c12);
          this.cabinet.ch3CrucibleMat.emissiveIntensity = 0.8;
        } else {
          this.cabinet.ch3CrucibleMat.color.setHex(0x1d2624);
          this.cabinet.ch3CrucibleMat.emissive.setHex(0x0a1412);
          this.cabinet.ch3CrucibleMat.emissiveIntensity = 0.45;
        }
      }
      if (this.cabinet.ch3Bubbles && pours.length === 0) {
        this.cabinet.ch3Bubbles.forEach(b => { b.visible = false; });
      }
      if (this.cabinet.ch3VerandaFlasks) {
        const ids = ["e1", "e2", "e3"];
        this.cabinet.ch3VerandaFlasks.forEach((f, idx) => {
          f.visible = !!s.hasWeights && !pours.includes(ids[idx]);
        });
      }
    }

    // ---------- Input ----------
    setupInput() {
      const dom = this.renderer.domElement;
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();

      let isDown = false;
      let moved = false;
      let startX = 0, startY = 0;
      let lastX = 0, lastY = 0;

      const onDown = (e) => {
        if (!this.started || this.isModalOpen()) return;
        Audio.init();
        isDown = true;
        moved = false;
        const p = e.touches ? e.touches[0] : e;
        startX = lastX = p.clientX;
        startY = lastY = p.clientY;
      };

      const onMove = (e) => {
        if (!isDown || !this.started || this.isModalOpen()) return;
        const p = e.touches ? e.touches[0] : e;
        const dx = p.clientX - lastX;
        const dy = p.clientY - lastY;
        lastX = p.clientX; lastY = p.clientY;

        if (Math.hypot(p.clientX - startX, p.clientY - startY) > 6) moved = true;

        if (this.viewMode === "orbit" && moved) {
          this.orbit.targetAzimuth -= dx * 0.0085;
          this.orbit.targetElevation = Math.max(-0.08, Math.min(1.05, this.orbit.targetElevation + dy * 0.0065));
        }
      };

      const onUp = (e) => {
        if (!isDown) return;
        isDown = false;
        if (!moved && this.started && !this.isModalOpen()) {
          const p = e.changedTouches ? e.changedTouches[0] : e;
          const rect = dom.getBoundingClientRect();
          pointer.x = ((p.clientX - rect.left) / rect.width) * 2 - 1;
          pointer.y = -((p.clientY - rect.top) / rect.height) * 2 + 1;

          raycaster.setFromCamera(pointer, this.camera);
          const hits = raycaster.intersectObjects(this.cabinet.clickables, false);
          for (const h of hits) {
            if (!this.isObjectVisible(h.object)) continue;
            const { action, meta } = h.object.userData;
            if (action === "zoom_view" && this.viewMode !== "orbit") continue;
            this.handleAction(action, meta);
            break;
          }
        }
      };

      dom.addEventListener("mousedown", onDown);
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
      dom.addEventListener("touchstart", onDown, { passive: true });
      window.addEventListener("touchmove", onMove, { passive: true });
      window.addEventListener("touchend", onUp, { passive: true });

      dom.addEventListener("wheel", (e) => {
        if (!this.started || this.viewMode !== "orbit" || this.isModalOpen()) return;
        this.orbit.targetRadius = Math.max(3.2, Math.min(6.2, this.orbit.targetRadius + e.deltaY * 0.003));
      }, { passive: true });

      // Cursor hover feedback
      dom.addEventListener("mousemove", (e) => {
        if (!this.started || isDown || this.isModalOpen()) return;
        const rect = dom.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, this.camera);
        const hits = raycaster.intersectObjects(this.cabinet.clickables, false);
        const hit = hits.find(h => this.isObjectVisible(h.object) && (h.object.userData.action !== "zoom_view" || this.viewMode === "orbit"));
        dom.style.cursor = hit ? "pointer" : (this.viewMode === "orbit" ? "grab" : "default");
      });

      // Keyboard shortcuts
      window.addEventListener("keydown", (e) => {
        const k = e.key.toLowerCase();
        if (k === "m") {
          this.toggleMute();
          return;
        }
        if (!this.started) return;
        if (e.key === "Escape") {
          if (this.isModalOpen()) this.closeModals();
          else if (this.viewMode !== "orbit") this.setView("orbit");
        } else if (k === "l" && this.state.hasLens) {
          this.toggleLens();
        } else if (k === "h") {
          this.openHintModal();
        } else if (k === "j") {
          this.toggleJournal();
        }
      });
    }

    isObjectVisible(obj) {
      let cur = obj;
      while (cur) {
        if (!cur.visible) return false;
        cur = cur.parent;
      }
      return true;
    }

    // ---------- UI Wiring ----------
    setupUI() {
      document.getElementById("btn-start").addEventListener("click", () => {
        Audio.init();
        Audio.playBrassClick(1.0);
        this.startGameplay();
      });

      document.getElementById("btn-title-chapters").addEventListener("click", () => {
        Audio.init();
        Audio.playBrassClick(1.05);
        this.openChapterHub();
      });

      document.getElementById("btn-reset-progress").addEventListener("click", () => {
        this.resetAllProgress();
      });

      document.getElementById("btn-chapters").addEventListener("click", () => {
        Audio.playBrassClick(1.05);
        this.openChapterHub();
      });
      document.getElementById("btn-close-chapters").addEventListener("click", () => this.closeModals());

      document.getElementById("btn-back").addEventListener("click", () => {
        Audio.playBrassClick(0.8);
        this.setView("orbit");
      });

      document.getElementById("btn-lens").addEventListener("click", () => this.toggleLens());
      document.getElementById("btn-journal").addEventListener("click", () => this.toggleJournal());
      document.getElementById("btn-close-journal").addEventListener("click", () => this.closeModals());
      document.getElementById("btn-hint").addEventListener("click", () => this.openHintModal());
      document.getElementById("btn-close-hint").addEventListener("click", () => this.closeModals());

      document.getElementById("btn-hint-reward").addEventListener("click", () => this.requestHintUpgradeAd());

      document.getElementById("btn-mute").addEventListener("click", () => this.toggleMute());

      document.getElementById("btn-comp-chapters").addEventListener("click", () => {
        this.closeModals();
        this.openChapterHub();
      });

      document.getElementById("btn-replay").addEventListener("click", () => {
        CG.requestMidgameAd(() => {
          this.replayCurrentChapter();
        }, "Preparing Cabinet...");
      });

      document.getElementById("btn-next-chapter").addEventListener("click", () => {
        const nextId = this.chapter.completion.nextChapter;
        if (!nextId) {
          this.closeModals();
          this.openChapterHub();
          return;
        }
        CG.requestMidgameAd(() => {
          this.switchChapter(nextId, true, false);
        }, "Opening Next Chapter...");
      });
    }

    startGameplay() {
      this.started = true;
      this.saveData.hasStartedAny = true;
      this.lastTickMs = performance.now();
      document.getElementById("title-screen").classList.add("hidden");
      document.getElementById("hud").classList.remove("hidden");
      this.closeModals();
      this.saveToStorage();
      CG.gameplayStart();
      this.toast("Chapter " + this.chapter.roman + ": " + this.chapter.title + " — Drag to orbit & click glowing brass markers.");
    }

    toggleMute() {
      Audio.init();
      Audio.setMuted(!Audio.muted);
      const btn = document.getElementById("btn-mute");
      if (btn) btn.textContent = Audio.muted ? "🔇" : "🔊";
      this.saveToStorage();
    }

    applyChapterUI() {
      const ch = this.chapter;
      const lensOverlayLabel = document.getElementById("lens-overlay-label");
      if (lensOverlayLabel) lensOverlayLabel.textContent = ch.lensLabel;
      const lensBtnLabel = document.getElementById("lens-btn-label");
      if (lensBtnLabel) lensBtnLabel.textContent = ch.lensBtnName;
      const jTitle = document.getElementById("journal-title");
      if (jTitle) jTitle.textContent = ch.journalTitle;
      const vLabel = document.getElementById("view-label");
      if (vLabel && this.viewMode === "orbit") {
        vLabel.textContent = "Ch. " + ch.roman + " · " + ch.title;
      }
    }

    updateTitleScreen() {
      const hasProgress = this.saveData.hasStartedAny || Chapters.ORDER.some(id => this.getChapterProgressPct(id) > 0);
      const btnStart = document.getElementById("btn-start");
      const btnReset = document.getElementById("btn-reset-progress");
      if (btnStart) {
        btnStart.textContent = hasProgress ? ("Continue Ch. " + this.chapter.roman) : "Examine Cabinet";
      }
      if (btnReset) {
        btnReset.classList.toggle("hidden", !hasProgress);
      }
    }

    // ---------- 3-Chapter Anthology Hub ----------
    openChapterHub() {
      this.closeModals(true);
      CG.gameplayStop();
      this.renderChapterHub();
      document.getElementById("chapter-hub-modal").classList.remove("hidden");
    }

    renderChapterHub() {
      const grid = document.getElementById("chapter-grid");
      grid.innerHTML = "";
      Chapters.ORDER.forEach((id, idx) => {
        const ch = Chapters.get(id);
        const unlocked = !!this.saveData.unlockedChapters[id];
        const rec = this.saveData.chapters[id];
        const pct = this.getChapterProgressPct(id);
        const isCurrent = id === this.activeChapterId;

        const card = document.createElement("div");
        card.className = "chapter-card" + (isCurrent ? " active-ch" : "") + (!unlocked ? " locked-ch" : "");

        const statusText = rec && rec.completed
          ? "✓ Completed" + (rec.bestTimeSec != null ? " · Best " + formatTime(rec.bestTimeSec) : "")
          : (unlocked ? (pct > 0 ? pct + "% Solved" : "Unlocked · Ready") : "🔒 Locked");

        card.innerHTML = `
          <div>
            <div class="ch-era" style="color:${ch.badgeColor}">Chapter ${ch.roman} · ${ch.era}</div>
            <div class="ch-title">${ch.title}</div>
            <div class="ch-sub">${ch.subtitle}</div>
            <div class="ch-desc">${ch.tagline}</div>
          </div>
          <div>
            <div class="ch-meta"><span>${statusText}</span><span>5 Mechanisms</span></div>
            <div class="ch-actions" style="margin-top:8px;"></div>
          </div>
        `;

        const actionsEl = card.querySelector(".ch-actions");
        if (unlocked) {
          const btn = document.createElement("button");
          btn.className = isCurrent ? "btn-gold" : "btn-secondary";
          btn.textContent = isCurrent && this.started ? "Resume Cabinet" : (pct > 0 && !rec.completed ? "Continue (" + pct + "%)" : "Play Chapter " + ch.roman);
          btn.onclick = () => {
            Audio.init();
            Audio.playBrassClick(1.1);
            if (isCurrent && this.started) {
              this.closeModals();
              return;
            }
            const shouldMidgame = this.started && !isCurrent;
            if (shouldMidgame) {
              CG.requestMidgameAd(() => this.switchChapter(id, true, false), "Opening Chapter " + ch.roman + "...");
            } else {
              this.switchChapter(id, true, false);
            }
          };
          actionsEl.appendChild(btn);
        } else {
          const adBtn = document.createElement("button");
          adBtn.className = "btn-ad";
          adBtn.textContent = "🎬 Unlock Early — Watch Ad";
          adBtn.onclick = () => {
            Audio.init();
            CG.requestRewardedAd(() => {
              this.saveData.unlockedChapters[id] = true;
              this.saveToStorage();
              Audio.playPickup();
              this.toast("Chapter " + ch.roman + " unlocked! Entering " + ch.title + "...");
              this.switchChapter(id, true, false);
            }, () => {
              this.toast("Ad could not load right now — try again or complete Chapter " + Chapters.get(Chapters.ORDER[idx - 1]).roman + ".");
            }, "Unlocking Chapter " + ch.roman + " Early...");
          };
          const note = document.createElement("div");
          note.style.cssText = "font-size:11px; color:#bfa478; text-align:center;";
          note.textContent = "or complete Chapter " + Chapters.get(Chapters.ORDER[idx - 1]).roman;
          actionsEl.appendChild(adBtn);
          actionsEl.appendChild(note);
        }

        grid.appendChild(card);
      });
    }

    switchChapter(chId, startImmediately = true, silent = false) {
      this.saveToStorage();
      this.activeChapterId = chId;
      this.chapter = Chapters.get(chId);
      this.loadChapterRecordIntoRuntime(chId);
      this.cabinet.loadChapter(chId);
      this.viewMode = "orbit";
      this.orbit.azimuth = this.orbit.targetAzimuth = 0.42;
      this.orbit.elevation = this.orbit.targetElevation = 0.24;
      this.orbit.radius = this.orbit.targetRadius = 4.55;
      this.syncVisualsFromState(true);
      this.applyChapterUI();
      this.updateTitleScreen();
      this.setView("orbit");
      this.closeModals();
      this.saveToStorage();
      if (startImmediately) {
        this.startGameplay();
      } else if (!silent) {
        this.toast("Loaded Chapter " + this.chapter.roman + ": " + this.chapter.title);
      }
    }

    replayCurrentChapter() {
      const prevBest = this.saveData.chapters[this.activeChapterId]?.bestTimeSec ?? null;
      const fresh = this.createDefaultChapterRecord(this.activeChapterId);
      fresh.bestTimeSec = prevBest;
      this.saveData.chapters[this.activeChapterId] = fresh;
      this.loadChapterRecordIntoRuntime(this.activeChapterId);
      this.cabinet.loadChapter(this.activeChapterId);
      this.syncVisualsFromState(true);
      this.setView("orbit");
      this.closeModals();
      this.started = true;
      this.lastTickMs = performance.now();
      document.getElementById("title-screen").classList.add("hidden");
      document.getElementById("hud").classList.remove("hidden");
      this.saveToStorage();
      CG.gameplayStart();
      this.toast("Chapter " + this.chapter.roman + " reset — good luck!");
    }

    isModalOpen() {
      return !document.getElementById("journal-modal").classList.contains("hidden")
          || !document.getElementById("hint-modal").classList.contains("hidden")
          || !document.getElementById("chapter-hub-modal").classList.contains("hidden")
          || !document.getElementById("completion-screen").classList.contains("hidden");
    }

    closeModals(skipResume = false) {
      const wasOpen = this.isModalOpen();
      document.getElementById("journal-modal").classList.add("hidden");
      document.getElementById("hint-modal").classList.add("hidden");
      document.getElementById("chapter-hub-modal").classList.add("hidden");
      document.getElementById("completion-screen").classList.add("hidden");
      if (!skipResume && wasOpen && this.started && !this.completed) {
        CG.gameplayStart();
      }
    }

    setView(mode) {
      this.viewMode = mode;
      const backBtn = document.getElementById("btn-back");
      const label = document.getElementById("view-label");
      if (mode === "orbit") {
        backBtn.classList.add("hidden");
        label.textContent = "Ch. " + this.chapter.roman + " · " + this.chapter.title;
      } else {
        backBtn.classList.remove("hidden");
        label.textContent = this.chapter.views[mode].label;
      }
      this.updateContextBanner();
    }

    updateContextBanner() {
      const el = document.getElementById("context-banner");
      const s = this.state;
      const ch = this.chapter;
      let msg = "";
      if (this.activeChapterId === "ch1") {
        if (this.viewMode === "inlay" && !s.lotusSolved) {
          msg = "Click the 4 vertical strips to align the mother-of-pearl lotus inlay.";
        } else if (this.viewMode === "elements") {
          if (!s.dialUnlocked) msg = s.hasKey ? "Select the Brass Key below, then click the keyhole." : "A locked brass plate. Search the lower front drawer first.";
          else if (!s.dialSolved) msg = "Rings (Outer → Inner): " + s.ringIndices.map(i => ch.rings[i].name).join(" · ");
        } else if (this.viewMode === "scale" && !s.scaleSolved) {
          const sum = (s.placedWeights || []).reduce((a, b) => a + b, 0);
          msg = "Right Pan: " + sum + " " + ch.targetWeightUnit + " — Select weights to place, or click pan to clear.";
        } else if (this.viewMode === "vault" && !s.vaultSolved) {
          msg = "Cylinders: " + s.tumblerIndices.map(i => ch.tumblers[i].sym + " " + ch.tumblers[i].label).join("  |  ");
        }
      } else if (this.activeChapterId === "ch2") {
        if (this.viewMode === "inlay" && !s.lotusSolved) {
          const off = (s.gearSteps || [4,1,1]).map(v => (v * 60) + "°").join(" · ");
          msg = "Meshed Eclipse Gears — Turning one counter-rotates its neighbor. Align all 3 to 0° (now: " + off + ").";
        } else if (this.viewMode === "elements") {
          if (!s.dialUnlocked) msg = s.hasKey ? "Select Celestial Key below, then click the brass clasp." : "Locked Celestial Orrery — solve the Front Meshed Gears first.";
          else if (!s.dialSolved) {
            const stations = ["XII", "II", "IV", "VI", "VIII", "X"];
            const cur = (s.planetIndices || [2,4,5,1]).map((v, i) => ch.planets[i].sym + " " + stations[v]).join("  ·  ");
            msg = "Planetary Orrery (Target: ☿ XII · ♀ II · ♂ IV · ♃ VIII) — Now: " + cur;
          }
        } else if (this.viewMode === "scale" && !s.scaleSolved) {
          msg = "Meridian Brass Quadrant: " + s.quadrantDeg + "° N — Click -1° / +1° / +5° brass vernier knobs to calibrate Huế latitude.";
        } else if (this.viewMode === "vault" && !s.vaultSolved) {
          msg = "Constellations: " + s.tumblerIndices.map(i => ch.tumblers[i].sym + " " + ch.tumblers[i].label).join("  |  ");
        }
      } else if (this.activeChapterId === "ch3") {
        if (this.viewMode === "inlay" && !s.lotusSolved) {
          msg = "3×3 Sliding Jade Tile Seal — Click any tile adjacent to the empty slot to order I–VIII.";
        } else if (this.viewMode === "elements") {
          if (!s.dialUnlocked) msg = s.hasKey ? "Select Flint Striker below, then click the hanging Brass Incense Censer." : "Unlit Brass Incense Censer — solve the Front 3×3 Jade Tiles first.";
          else if (!s.dialSolved) {
            const vStr = (s.ventRings || [1,2,3]).map(v => (v * 90) + "°").join(" · ");
            msg = "Embers lit! Click the 3 brass smoke vent rings to align all notches to 0° (now: " + vStr + ").";
          }
        } else if (this.viewMode === "scale" && !s.scaleSolved) {
          const n = (s.cruciblePours || []).length;
          msg = "Alchemy Crucible (" + n + "/3 elixirs poured) — Select an elixir vial (or click a flask) to pour in exact transmutation order.";
        } else if (this.viewMode === "vault" && !s.vaultSolved) {
          msg = "Cinnabar Tri-Lock: " + s.tumblerIndices.map(i => ch.tumblers[i].sym + " " + ch.tumblers[i].label).join("  |  ");
        }
      }
      el.textContent = msg;
      el.classList.toggle("hidden", !msg);
    }

    toast(text) {
      const el = document.getElementById("toast");
      el.textContent = text;
      el.classList.remove("faded");
      el.classList.add("show");
      clearTimeout(this._toastTimer);
      const isOnboarding = /Drag to orbit/.test(text);
      this._toastTimer = setTimeout(() => { el.classList.remove("show"); el.classList.add("faded"); }, isOnboarding ? 4500 : 4200);
      if (isOnboarding && !this._toastDismissBound) {
        this._toastDismissBound = true;
        const dismiss = () => {
          const t = document.getElementById("toast");
          if (/Drag to orbit/.test(t.textContent || "")) { clearTimeout(this._toastTimer); t.classList.remove("show"); t.classList.add("faded"); }
        };
        window.addEventListener("pointerdown", dismiss, { passive: true });
        window.addEventListener("keydown", dismiss, { passive: true });
      }
    }

    addInventoryItem(id) {
      if (!this.inventory.includes(id)) this.inventory.push(id);
      this.renderInventory();
      this.saveToStorage();
    }

    removeInventoryItem(id) {
      this.inventory = this.inventory.filter(x => x !== id);
      if (this.selectedItem === id) this.selectedItem = null;
      this.renderInventory();
      this.saveToStorage();
    }

    renderInventory() {
      const wrap = document.getElementById("inventory-slots");
      wrap.innerHTML = "";
      if (!this.inventory.length) {
        wrap.innerHTML = '<div class="inv-empty">No items collected yet</div>';
        return;
      }
      this.inventory.forEach(id => {
        const meta = this.chapter.items[id];
        if (!meta) return;
        const btn = document.createElement("button");
        btn.className = "inv-slot" + (this.selectedItem === id ? " selected" : "");
        btn.innerHTML = '<span class="inv-icon">' + meta.icon + '</span><span>' + meta.name + '</span>';
        btn.onclick = () => {
          Audio.playBrassClick(1.2);
          this.selectedItem = this.selectedItem === id ? null : id;
          this.renderInventory();
        };
        wrap.appendChild(btn);
      });
    }

    toggleLens() {
      if (!this.state.hasLens) return;
      this.state.lensActive = !this.state.lensActive;
      this.cabinet.animState.lensActive = this.state.lensActive;
      Audio.setLensHum(this.state.lensActive);
      document.getElementById("lens-overlay").classList.toggle("active", this.state.lensActive);
      document.getElementById("btn-lens").classList.toggle("active", this.state.lensActive);
      if (this.state.lensActive) {
        this.toast(this.chapter.lensBtnName + " active — hidden calligraphy glows upon the cabinet!");
      }
      this.saveToStorage();
    }

    toggleJournal() {
      const modal = document.getElementById("journal-modal");
      const open = modal.classList.contains("hidden");
      this.closeModals(true);
      if (open) {
        CG.gameplayStop();
        document.getElementById("journal-title").textContent = this.chapter.journalTitle;
        document.getElementById("journal-content").innerHTML = this.chapter.journalHtml(this.state);
        modal.classList.remove("hidden");
      } else if (this.started && !this.completed) {
        CG.gameplayStart();
      }
    }

    getCurrentStage() {
      const s = this.state;
      if (!s.lotusSolved) return 0;
      if (!s.hasKey || !s.hasJournal) return 1;
      if (!s.dialUnlocked) return 2;
      if (!s.dialSolved) return 3;
      if (!s.hasLens || !s.hasWeights) return 4;
      if (!s.scaleSolved) return 5;
      if (!s.vaultSolved) return 6;
      return 7;
    }

    // ---------- Monetized 3-Tier Hint System (Tier 1 Free, Tier 2 & 3 Rewarded Ad) ----------
    openHintModal() {
      const stage = this.getCurrentStage();
      if (!this.unlockedHintByStage[stage]) {
        this.unlockedHintByStage[stage] = 1; // Tier 1 is always FREE
        this.hintsUsed++;
        this.saveToStorage();
      }
      this.closeModals(true);
      CG.gameplayStop();
      this.renderHintModal(stage);
      document.getElementById("hint-modal").classList.remove("hidden");
    }

    renderHintModal(stage) {
      const tier = this.unlockedHintByStage[stage] || 1;
      const tierNames = ["Tier 1 — Subtle Nudge", "Tier 2 — Deeper Hint", "Tier 3 — Direct Solution"];
      const badgeLabels = ["Tier 1 · Free Hint", "Tier 2 · Rewarded Hint Unlocked", "Tier 3 · Direct Solution Unlocked"];
      const text = this.chapter.hints[stage][tier - 1];

      document.getElementById("hint-tier").textContent = tierNames[tier - 1];
      const badge = document.getElementById("hint-badge");
      badge.textContent = badgeLabels[tier - 1];
      badge.className = "hint-badge" + (tier > 1 ? " rewarded" : "");
      document.getElementById("hint-text").textContent = text;

      const upBox = document.getElementById("hint-upgrade-box");
      const upNote = document.getElementById("hint-upgrade-note");
      const upBtn = document.getElementById("btn-hint-reward");
      if (tier === 1) {
        upBox.classList.remove("hidden");
        upNote.textContent = "Want the exact mechanism clue (Tier 2)?";
        upBtn.textContent = "🎬 Watch Ad for Deeper Hint";
      } else if (tier === 2) {
        upBox.classList.remove("hidden");
        upNote.textContent = "Still stuck? Unlock the step-by-step solution (Tier 3):";
        upBtn.textContent = "🎬 Watch Ad for Solution";
      } else {
        upBox.classList.add("hidden");
      }
    }

    requestHintUpgradeAd() {
      const stage = this.getCurrentStage();
      const curTier = this.unlockedHintByStage[stage] || 1;
      if (curTier >= 3) return;
      const nextTier = curTier + 1;
      const label = nextTier === 2 ? "Unlocking Tier 2 Deeper Hint..." : "Unlocking Tier 3 Solution...";
      CG.requestRewardedAd(() => {
        this.unlockedHintByStage[stage] = nextTier;
        this.hintsUsed++;
        this.saveToStorage();
        Audio.playPickup();
        this.renderHintModal(stage);
      }, () => {
        this.toast("Rewarded ad unavailable right now — please try again.");
      }, label);
    }

    // ---------- Puzzle Interactions ----------
    handleAction(action, meta) {
      const s = this.state;
      const a = this.cabinet.animState;
      const ch = this.chapter;

      if (action === "zoom_view") {
        Audio.playBrassClick(1.15);
        this.setView(meta.view);
        return;
      }

      // 1. Front Inlay Slide Puzzle
      if (action === "lotus_strip") {
        if (this.viewMode !== "inlay") { this.setView("inlay"); return; }
        if (s.lotusSolved) return;
        const i = meta.index;
        s.lotusOffsets[i] = s.lotusOffsets[i] === 1 ? -1 : s.lotusOffsets[i] + 1;
        a.stripTargetY[i] = s.lotusOffsets[i] * 0.085;
        Audio.playWoodSnap(s.lotusOffsets[i] === 0);

        if (s.lotusOffsets.every(v => v === 0)) {
          s.lotusSolved = true;
          setTimeout(() => {
            Audio.playDrawerSlide();
            a.drawerOpen = 1;
            this.toast(ch.toasts.inlaySolved || ch.toasts.lotusSolved);
          }, 260);
        }
        this.saveToStorage();
        return;
      }

      if (action === "pickup_key") {
        if (!s.lotusSolved || s.hasKey) return;
        s.hasKey = true;
        this.cabinet.drawerKeyGroup.visible = false;
        this.addInventoryItem("key");
        Audio.playPickup();
        this.toast(ch.toasts.keyPickup || ch.toasts.pickupKey);
        this.saveToStorage();
        return;
      }

      if (action === "pickup_journal") {
        if (!s.lotusSolved || s.hasJournal) return;
        s.hasJournal = true;
        this.cabinet.drawerJournalGroup.visible = false;
        Audio.playPickup();
        this.toast(ch.toasts.journalPickup || ch.toasts.pickupKey);
        this.saveToStorage();
        this.toggleJournal();
        return;
      }

      // 2. Right Face — Keyhole & 5 Concentric Rings
      if (action === "dial_keyhole") {
        if (this.viewMode !== "elements") { this.setView("elements"); return; }
        if (s.dialUnlocked) return;
        if (this.selectedItem === "key") {
          s.dialUnlocked = true;
          this.removeInventoryItem("key");
          a.keyInserted = 1;
          Audio.playKeyUnlock(); if (this.cabinet && this.cabinet.triggerGlintBurst) this.cabinet.triggerGlintBurst({ x: 1.1, y: 1.65, z: 0.1 }, 0xffd878);
          setTimeout(() => {
            a.coverOpen = 1;
            this.toast(ch.toasts.dialUnlock || ch.toasts.dialUnlocked);
            this.updateContextBanner();
          }, 380);
          this.saveToStorage();
        } else {
          Audio.playBrassClick(0.65);
          this.toast(s.hasKey ? "Select the Key in your inventory bar first, then click the keyhole." : "A locked brass escutcheon plate. It needs a matching key.");
        }
        return;
      }

      if (action === "element_ring") {
        if (this.viewMode !== "elements") { this.setView("elements"); return; }
        if (!s.dialUnlocked || s.dialSolved) return;
        const i = meta.index;
        s.ringIndices[i] = (s.ringIndices[i] + 1) % 5;
        a.ringTargetRot[i] += (Math.PI * 2 / 5);
        Audio.playBrassClick(0.85 + i * 0.1);
        this.updateContextBanner();

        if (s.ringIndices.every((v, idx) => v === idx)) {
          s.dialSolved = true;
          setTimeout(() => {
            Audio.playDrawerSlide();
            a.topLidOpen = 1;
            this.cabinet.setHotspotVisible("top", true);
            this.toast(ch.toasts.dialSolved);
            this.updateContextBanner();
          }, 300);
        }
        this.saveToStorage();
        return;
      }

      // 3. Top Lid Compartment Pickups
      if (action === "pickup_lens") {
        if (!s.dialSolved || s.hasLens) return;
        s.hasLens = true;
        this.cabinet.topLensGroup.visible = false;
        document.getElementById("btn-lens").classList.remove("hidden");
        Audio.playPickup();
        this.toast(ch.toasts.lensPickup || ch.toasts.pickupLens);
        this.saveToStorage();
        return;
      }

      if (action === "pickup_weights") {
        if (!s.dialSolved || s.hasWeights) return;
        s.hasWeights = true;
        this.cabinet.topWeightsGroup.visible = false;
        ch.weightIds.forEach(wid => this.addInventoryItem(wid));
        this._syncCh3CrucibleVisuals();
        Audio.playPickup();
        this.toast(ch.toasts.weightsPickup || ch.toasts.pickupWeights);
        this.saveToStorage();
        return;
      }

      // 4. Left Face — Miniature Balance Scale
      if (action === "scale_pan") {
        if (this.viewMode !== "scale") { this.setView("scale"); return; }
        if (s.scaleSolved) return;

        const sel = this.selectedItem;
        if (sel && ch.weightIds.includes(sel)) {
          const w = ch.items[sel].weight;
          s.placedWeights.push(w);
          this.removeInventoryItem(sel);
          const idx = ch.weightValues.indexOf(w);
          if (idx >= 0 && this.cabinet.placedWeightMeshes[idx]) {
            this.cabinet.placedWeightMeshes[idx].visible = true;
          }
          Audio.playBalanceClink(false);
        } else if (s.placedWeights.length > 0) {
          s.placedWeights.forEach(w => {
            const idx = ch.weightValues.indexOf(w);
            if (idx >= 0) {
              this.addInventoryItem(ch.weightIds[idx]);
              if (this.cabinet.placedWeightMeshes[idx]) this.cabinet.placedWeightMeshes[idx].visible = false;
            }
          });
          s.placedWeights = [];
          Audio.playBrassClick(0.75);
          this.toast("Weights returned to your inventory.");
        } else {
          Audio.playBrassClick(0.7);
          this.toast("Select weights from your inventory bar and click the right brass pan.");
        }

        const total = s.placedWeights.reduce((acc, v) => acc + v, 0);
        const diff = total - ch.targetWeight;
        a.balanceTargetTilt = Math.max(-0.28, Math.min(0.28, diff * 0.04));
        this.updateContextBanner();

        if (total === ch.targetWeight) {
          s.scaleSolved = true;
          a.gearsSpinning = true;
          Audio.playBalanceClink(true); Audio.playDoorsUnlock(); if (Audio.playLockChime) Audio.playLockChime(1.0); if (this.cabinet && this.cabinet.triggerGlintBurst) this.cabinet.triggerGlintBurst({ x: 0, y: 1.65, z: 0.9 }, 0xffe49a);
          setTimeout(() => {
            Audio.playDrawerSlide();
            a.doorsOpen = 1;
            this.cabinet.setHotspotVisible("vault", true);
            this.toast(ch.toasts.scaleSolved);
            this.updateContextBanner();
          }, 650);
        }
        this.saveToStorage();
        return;
      }


      // === CHAPTER II UNIQUE MECHANICS ===
      if (action === "ch2_gear") {
        if (this.viewMode !== "inlay") { this.setView("inlay"); return; }
        if (s.lotusSolved) return;
        const i = meta.index;
        const next = (i + 1) % 3;
        s.gearSteps[i] = (s.gearSteps[i] + 1) % 6;
        s.gearSteps[next] = (s.gearSteps[next] + 5) % 6; // meshed neighbor counter-rotates!
        for (let k = 0; k < 3; k++) a.ch2GearTargetRot[k] = -s.gearSteps[k] * (Math.PI / 3);
        Audio.playBrassClick(s.gearSteps[i] === 0 ? 1.25 : 0.9);
        this.updateContextBanner();
        if (s.gearSteps.every(v => v === 0)) {
          s.lotusSolved = true;
          setTimeout(() => {
            Audio.playDrawerSlide();
            a.drawerOpen = 1;
            this.toast(ch.toasts.lotusSolved);
            this.updateContextBanner();
          }, 260);
        }
        this.saveToStorage();
        return;
      }

      if (action === "ch2_planet") {
        if (this.viewMode !== "elements") { this.setView("elements"); return; }
        if (!s.dialUnlocked || s.dialSolved) return;
        const i = meta.index;
        s.planetIndices[i] = (s.planetIndices[i] + 1) % 6;
        a.ch2PlanetTargetRot[i] = s.planetIndices[i] * (Math.PI / 3);
        Audio.playBrassClick(s.planetIndices[i] === ch.planetTargets[i] ? 1.3 : 0.95);
        this.updateContextBanner();
        if (s.planetIndices.every((v, idx) => v === ch.planetTargets[idx])) {
          s.dialSolved = true;
          setTimeout(() => {
            Audio.playDrawerSlide();
            a.topLidOpen = 1;
            this.cabinet.setHotspotVisible("top", true);
            this.toast(ch.toasts.dialSolved);
            this.updateContextBanner();
          }, 300);
        }
        this.saveToStorage();
        return;
      }

      if (action === "ch2_quadrant") {
        if (this.viewMode !== "scale") { this.setView("scale"); return; }
        if (s.scaleSolved) return;
        const delta = meta.delta || 1;
        s.quadrantDeg = Math.max(0, Math.min(30, s.quadrantDeg + delta));
        a.ch2QuadrantTargetDeg = s.quadrantDeg;
        Audio.playBrassClick(s.quadrantDeg === ch.targetLatitude ? 1.35 : 0.88);
        this.updateContextBanner();
        if (s.quadrantDeg === ch.targetLatitude) {
          s.scaleSolved = true;
          Audio.playBalanceClink(true); Audio.playDoorsUnlock(); if (Audio.playLockChime) Audio.playLockChime(1.0); if (this.cabinet && this.cabinet.triggerGlintBurst) this.cabinet.triggerGlintBurst({ x: 0, y: 1.65, z: 0.9 }, 0xffe49a);
          setTimeout(() => {
            Audio.playDrawerSlide();
            a.doorsOpen = 1;
            this.cabinet.setHotspotVisible("vault", true);
            this.toast(ch.toasts.scaleSolved);
            this.updateContextBanner();
          }, 500);
        }
        this.saveToStorage();
        return;
      }

      // === CHAPTER III UNIQUE MECHANICS ===
      if (action === "ch3_tile") {
        if (this.viewMode !== "inlay") { this.setView("inlay"); return; }
        if (s.lotusSolved) return;
        const board = s.jadeTiles;
        const tIdx = board.indexOf(meta.tileNum);
        const zIdx = board.indexOf(0);
        const r1 = Math.floor(tIdx / 3), c1 = tIdx % 3;
        const r2 = Math.floor(zIdx / 3), c2 = zIdx % 3;
        if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) {
          Audio.playBrassClick(0.55);
          this.toast("Slide a jade tile directly adjacent to the empty slot.");
          return;
        }
        board[zIdx] = meta.tileNum;
        board[tIdx] = 0;
        if (this.cabinet._ch3CellXY) {
          a.ch3TileTargetPos[meta.tileNum] = this.cabinet._ch3CellXY(zIdx);
        }
        Audio.playWoodSnap(board[zIdx] === zIdx + 1);
        const solved = [1,2,3,4,5,6,7,8,0].every((v, idx) => board[idx] === v);
        if (solved) {
          s.lotusSolved = true;
          setTimeout(() => {
            Audio.playDrawerSlide();
            a.drawerOpen = 1;
            this.toast(ch.toasts.lotusSolved);
            this.updateContextBanner();
          }, 260);
        }
        this.saveToStorage();
        return;
      }

      if (action === "ch3_ignite_censer") {
        if (this.viewMode !== "elements") { this.setView("elements"); return; }
        if (s.dialUnlocked) return;
        if (this.selectedItem === "key") {
          s.dialUnlocked = true;
          this.removeInventoryItem("key");
          a.ch3CenserLit = 1;
          Audio.playKeyUnlock(); if (this.cabinet && this.cabinet.triggerGlintBurst) this.cabinet.triggerGlintBurst({ x: 1.1, y: 1.65, z: 0.1 }, 0xffd878);
          this.toast(ch.toasts.dialUnlocked);
          this.updateContextBanner();
          this.saveToStorage();
        } else {
          Audio.playBrassClick(0.65);
          this.toast(s.hasKey ? "Select the Flint Striker in your inventory bar first, then click the censer." : "An unlit brass incense censer. Find a Flint Striker first.");
        }
        return;
      }

      if (action === "ch3_vent") {
        if (this.viewMode !== "elements") { this.setView("elements"); return; }
        if (!s.dialUnlocked) {
          Audio.playBrassClick(0.6);
          this.toast("Ignite the hanging Brass Incense Censer with the Flint Striker first.");
          return;
        }
        if (s.dialSolved) return;
        const i = meta.index;
        s.ventRings[i] = (s.ventRings[i] + 1) % 4;
        a.ch3VentTargetRot[i] = s.ventRings[i] * (Math.PI / 2);
        Audio.playBrassClick(s.ventRings[i] === 0 ? 1.3 : 0.9);
        this.updateContextBanner();
        if (s.ventRings.every(v => v === 0)) {
          s.dialSolved = true;
          a.ch3SmokeReveal = 1;
          setTimeout(() => {
            Audio.playDrawerSlide();
            a.topLidOpen = 1;
            this.cabinet.setHotspotVisible("top", true);
            this.toast(ch.toasts.dialSolved);
            this.updateContextBanner();
          }, 300);
        }
        this.saveToStorage();
        return;
      }

      if (action === "ch3_pour_crucible") {
        if (this.viewMode !== "scale") { this.setView("scale"); return; }
        if (s.scaleSolved) return;
        const elix = (meta && meta.elixirId) ? meta.elixirId : this.selectedItem;
        if (!s.hasWeights) {
          Audio.playBrassClick(0.65);
          this.toast("Collect the 3 Alchemy Elixir Vials from the Top Pagoda Chamber first.");
          return;
        }
        if (!elix || !ch.elixirOrder.includes(elix)) {
          Audio.playBrassClick(0.7);
          this.toast("Select an Elixir Vial below (or click a glowing flask beside the crucible) to pour.");
          return;
        }
        if (s.cruciblePours.includes(elix)) return;

        const expected = ch.elixirOrder[s.cruciblePours.length];
        if (elix !== expected) {
          // Wrong transmutation order -> fizzle & reset vials cleanly
          s.cruciblePours.forEach(prev => this.addInventoryItem(prev));
          s.cruciblePours = [];
          this._syncCh3CrucibleVisuals();
          Audio.playBrassClick(0.45);
          this.toast("Dark smoke puffs out — wrong elemental order! Crucible cleared (Cinnabar → Quicksilver → Verdigris).");
          this.updateContextBanner();
          this.saveToStorage();
          return;
        }

        s.cruciblePours.push(elix);
        this.removeInventoryItem(elix);
        this._syncCh3CrucibleVisuals();
        Audio.playBalanceClink(s.cruciblePours.length === 3);
        this.updateContextBanner();

        if (s.cruciblePours.length === 3) {
          s.scaleSolved = true;
          this._syncCh3CrucibleVisuals();
          Audio.playDoorsUnlock(); if (Audio.playLockChime) Audio.playLockChime(1.0); if (this.cabinet && this.cabinet.triggerGlintBurst) this.cabinet.triggerGlintBurst({ x: 0, y: 1.65, z: 0.9 }, 0xffe49a);
          setTimeout(() => {
            Audio.playDrawerSlide();
            a.doorsOpen = 1;
            this.cabinet.setHotspotVisible("vault", true);
            this.toast(ch.toasts.scaleSolved);
            this.updateContextBanner();
          }, 550);
        }
        this.saveToStorage();
        return;
      }

      // 5. Interior Vault — Nested Box 4-Symbol Tumblers
      if (action === "vault_tumbler") {
        if (this.viewMode !== "vault") { this.setView("vault"); return; }
        if (s.vaultSolved) return;
        const i = meta.index;
        const tLen = ch.tumblers.length;
        s.tumblerIndices[i] = (s.tumblerIndices[i] + 1) % tLen;
        a.tumblerTargetRot[i] += (Math.PI * 2) / tLen;
        Audio.playWoodSnap(s.tumblerIndices[i] === i);
        this.updateContextBanner();

        if (s.tumblerIndices.every((v, idx) => v === idx)) {
          s.vaultSolved = true;
          setTimeout(() => {
            Audio.playDanTranhFinale();
            a.vaultLidOpen = 1;
            this.toast(ch.toasts.vaultSolved);
            this.updateContextBanner();
          }, 320);
        }
        this.saveToStorage();
        return;
      }

      if (action === "inspect_jade_seal") {
        if (!s.vaultSolved || this.completed) return;
        this.completeChapter();
      }
    }

    completeChapter() {
      this.completed = true;
      Audio.playDanTranhFinale();
      CG.happytime();
      CG.gameplayStop();

      const ch = this.chapter;
      const rec = this.saveData.chapters[this.activeChapterId];
      const elapsed = Math.max(1, Math.floor(this.elapsedSec));
      if (rec.bestTimeSec == null || elapsed < rec.bestTimeSec) {
        rec.bestTimeSec = elapsed;
      }

      // Unlock next chapter automatically on completion
      if (ch.completion.nextChapter) {
        this.saveData.unlockedChapters[ch.completion.nextChapter] = true;
      }
      this.saveToStorage();

      document.getElementById("comp-title").textContent = ch.completion.title;
      document.getElementById("comp-date").textContent = ch.completion.date;
      document.getElementById("comp-quote").textContent = ch.completion.quote;
      document.getElementById("stat-time").textContent = formatTime(elapsed);
      document.getElementById("stat-best").textContent = formatTime(rec.bestTimeSec);
      document.getElementById("stat-hints").textContent = String(this.hintsUsed);

      const nextBtn = document.getElementById("btn-next-chapter");
      if (ch.completion.nextChapter) {
        const nextCh = Chapters.get(ch.completion.nextChapter);
        nextBtn.textContent = "Next: Ch. " + nextCh.roman + " →";
        nextBtn.classList.remove("hidden");
      } else {
        nextBtn.classList.add("hidden");
      }

      this.closeModals(true);
      document.getElementById("completion-screen").classList.remove("hidden");
    }

    // ---------- Main Loop ----------
    animate() {
      requestAnimationFrame(() => this.animate());
      const dt = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.getElapsedTime();

      // Track active elapsed gameplay time & auto-save every 5s
      const now = performance.now();
      if (this.started && !this.completed && !this.isModalOpen() && !(CG && CG.adActive)) {
        this.elapsedSec += (now - this.lastTickMs) / 1000;
        if (now - this.lastSaveMs > 5000) {
          this.lastSaveMs = now;
          this.saveToStorage();
        }
      }
      this.lastTickMs = now;

      if (!this.started) {
        this.orbit.targetAzimuth = 0.42 + Math.sin(elapsed * 0.28) * 0.24;
      }

      let tgtPos, tgtLook;
      if (this.viewMode === "orbit") {
        this.orbit.azimuth += (this.orbit.targetAzimuth - this.orbit.azimuth) * Math.min(1, dt * 8);
        this.orbit.elevation += (this.orbit.targetElevation - this.orbit.elevation) * Math.min(1, dt * 8);
        this.orbit.radius += (this.orbit.targetRadius - this.orbit.radius) * Math.min(1, dt * 8);

        const r = this.getEffectiveOrbitRadius(this.orbit.radius);
        tgtPos = new THREE.Vector3(
          Math.sin(this.orbit.azimuth) * Math.cos(this.orbit.elevation) * r,
          this.orbit.lookAt.y + Math.sin(this.orbit.elevation) * r,
          Math.cos(this.orbit.azimuth) * Math.cos(this.orbit.elevation) * r
        );
        tgtLook = this.orbit.lookAt;
      } else {
        const eff = this.getEffectiveViewPos(this.chapter.views[this.viewMode]);
        tgtPos = eff.pos;
        tgtLook = eff.target;
      }

      this.camPos.lerp(tgtPos, Math.min(1, dt * 6.5));
      this.camLook.lerp(tgtLook, Math.min(1, dt * 7.5));
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);

      this.cabinet.update(dt, elapsed, this.camera, this.viewMode === "orbit" && this.started);
      if (this.composer) {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }
    }

    setLensInstant(active) {
      this.state.lensActive = active;
      this.cabinet.animState.lensActive = active;
      this.cabinet.animState.lensBlend = active ? 1.0 : 0.0;
      this.cabinet.hiddenInkMats.forEach(m => m.opacity = active ? 0.94 : 0);
      document.getElementById("lens-overlay").classList.toggle("active", active);
      document.getElementById("btn-lens").classList.toggle("active", active);
    }

    snapCamera() {
      this.updateCameraProjection();
      if (this.viewMode === "orbit") {
        const r = this.getEffectiveOrbitRadius(this.orbit.radius);
        this.camPos.set(
          Math.sin(this.orbit.azimuth) * Math.cos(this.orbit.elevation) * r,
          this.orbit.lookAt.y + Math.sin(this.orbit.elevation) * r,
          Math.cos(this.orbit.azimuth) * Math.cos(this.orbit.elevation) * r
        );
        this.camLook.copy(this.orbit.lookAt);
      } else {
        const eff = this.getEffectiveViewPos(this.chapter.views[this.viewMode]);
        this.camPos.copy(eff.pos);
        this.camLook.copy(eff.target);
      }
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      this.renderer.render(this.scene, this.camera);
    }

    // ---------- Verification & Debug API ----------
    exposeDebug() {
      window.__CABINET_DEBUG = {
        getState: () => ({
          chapterId: this.activeChapterId,
          started: this.started,
          completed: this.completed,
          stage: this.getCurrentStage(),
          fov: this.camera.fov,
          effectiveRadius: this.getEffectiveOrbitRadius(this.orbit.radius),
          unlockedChapters: this.saveData.unlockedChapters,
          cgStats: CG.stats
        }),
        switchChapter: (id) => {
          this.saveData.unlockedChapters[id] = true;
          this.switchChapter(id, true, true);
          this.snapCamera();
        },
        openChapterHub: () => this.openChapterHub(),
        openHint: () => this.openHintModal(),
        setShot: (name) => {
          this.closeModals(true);
          if (name === "title") {
            this.started = false;
            document.getElementById("title-screen").classList.remove("hidden");
            document.getElementById("hud").classList.add("hidden");
            this.viewMode = "orbit";
            this.orbit.azimuth = this.orbit.targetAzimuth = 0.45;
            this.orbit.elevation = this.orbit.targetElevation = 0.24;
            this.orbit.radius = this.orbit.targetRadius = 4.55;
            this.setLensInstant(false);
            this.snapCamera();
          } else if (name === "orbit") {
            this.started = true;
            document.getElementById("title-screen").classList.add("hidden");
            document.getElementById("hud").classList.remove("hidden");
            this.setView("orbit");
            this.orbit.azimuth = this.orbit.targetAzimuth = 0.36;
            this.orbit.elevation = this.orbit.targetElevation = 0.22;
            this.orbit.radius = this.orbit.targetRadius = 4.55;
            this.setLensInstant(false);
            this.snapCamera();
          } else if (name === "inlay") {
            this.started = true;
            document.getElementById("title-screen").classList.add("hidden");
            document.getElementById("hud").classList.remove("hidden");
            this.setView("inlay");
            this.setLensInstant(false);
            this.snapCamera();
          } else if (name === "elements") {
            this.started = true;
            document.getElementById("title-screen").classList.add("hidden");
            document.getElementById("hud").classList.remove("hidden");
            this.state.dialUnlocked = true;
            this.cabinet.animState.coverOpen = 1;
            this.cabinet.dialCoverPivot.rotation.y = 2.25;
            this.setView("elements");
            this.setLensInstant(false);
            this.snapCamera();
          } else if (name === "lens") {
            this.started = true;
            document.getElementById("title-screen").classList.add("hidden");
            document.getElementById("hud").classList.remove("hidden");
            this.state.hasLens = true;
            document.getElementById("btn-lens").classList.remove("hidden");
            this.setView("orbit");
            this.orbit.azimuth = this.orbit.targetAzimuth = 0.06;
            this.orbit.elevation = this.orbit.targetElevation = 0.14;
            this.orbit.radius = this.orbit.targetRadius = 3.85;
            this.setLensInstant(true);
            this.snapCamera();
          } else if (name === "vault_open") {
            this.started = true;
            document.getElementById("title-screen").classList.add("hidden");
            document.getElementById("hud").classList.remove("hidden");
            this.setLensInstant(false);
            this.state.scaleSolved = true;
            this.state.vaultSolved = true;
            this.cabinet.animState.doorsOpen = 1;
            this.cabinet.animState.vaultLidOpen = 1;
            this.cabinet.leftDoorPivot.rotation.y = -1.92;
            this.cabinet.rightDoorPivot.rotation.y = 1.92;
            this.cabinet.vaultLidPivot.rotation.x = -1.72;
            this.cabinet.jadeGlowLight.intensity = 1.15;
            this.cabinet.interiorLight.intensity = 0.95;
            this.cabinet.jadeSparkleMat.opacity = 0.9;
            if (this.cabinet.frontInkMesh) this.cabinet.frontInkMesh.visible = false;
            this.setView("vault");
            this.snapCamera();
          }
        },
        runFullPlaythroughTest: (chapterId = "ch1") => {
          this.switchChapter(chapterId, true, true);
          this.saveData.chapters[chapterId] = this.createDefaultChapterRecord(chapterId);
          this.loadChapterRecordIntoRuntime(chapterId);
          const ch = this.chapter;

          if (chapterId === "ch1") {
            // Ch1: Lotus Strips -> Key -> 5-Element Dial -> Top -> Balance Scale -> 4 Tumblers
            this.setView("inlay");
            for (let i = 0; i < 4; i++) {
              while (this.state.lotusOffsets[i] !== 0) this.handleAction("lotus_strip", { index: i });
            }
            if (!this.state.lotusSolved) throw new Error("ch1: lotus failed");
            this.handleAction("pickup_key");
            this.handleAction("pickup_journal");
            this.setView("elements");
            this.selectedItem = "key";
            this.handleAction("dial_keyhole");
            if (!this.state.dialUnlocked) throw new Error("ch1: keyhole failed");
            for (let i = 0; i < 5; i++) {
              while (this.state.ringIndices[i] !== i) this.handleAction("element_ring", { index: i });
            }
            if (!this.state.dialSolved) throw new Error("ch1: dial failed");
            this.setView("top");
            this.handleAction("pickup_lens");
            this.handleAction("pickup_weights");
            this.setView("scale");
            this.selectedItem = ch.weightIds[1]; this.handleAction("scale_pan");
            this.selectedItem = ch.weightIds[2]; this.handleAction("scale_pan");
            if (!this.state.scaleSolved) throw new Error("ch1: scale failed");
          } else if (chapterId === "ch2") {
            // Ch2: Meshed Gears -> Key -> Planetary Orrery -> Top -> Meridian Quadrant (16° N) -> 4 Constellation Tumblers
            this.setView("inlay");
            while (this.state.gearSteps[0] !== 0) this.handleAction("ch2_gear", { index: 0 });
            while (this.state.gearSteps[1] !== 0) this.handleAction("ch2_gear", { index: 1 });
            if (!this.state.lotusSolved) throw new Error("ch2: meshed gears failed");
            this.handleAction("pickup_key");
            this.handleAction("pickup_journal");
            this.setView("elements");
            this.selectedItem = "key";
            this.handleAction("dial_keyhole");
            if (!this.state.dialUnlocked) throw new Error("ch2: orrery clasp failed");
            for (let i = 0; i < 4; i++) {
              while (this.state.planetIndices[i] !== ch.planetTargets[i]) this.handleAction("ch2_planet", { index: i });
            }
            if (!this.state.dialSolved) throw new Error("ch2: planetary orrery failed");
            this.setView("top");
            this.handleAction("pickup_lens");
            this.handleAction("pickup_weights");
            this.setView("scale");
            this.handleAction("ch2_quadrant", { delta: 5 });
            this.handleAction("ch2_quadrant", { delta: 5 });
            if (!this.state.scaleSolved || this.state.quadrantDeg !== 16) throw new Error("ch2: meridian quadrant failed");
          } else if (chapterId === "ch3") {
            // Ch3: 3x3 Sliding Jade Tiles -> Flint Striker -> Ignite Censer + 3 Vent Rings -> Top -> Alchemy Crucible -> 3 Cinnabar Wheels
            this.setView("inlay");
            for (const tileNum of [5, 3, 2, 5, 6]) {
              this.handleAction("ch3_tile", { tileNum });
            }
            if (!this.state.lotusSolved) throw new Error("ch3: 3x3 jade tiles failed");
            this.handleAction("pickup_key");
            this.handleAction("pickup_journal");
            this.setView("elements");
            this.selectedItem = "key";
            this.handleAction("ch3_ignite_censer");
            if (!this.state.dialUnlocked) throw new Error("ch3: censer ignition failed");
            for (let i = 0; i < 3; i++) {
              while (this.state.ventRings[i] !== 0) this.handleAction("ch3_vent", { index: i });
            }
            if (!this.state.dialSolved) throw new Error("ch3: censer vents failed");
            this.setView("top");
            this.handleAction("pickup_lens");
            this.handleAction("pickup_weights");
            this.setView("scale");
            for (const elix of ["e1", "e2", "e3"]) {
              this.selectedItem = elix;
              this.handleAction("ch3_pour_crucible");
            }
            if (!this.state.scaleSolved) throw new Error("ch3: alchemy crucible failed");
          }

          // Interior Vault Tumblers (4 for ch1/ch2, 3 for ch3)
          this.setView("vault");
          for (let i = 0; i < ch.tumblers.length; i++) {
            while (this.state.tumblerIndices[i] !== i) this.handleAction("vault_tumbler", { index: i });
          }
          if (!this.state.vaultSolved) throw new Error(chapterId + ": vault failed");
          this.handleAction("inspect_jade_seal");
          if (!this.completed) throw new Error(chapterId + ": completion failed");
          return {
            ok: true,
            chapter: chapterId,
            stages: 5,
            unlockedNext: ch.completion.nextChapter ? !!this.saveData.unlockedChapters[ch.completion.nextChapter] : null
          };
        }
      };
    }
  }

  const bootGame = () => {
    if (!window.GAME) window.GAME = new CuratorsCabinetGame();
  };
  if (document.readyState === "loading") {
    window.addEventListener("DOMContentLoaded", bootGame);
  } else {
    bootGame();
  }
})();
