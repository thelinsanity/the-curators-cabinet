// 3D Hero Cabinet, Hanoi Study Environment, and 5 Tactile Puzzle Mechanisms
(function() {
  const T = window.CabinetTextures;

  function makeGearMesh(radius, thickness, teeth, mat) {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.86, radius * 0.86, thickness, 24), mat);
    core.rotation.z = Math.PI / 2;
    core.castShadow = true;
    g.add(core);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, thickness * 1.45, 16), mat);
    hub.rotation.z = Math.PI / 2;
    g.add(hub);
    const toothGeo = new THREE.BoxGeometry(thickness * 0.92, radius * 0.24, radius * 0.22);
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2;
      const t = new THREE.Mesh(toothGeo, mat);
      t.position.set(0, Math.cos(a) * radius * 0.92, Math.sin(a) * radius * 0.92);
      t.rotation.x = -a;
      g.add(t);
    }
    return g;
  }

  function makeBrassCorner(mat) {
    const g = new THREE.Group();
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.04), mat);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.04), mat);
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.16), mat);
    a.position.x = 0.06; b.position.y = -0.06; c.position.z = -0.06;
    g.add(a, b, c);
    return g;
  }

  // Damped spring with crisp tactile overshoot for mechanisms (gears, dials, sliding tiles, drawers)
  function springStep(cur, vel, target, stiffness, damping, dt) {
    const step = Math.min(dt, 0.04);
    const force = (target - cur) * stiffness;
    const nextVel = (vel + force * step) * Math.exp(-damping * step);
    const nextVal = cur + nextVel * step;
    if (Math.abs(target - nextVal) < 0.0004 && Math.abs(nextVel) < 0.0008) {
      return [target, 0];
    }
    return [nextVal, nextVel];
  }

  class CabinetScene {
    constructor(scene, chapterId = "ch1", renderer = null) {
      this.scene = scene;
      this.renderer = renderer;
      this.chapterId = chapterId;
      this.clickables = [];
      this.hotspots = [];
      this.hiddenInkMats = [];
      this.dustParticles = null;
      this.dustBasePos = null;
      this.glintParticles = null;
      this.glintPool = [];
      this.jadeSparkles = null;
      this.cabinet = null;
      this.chapterProps = null;
      this.celestialGlobe = null;
      this.orreryRings = [];
      this.armillaryCrown = null;
      this.lampHalo = null;
      this._vel = {};

      if (renderer) this.buildPMREMEnvironment(renderer);
      this.buildMaterials();
      this.buildEnvironment();
      this.loadChapter(chapterId);
    }

    // Procedural Warm-Room PMREM Environment Map so brass, lacquer & glass reflect warm museum highlights
    buildPMREMEnvironment(renderer) {
      if (!renderer || !THREE.PMREMGenerator) return;
      try {
        const pmrem = new THREE.PMREMGenerator(renderer);
        pmrem.compileEquirectangularShader();
        const AAA = window.AAA_ASSETS;
        if (AAA && AAA.hdriTexture) {
          const envRT = pmrem.fromEquirectangular(AAA.hdriTexture);
          this.scene.environment = envRT.texture;
          this.scene.environmentIntensity = 0.55;
          this._pmremRT = envRT;
          pmrem.dispose();
          return;
        }
        pmrem.dispose();
      } catch (e) {
        console.warn("HDRI PMREM fallback:", e);
      }
    }

    addContactShadow(parent, x, z, radiusX, radiusZ, opacity = 0.72, y = 0.004) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.contactShadowTex,
        transparent: true,
        opacity,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radiusX * 2, radiusZ * 2), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x, y, z);
      parent.add(mesh);
      return mesh;
    }

    // Soft additive emissive bloom halo sprite for bulbs, lanterns, indicator pins & cores
    addBloomHalo(parent, x, y, z, size = 0.65, color = 0xffcf78, opacity = 0.55) {
      const mat = new THREE.SpriteMaterial({
        map: this.glowHaloTex,
        color,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const sp = new THREE.Sprite(mat);
      sp.position.set(x, y, z);
      sp.scale.set(size, size, 1);
      parent.add(sp);
      return sp;
    }

    // Spawn brass glint / golden sparkle burst when a puzzle locks into place
    addCandleFlame(parent, x, y, z, scale = 1.0) {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      const outerGeo = new THREE.SphereGeometry(0.024 * scale, 10, 10);
      outerGeo.scale(0.68, 1.85, 0.68);
      const outerMat = new THREE.MeshBasicMaterial({ color: 0xffa838, transparent: true, opacity: 0.90 });
      const innerGeo = new THREE.SphereGeometry(0.013 * scale, 8, 8);
      innerGeo.scale(0.65, 1.65, 0.65);
      const innerMat = new THREE.MeshBasicMaterial({ color: 0xfff4cc });
      const outer = new THREE.Mesh(outerGeo, outerMat);
      outer.position.y = 0.032 * scale;
      const inner = new THREE.Mesh(innerGeo, innerMat);
      inner.position.y = 0.022 * scale;
      g.add(outer, inner);
      this.addBloomHalo(g, 0, 0.04 * scale, 0, 0.42 * scale, 0xffbe5c, 0.58);
      parent.add(g);
      return g;
    }

    triggerGlintBurst(worldPos, colorHex = 0xffe296) {
      if (!this.glintParticles) return;
      const origin = worldPos ? new THREE.Vector3(worldPos.x, worldPos.y, worldPos.z) : new THREE.Vector3(0, 1.5, 0.85);
      for (let i = 0; i < 28; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = (Math.random() - 0.3) * Math.PI;
        const speed = 0.55 + Math.random() * 1.45;
        this.glintPool.push({
          x: origin.x + (Math.random() - 0.5) * 0.22,
          y: origin.y + (Math.random() - 0.5) * 0.22,
          z: origin.z + (Math.random() - 0.5) * 0.22,
          vx: Math.cos(theta) * Math.cos(phi) * speed,
          vy: Math.abs(Math.sin(phi)) * speed * 0.9 + 0.35,
          vz: Math.sin(theta) * Math.cos(phi) * speed,
          life: 0.55 + Math.random() * 0.55,
          maxLife: 1.0
        });
      }
      if (this.glintPool.length > 96) this.glintPool.splice(0, this.glintPool.length - 96);
      this.glintParticles.material.color.setHex(colorHex);
    }

    resetAnimState() {
      this._vel = {};
      this.animState = {
        drawerOpen: 0,
        coverOpen: 0,
        keyInserted: 0,
        topLidOpen: 0,
        doorsOpen: 0,
        vaultLidOpen: 0,
        gearAngle: 0,
        gearsSpinning: false,
        balanceTilt: -0.24,
        balanceTargetTilt: -0.24,
        stripY: [0, 0, 0, 0],
        stripTargetY: [0, 0, 0, 0],
        ringRot: [0, 0, 0, 0, 0],
        ringTargetRot: [0, 0, 0, 0, 0],
        tumblerRot: [0, 0, 0, 0],
        tumblerTargetRot: [0, 0, 0, 0],
        lensBlend: 0,
        lensActive: false,
        // Ch2 Astrolabe specific
        ch2GearRot: [0, 0, 0],
        ch2GearTargetRot: [0, 0, 0],
        ch2PlanetRot: [0, 0, 0, 0],
        ch2PlanetTargetRot: [0, 0, 0, 0],
        ch2QuadrantDeg: 6,
        ch2QuadrantTargetDeg: 6,
        ch2DomeOpen: 0,
        // Ch3 Pagoda specific
        ch3TilePos: {},
        ch3TileTargetPos: {},
        ch3CenserLit: 0,
        ch3SmokeReveal: 0,
        ch3VentRot: [0, 0, 0],
        ch3VentTargetRot: [0, 0, 0],
        ch3CrucibleLevel: 0,
        ch3CrucibleColor: 0x1a1e1d
      };
    }

    loadChapter(chapterId) {
      this.chapterId = chapterId || "ch1";
      const ch = window.CabinetChapters.get(this.chapterId);

      // Clear previous cabinet, chapter props & hotspots cleanly
      if (this.cabinet) {
        this.scene.remove(this.cabinet);
        this.cabinet = null;
      }
      if (this.chapterProps) {
        this.scene.remove(this.chapterProps);
        this.chapterProps = null;
      }
      this.hotspots.forEach(h => this.scene.remove(h));
      this.clickables = [];
      this.hotspots = [];
      this.hiddenInkMats = [];
      this.orreryRings = [];
      this.armillaryCrown = null;
      this.celestialGlobe = null;
      this.ch2Gears = null;
      this.ch2PlanetRings = null;
      this.ch2QuadrantArm = null;
      this.ch2PlumbBob = null;
      this.ch2DomePetals = null;
      this.ch3Tiles = null;
      this.ch3VentRings = null;
      this.ch3SmokeParticles = null;
      this.ch3SmokeFormulaMat = null;
      this.ch3EmberLight = null;
      this.ch3CrucibleLiquid = null;
      this.ch3Bubbles = null;
      this.resetAnimState();

      // Update environment lighting & backdrop tint for this chapter
      this.scene.background.setHex(ch.bgHex);
      if (this.scene.fog) this.scene.fog.color.setHex(ch.bgHex);
      if (this.keyLight) this.keyLight.color.setHex(ch.keyLightColor);
      if (this.rimLight) this.rimLight.color.setHex(ch.rimLightColor);

      // Active chapter material aliases
      this.mats.velvet.color.setHex(ch.palette.velvet);
      this.curShell = this.mats[ch.palette.shell] || this.curShell;
      this.curAccent = this.mats[ch.palette.accent] || this.curAccent;
      this.curMetal = this.mats[ch.palette.metal] || this.mats.brass;

      this.buildChapterDeskProps();
      if (this.chapterId === "ch2" && typeof this.buildCh2Astrolabe === "function") {
        this.buildCh2Astrolabe();
        this.buildHotspots();
      } else if (this.chapterId === "ch3" && typeof this.buildCh3Pagoda === "function") {
        this.buildCh3Pagoda();
        this.buildHotspots();
      } else {
        this.buildCabinetShell();
        this.buildLotusPuzzle();
        this.buildHiddenDrawer();
        this.buildElementsDial();
        this.buildTopCompartment();
        this.buildBalanceScale();
        this.buildInteriorVault();
        this.buildHiddenInkLayers();
        this.buildHotspots();
      }
    }

    registerClickable(mesh, action, meta = {}) {
      mesh.userData = Object.assign({}, mesh.userData, { action, meta });
      this.clickables.push(mesh);
      return mesh;
    }

    buildMaterials() {
      const AAA = window.AAA_ASSETS;
      const rwPbr = AAA ? AAA.getPBR("rosewood", 2, 2) : null;
      const deskPbr = AAA ? AAA.getPBR("rosewood", 3.5, 2.5) : null;
      const walPbr = AAA ? AAA.getPBR("walnut", 2.5, 2) : null;
      const brPbr = AAA ? AAA.getPBR("brass_metal", 2, 2) : null;
      const jdPbr = AAA ? AAA.getPBR("jade_stone", 1.5, 1.5) : null;
      const velPbr = AAA ? AAA.getPBR("velvet", 3, 3) : null;
      const plPbr = AAA ? AAA.getPBR("plaster", 3, 2) : null;
      const lacPbr = AAA ? AAA.getPBR("rosewood", 1.5, 1.5) : null;
      const indPbr = AAA ? AAA.getPBR("indigo_lacquer", 2, 2) : null;
      const lthPbr = AAA ? AAA.getPBR("leather_blotter", 2.5, 2) : null;

      this.contactShadowTex = T.createContactShadowTexture();
      this.glowHaloTex = T.createGlowHaloTexture();
      this.dustMoteTex = T.createDustMoteTexture();

      const makeLacquer = (hex, rough = 0.20, cc = 1.0, ccRough = 0.09) => new THREE.MeshPhysicalMaterial({
        color: hex,

        normalMap: lacPbr ? lacPbr.normalMap : null,
        normalScale: new THREE.Vector2(0.18, 0.18),
        roughnessMap: lacPbr ? lacPbr.roughnessMap : null,
        aoMap: lacPbr ? lacPbr.aoMap : null,
        aoMapIntensity: 0.45,
        roughness: rough,
        metalness: 0.06,
        clearcoat: cc,
        clearcoatRoughness: ccRough,
        envMapIntensity: 1.25,
      });

      this.mats = {
        oxblood: makeLacquer(0x5a1014, 0.34, 0.85, 0.16),
        ebony: new THREE.MeshPhysicalMaterial({
          color: 0x241914,
          map: walPbr ? walPbr.map : null,
          normalMap: walPbr ? walPbr.normalMap : null,
          normalScale: new THREE.Vector2(0.55, 0.55),
          roughnessMap: walPbr ? walPbr.roughnessMap : null,
          aoMap: walPbr ? walPbr.aoMap : null,
          roughness: 0.42,
          metalness: 0.06,
          clearcoat: 0.55,
          clearcoatRoughness: 0.18,
          envMapIntensity: 1.05,
        }),
        crimson: makeLacquer(0x7c1518, 0.32, 0.85, 0.15),
        brass: new THREE.MeshPhysicalMaterial({
          color: 0xd9ae58,
          map: brPbr ? brPbr.map : null,
          normalMap: brPbr ? brPbr.normalMap : null,
          normalScale: new THREE.Vector2(0.45, 0.45),
          roughnessMap: brPbr ? brPbr.roughnessMap : null,
          aoMap: brPbr ? brPbr.aoMap : null,
          roughness: 0.36,
          metalness: 0.82,
          clearcoat: 0.18,
          clearcoatRoughness: 0.25,
          envMapIntensity: 1.05,
        }),
        brassBright: new THREE.MeshPhysicalMaterial({
          color: 0xf4cf7e,
          map: brPbr ? brPbr.map : null,
          normalMap: brPbr ? brPbr.normalMap : null,
          normalScale: new THREE.Vector2(0.28, 0.28),
          roughnessMap: brPbr ? brPbr.roughnessMap : null,
          roughness: 0.32,
          metalness: 0.78,
          envMapIntensity: 1.15,
        }),
        bronze: new THREE.MeshStandardMaterial({
          color: 0x9b713d,
          map: brPbr ? brPbr.map : null,
          normalMap: brPbr ? brPbr.normalMap : null,
          normalScale: new THREE.Vector2(0.55, 0.55),
          roughnessMap: brPbr ? brPbr.roughnessMap : null,
          roughness: 0.44,
          metalness: 0.86,
          envMapIntensity: 1.25,
        }),
        rosewood: new THREE.MeshPhysicalMaterial({
          color: 0x8f5b3c,
          map: rwPbr ? rwPbr.map : null,
          normalMap: rwPbr ? rwPbr.normalMap : null,
          normalScale: new THREE.Vector2(0.65, 0.65),
          roughnessMap: rwPbr ? rwPbr.roughnessMap : null,
          aoMap: rwPbr ? rwPbr.aoMap : null,
          roughness: 0.54,
          metalness: 0.04,
          clearcoat: 0.32,
          clearcoatRoughness: 0.28,
          envMapIntensity: 0.82,
        }),
        deskRosewood: new THREE.MeshPhysicalMaterial({
          color: 0x6e412a,
          map: deskPbr ? deskPbr.map : null,
          normalMap: deskPbr ? deskPbr.normalMap : null,
          normalScale: new THREE.Vector2(0.80, 0.80),
          roughnessMap: deskPbr ? deskPbr.roughnessMap : null,
          aoMap: deskPbr ? deskPbr.aoMap : null,
          roughness: 0.58,
          metalness: 0.03,
          clearcoat: 0.10,
          clearcoatRoughness: 0.42,
          envMapIntensity: 0.42,
        }),
        walnut: new THREE.MeshStandardMaterial({
          color: 0x5c3e2c,
          map: walPbr ? walPbr.map : null,
          normalMap: walPbr ? walPbr.normalMap : null,
          normalScale: new THREE.Vector2(0.70, 0.70),
          roughnessMap: walPbr ? walPbr.roughnessMap : null,
          aoMap: walPbr ? walPbr.aoMap : null,
          roughness: 0.60,
          metalness: 0.04,
          envMapIntensity: 0.72,
        }),
        velvet: new THREE.MeshPhysicalMaterial({
          color: 0x6b1822,
          map: velPbr ? velPbr.map : null,
          normalMap: velPbr ? velPbr.normalMap : null,
          normalScale: new THREE.Vector2(0.75, 0.75),
          roughnessMap: velPbr ? velPbr.roughnessMap : null,
          aoMap: velPbr ? velPbr.aoMap : null,
          roughness: 0.92,
          metalness: 0.02,
          sheen: 0.85,
          sheenRoughness: 0.55,
          sheenColor: new THREE.Color(0xb83848),
          envMapIntensity: 0.45,
        }),
        plasterWall: new THREE.MeshStandardMaterial({
          color: 0xdfd3be,
          map: plPbr ? plPbr.map : null,
          normalMap: plPbr ? plPbr.normalMap : null,
          normalScale: new THREE.Vector2(0.75, 0.75),
          roughnessMap: plPbr ? plPbr.roughnessMap : null,
          aoMap: plPbr ? plPbr.aoMap : null,
          roughness: 0.86,
          metalness: 0.02,
          envMapIntensity: 0.48,
        }),
        leatherBlotter: new THREE.MeshStandardMaterial({
          color: 0xd0e2d6,
          map: lthPbr ? lthPbr.map : null,
          normalMap: lthPbr ? lthPbr.normalMap : null,
          normalScale: new THREE.Vector2(0.72, 0.72),
          roughnessMap: lthPbr ? lthPbr.roughnessMap : null,
          aoMap: lthPbr ? lthPbr.aoMap : null,
          roughness: 0.62,
          metalness: 0.04,
          envMapIntensity: 0.52,
        }),
        jade: new THREE.MeshPhysicalMaterial({
          color: 0x198556,
          map: jdPbr ? jdPbr.map : null,
          normalMap: jdPbr ? jdPbr.normalMap : null,
          normalScale: new THREE.Vector2(0.35, 0.35),
          roughnessMap: jdPbr ? jdPbr.roughnessMap : null,
          emissive: 0x063822,
          emissiveIntensity: 0.25,
          roughness: 0.18,
          metalness: 0.03,
          clearcoat: 0.96,
          clearcoatRoughness: 0.09,
          sheen: 0.30,
          sheenColor: new THREE.Color(0x66e8ad),
          envMapIntensity: 1.25,
        }),
        smokedGlass: new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          attenuationColor: new THREE.Color(0x146e48),
          attenuationDistance: 0.35,
          transmission: 0.82,
          thickness: 0.25,
          ior: 1.5,
          roughness: 0.08,
          metalness: 0.04,
          clearcoat: 1.0,
          transparent: true,
        }),
        parchment: new THREE.MeshStandardMaterial({
          color: 0xdccaa4, roughness: 0.85, metalness: 0.02
        }),
        ruby: new THREE.MeshPhysicalMaterial({
          color: 0xb81424, emissive: 0x42040a, emissiveIntensity: 0.45,
          roughness: 0.10, metalness: 0.08, clearcoat: 1.0, clearcoatRoughness: 0.05
        }),
        indigo: new THREE.MeshPhysicalMaterial({
          color: 0xc8d8f0,
          map: indPbr ? indPbr.map : null,
          normalMap: indPbr ? indPbr.normalMap : null,
          normalScale: new THREE.Vector2(0.32, 0.32),
          roughnessMap: indPbr ? indPbr.roughnessMap : null,
          aoMap: indPbr ? indPbr.aoMap : null,
          roughness: 0.28,
          metalness: 0.14,
          clearcoat: 0.88,
          clearcoatRoughness: 0.12,
          envMapIntensity: 1.25,
        }),
        celadon: new THREE.MeshPhysicalMaterial({
          color: 0x1d634a,
          map: jdPbr ? jdPbr.map : null,
          normalMap: jdPbr ? jdPbr.normalMap : null,
          normalScale: new THREE.Vector2(0.32, 0.32),
          roughnessMap: jdPbr ? jdPbr.roughnessMap : null,
          roughness: 0.22,
          metalness: 0.05,
          clearcoat: 0.92,
          clearcoatRoughness: 0.10,
          envMapIntensity: 1.15,
        }),
        cinnabar: makeLacquer(0x8a1c14, 0.32, 0.85, 0.15),
        sapphire: new THREE.MeshPhysicalMaterial({
          color: 0x1b4fb8, emissive: 0x0b2256, emissiveIntensity: 0.48,
          roughness: 0.10, metalness: 0.08, clearcoat: 1.0, clearcoatRoughness: 0.05
        }),
        amber: new THREE.MeshPhysicalMaterial({
          color: 0xd8881a, emissive: 0x5c3004, emissiveIntensity: 0.45,
          roughness: 0.12, metalness: 0.08, clearcoat: 1.0, clearcoatRoughness: 0.06
        }),
        darkInterior: new THREE.MeshStandardMaterial({
          color: 0x120b09, roughness: 0.92, metalness: 0.02
        }),
      };
    }

    buildEnvironment() {
      // Lighting: Sculptural ACESFilmic warm tungsten key + cool Hanoi moonlight rim (NO flat ambient wash)
      const amb = new THREE.AmbientLight(0x2a1f18, 0.32);
      this.scene.add(amb);

      const hemi = new THREE.HemisphereLight(0xffebd0, 0x2c2018, 0.72);
      this.scene.add(hemi);

      // Primary warm golden tungsten museum key SpotLight (upper-left front, 2048x2048 soft shadows)
      this.keyLight = new THREE.SpotLight(0xffc27a, 3.1, 22, Math.PI * 0.42, 0.72, 1.05);
      this.keyLight.position.set(-3.1, 4.4, 3.6);
      this.keyLight.target.position.set(0.05, 1.25, 0);
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(2048, 2048);
      this.keyLight.shadow.bias = -0.00035;
      this.scene.add(this.keyLight, this.keyLight.target);

      // Warm bounced front fill so puzzle reliefs & brass filigree sparkle cleanly
      const frontFill = new THREE.PointLight(0xffcb92, 1.15, 12, 1.45);
      frontFill.position.set(-0.25, 2.15, 3.85);
      this.frontFill = frontFill;
      this.scene.add(frontFill);

      // Cool moonlit blue fill from the French-colonial rainy Hanoi window (warm/cool ArtStation contrast!)
      const rightFill = new THREE.PointLight(0x78b6ec, 0.65, 8.5, 1.6);
      rightFill.position.set(3.1, 2.8, -1.6);
      this.rightMoonFill = rightFill;
      this.scene.add(rightFill);

      // Left-side warm study bounce
      const leftFill = new THREE.PointLight(0xffc888, 0.55, 8.5, 1.6);
      leftFill.position.set(-3.25, 2.3, 0.6);
      this.scene.add(leftFill);

      // Crisp cool moonlit blue rim light from rear-right mullioned window
      this.rimLight = new THREE.DirectionalLight(0x8ec0ff, 1.25);
      this.rimLight.position.set(3.6, 3.85, -4.6);
      this.scene.add(this.rimLight);

      // === BLENDER 4.2.5 CYCLES 2K GI BAKED SCULPTED CURATOR'S STUDY SHELL ===
      const AAA_SHELL = window.AAA_ASSETS;
      const studyShell = AAA_SHELL ? AAA_SHELL.getBakedGLB("curator_study_shell") : null;
      const studyLM = AAA_SHELL ? AAA_SHELL.lightmapStudy : null;
      if (studyShell) {
        const lmIntensity = 1.65;
        const makeStudyMat = (baseMat, tintHex) => {
          const m = baseMat.clone();
          if (tintHex !== undefined) m.color.setHex(tintHex);
          if (studyLM) {
            m.lightMap = studyLM;
            m.lightMapIntensity = lmIntensity;
          }
          m.needsUpdate = true;
          return m;
        };
        const slotMap = {
          Study_Plaster:  makeStudyMat(this.mats.plasterWall, 0xede2cf),
          Study_Walnut:   makeStudyMat(this.mats.walnut, 0xb88b66),
          Study_Rosewood: makeStudyMat(this.mats.deskRosewood, 0x9e6344),
          Study_Ebony:    makeStudyMat(this.mats.ebony, 0x4c372c),
          Study_Brass:    makeStudyMat(this.mats.brass, 0xe8be6a),
          Study_Leather:  makeStudyMat(this.mats.leatherBlotter, 0xd8ece0),
        };
        studyShell.traverse((node) => {
          if (!node.isMesh) return;
          node.receiveShadow = true;
          node.castShadow = false;
          const mName = node.material && node.material.name ? node.material.name : "";
          if (slotMap[mName]) node.material = slotMap[mName];
        });
        this.scene.add(studyShell);
        this.studyShell = studyShell;
      } else {
        const tableTop = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.24, 5.6), this.mats.deskRosewood);
        tableTop.position.set(0, -0.12, 0);
        tableTop.receiveShadow = true;
        this.scene.add(tableTop);
      }

      // Warm golden desk-lamp light pool on table surface
      const lampPoolMat = new THREE.MeshBasicMaterial({
        map: this.glowHaloTex,
        color: 0xffb862,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const lampPool = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.9), lampPoolMat);
      lampPool.rotation.x = -Math.PI / 2;
      lampPool.position.set(-1.55, 0.003, 0.75);
      this.scene.add(lampPool);

      // Dark velvet runner mat beneath cabinet with beveled brass trim & soft contact shadow
      this.addContactShadow(this.scene, 0, 0, 1.72, 1.32, 0.68, 0.002);
      const runner = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.016, 2.02), this.mats.velvet);
      runner.position.set(0, 0.009, 0);
      runner.receiveShadow = true;
      this.scene.add(runner);
      const runnerTrim = new THREE.Mesh(new THREE.BoxGeometry(2.84, 0.011, 2.10), this.mats.brass);
      runnerTrim.position.set(0, 0.005, 0);
      this.scene.add(runnerTrim);

      // =========================================================================
      // ATMOSPHERIC MUSEUM CURATOR'S STUDY BACKDROP (No bare gray wall / blue stripes!)
      // =========================================================================
      const wainMat = this.mats.walnut;
      const upperWallMat = this.mats.plasterWall;

      if (!this.studyShell) {
        const backUpper = new THREE.Mesh(new THREE.PlaneGeometry(18, 7.6), upperWallMat);
        backUpper.position.set(0, 5.4, -3.55);
        const backWainscot = new THREE.Mesh(new THREE.PlaneGeometry(18, 2.6), wainMat);
        backWainscot.position.set(0, 0.9, -3.50);
        const dadoRail = new THREE.Mesh(new THREE.BoxGeometry(18, 0.10, 0.12), this.mats.rosewood);
        dadoRail.position.set(0, 2.22, -3.46);
        this.scene.add(backUpper, backWainscot, dadoRail);
      }

      // Recessed Built-In Mahogany Bookshelf (left back wall) packed with leather-bound volumes
      const shelfTex = T.createBookshelfTexture();
      const shelfMat = new THREE.MeshStandardMaterial({ map: shelfTex, roughness: 0.72, metalness: 0.08 });
      const bookcase = new THREE.Group();
      bookcase.position.set(-3.65, 2.65, -3.42);
      const bcBack = new THREE.Mesh(new THREE.PlaneGeometry(2.75, 4.1), shelfMat);
      const bcFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.3, 0.28), this.mats.rosewood);
      bcFrameL.position.set(-1.42, 0, 0.08);
      const bcFrameR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.3, 0.28), this.mats.rosewood);
      bcFrameR.position.set(1.42, 0, 0.08);
      const bcCrown = new THREE.Mesh(new THREE.BoxGeometry(3.12, 0.18, 0.36), this.mats.ebony);
      bcCrown.position.set(0, 2.15, 0.10);
      const bcCrownTrim = new THREE.Mesh(new THREE.BoxGeometry(3.16, 0.03, 0.38), this.mats.bronze);
      bcCrownTrim.position.set(0, 2.06, 0.10);
      bookcase.add(bcBack, bcFrameL, bcFrameR, bcCrown, bcCrownTrim);
      // 3D projecting shelf ledges
      for (let s = 0; s < 4; s++) {
        const ledge = new THREE.Mesh(new THREE.BoxGeometry(2.76, 0.055, 0.22), this.mats.rosewood);
        ledge.position.set(0, -1.96 + s * 1.02, 0.06);
        bookcase.add(ledge);
      }
      // Populate bookcase shelves with real Poly Haven CC0 glTF leather-bound books & antique ceramic vase
      const AAA_BC = window.AAA_ASSETS;
      if (AAA_BC) {
        const shelfYs = [-1.93, -0.91, 0.11, 1.13];
        shelfYs.forEach((sy, idx) => {
          const bkL = AAA_BC.placeModel("book_encyclopedia_set_01", { targetHeight: 0.58, x: -0.62, y: sy, z: 0.05, rotY: idx % 2 === 0 ? 0.04 : -0.05 });
          if (bkL) bookcase.add(bkL);
          const bkR = AAA_BC.placeModel("book_encyclopedia_set_01", { targetHeight: 0.56, x: 0.55, y: sy, z: 0.05, rotY: Math.PI + (idx % 2 === 0 ? -0.04 : 0.04) });
          if (bkR) bookcase.add(bkR);
        });
        const bcVase = AAA_BC.placeModel("antique_ceramic_vase_01", { targetHeight: 0.54, x: 0.02, y: 1.13, z: 0.06 });
        if (bcVase) bookcase.add(bcVase);
      }
      this.scene.add(bookcase);

      // Framed Antique Ink-Wash & Calligraphy Hanging Scroll (center-left wall)
      const scrollArtTex = (window.AAA_ASSETS && window.AAA_ASSETS.getArt("vietnamese_scroll")) || T.createScrollArtTexture();
      const scrollArtMat = new THREE.MeshStandardMaterial({
        map: scrollArtTex, roughness: 0.76, metalness: 0.03, envMapIntensity: 0.45
      });
      const scrollGroup = new THREE.Group();
      scrollGroup.position.set(-1.15, 3.25, -3.45);
      const sFrame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.18, 0.06), this.mats.rosewood);
      const sArt = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 2.00), scrollArtMat);
      sArt.position.z = 0.034;
      const sRodTop = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.34, 12), this.mats.brass);
      sRodTop.rotation.z = Math.PI / 2; sRodTop.position.set(0, 1.12, 0.03);
      const sRodBot = sRodTop.clone(); sRodBot.position.y = -1.12;
      scrollGroup.add(sFrame, sArt, sRodTop, sRodBot);
      this.scene.add(scrollGroup);

      // Rear-Right French-Colonial Mullioned Moonlit Window (replaces flat blue blind stripes!)
      const winGroup = new THREE.Group();
      winGroup.position.set(2.85, 3.15, -3.44);
      const winArtTex = (window.AAA_ASSETS && window.AAA_ASSETS.getArt("rainy_hanoi_window")) || T.createStudyWindowTexture();
      const winGlassMat = new THREE.MeshStandardMaterial({
        map: winArtTex,
        emissiveMap: winArtTex,
        emissive: new THREE.Color(0x9bc4e8),
        emissiveIntensity: 0.68,
        roughness: 0.22,
        metalness: 0.05,
      });
      const winPane = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 2.65), winGlassMat);
      const mulV = new THREE.Mesh(new THREE.BoxGeometry(0.055, 2.68, 0.06), this.mats.walnut);
      mulV.position.set(0, 0, 0.04);
      const mulH1 = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.05, 0.06), this.mats.walnut);
      mulH1.position.set(0, 0.42, 0.04);
      const mulH2 = mulH1.clone(); mulH2.position.set(0, -0.44, 0.04);
      winGroup.add(mulV, mulH1, mulH2);
      const winJambL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.86, 0.24), this.mats.rosewood);
      winJambL.position.set(-1.12, 0, 0.08);
      const winJambR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.86, 0.24), this.mats.rosewood);
      winJambR.position.set(1.12, 0, 0.08);
      const winHeader = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.18, 0.28), this.mats.ebony);
      winHeader.position.set(0, 1.44, 0.10);
      const winSill = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.12, 0.34), this.mats.rosewood);
      winSill.position.set(0, -1.36, 0.14);
      // Round 2: Deep burgundy pleated fabric drapes framing the window + brass curtain rod & tiebacks
      const drapeMat = this.mats.velvet.clone();
      drapeMat.side = THREE.DoubleSide;
      const makePleatedDrape = (w, h, folds, amp, tieY) => {
        const g = new THREE.PlaneGeometry(w, h, folds * 8, 24);
        const pos = g.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i), y = pos.getY(i);
          const yn = (y + h / 2) / h; // 0 bottom .. 1 top
          // gathered tighter near the brass tieback, fuller at the hem
          const tie = Math.exp(-Math.pow((y - tieY) / 0.28, 2));
          const gather = 1 - 0.42 * tie;
          const ph = ((x / w) + 0.5) * Math.PI * 2 * folds;
          const fold = Math.sin(ph) * 0.8 + Math.sin(ph * 2 + 0.7) * 0.2;
          pos.setX(i, x * gather + Math.sin(ph) * 0.012 * gather);
          pos.setZ(i, fold * amp * (0.75 + 0.25 * (1 - yn)) * gather + 0.02 * Math.sin(yn * 3.0));
          pos.setY(i, y - 0.03 * (1 - yn) * Math.abs(Math.sin(ph)));
        }
        g.computeVertexNormals();
        return g;
      };
      const drapeL = new THREE.Mesh(makePleatedDrape(0.50, 3.02, 4, 0.075, -0.35), drapeMat);
      drapeL.position.set(-1.25, -0.02, 0.20); drapeL.castShadow = true;
      const drapeR = new THREE.Mesh(makePleatedDrape(0.50, 3.02, 4, 0.075, -0.35), drapeMat);
      drapeR.position.set(1.25, -0.02, 0.20); drapeR.castShadow = true;
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 3.25, 16), this.mats.brass);
      rod.rotation.z = Math.PI / 2; rod.position.set(0, 1.60, 0.26);
      const finL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), this.mats.brassBright);
      finL.position.set(-1.64, 1.60, 0.26);
      const finR = finL.clone(); finR.position.x = 1.64;
      const tieMat = new THREE.MeshStandardMaterial({ color: 0xc9a050, roughness: 0.32, metalness: 0.85 });
      const tieL = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.018, 8, 24), tieMat);
      tieL.rotation.y = Math.PI / 2; tieL.scale.set(1.0, 1.25, 0.62); tieL.position.set(-1.25, -0.37, 0.22);
      const tieR = tieL.clone(); tieR.position.x = 1.25;
      const hookL = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), this.mats.brassBright);
      hookL.position.set(-1.50, -0.37, 0.12);
      const hookR = hookL.clone(); hookR.position.x = 1.50;
      // gathered header valance swag across the top of the window
      const valance = new THREE.Mesh(makePleatedDrape(2.75, 0.34, 9, 0.045, 99), drapeMat);
      valance.position.set(0, 1.40, 0.24);
      winGroup.add(winPane, winJambL, winJambR, winHeader, winSill, drapeL, drapeR, rod, finL, finR, tieL, tieR, hookL, hookR, valance);
      // Soft atmospheric moonlight bloom glow + volumetric rain-moon shaft from window
      this.addBloomHalo(winGroup, 0.15, 0.35, 0.20, 3.4, 0x7ac2f5, 0.24);
      const shaftMat = new THREE.MeshBasicMaterial({
        map: this.glowHaloTex,
        color: 0x8cc8ff,
        transparent: true,
        opacity: 0.11,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const moonShaft = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 5.2), shaftMat);
      moonShaft.position.set(-0.55, -0.85, 1.95);
      moonShaft.rotation.set(-0.58, -0.35, 0.22);
      winGroup.add(moonShaft);
      this.scene.add(winGroup);

      // Soft Bokeh Floating Golden Dust Motes in the warm study lamp beam
      const moteCount = 115;
      const motePos = new Float32Array(moteCount * 3);
      this.dustBasePos = new Float32Array(moteCount * 3);
      for (let i = 0; i < moteCount; i++) {
        const x = (Math.random() - 0.5) * 6.2;
        const y = 0.25 + Math.random() * 3.5;
        const z = (Math.random() - 0.5) * 4.6;
        motePos[i * 3] = this.dustBasePos[i * 3] = x;
        motePos[i * 3 + 1] = this.dustBasePos[i * 3 + 1] = y;
        motePos[i * 3 + 2] = this.dustBasePos[i * 3 + 2] = z;
      }
      const moteGeo = new THREE.BufferGeometry();
      moteGeo.setAttribute("position", new THREE.BufferAttribute(motePos, 3));
      const moteMat = new THREE.PointsMaterial({
        map: this.dustMoteTex,
        color: 0xffd78a,
        size: 0.075,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      this.dustParticles = new THREE.Points(moteGeo, moteMat);
      this.scene.add(this.dustParticles);

      // Brass Glint / Sparkle Burst Particle Pool (fires on every puzzle solve!)
      const maxGlints = 96;
      const gPos = new Float32Array(maxGlints * 3);
      for (let i = 0; i < maxGlints; i++) gPos[i * 3 + 1] = -999;
      const gGeo = new THREE.BufferGeometry();
      gGeo.setAttribute("position", new THREE.BufferAttribute(gPos, 3));
      const gMat = new THREE.PointsMaterial({
        map: this.dustMoteTex,
        color: 0xffe69c,
        size: 0.11,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      this.glintParticles = new THREE.Points(gGeo, gMat);
      this.glintParticles.frustumCulled = false;
      this.scene.add(this.glintParticles);
    }

    buildChapterDeskProps() {
      this.chapterProps = new THREE.Group();
      this.scene.add(this.chapterProps);
      if (this.chapterId === "ch2" && this.buildCh2DeskProps) {
        this.buildCh2DeskProps(this.chapterProps);
        return;
      }
      if (this.chapterId === "ch3" && this.buildCh3DeskProps) {
        this.buildCh3DeskProps(this.chapterProps);
        return;
      }

      // === CHAPTER I: REAL POLY HAVEN CC0 STUDY ARTIFACTS (GROUNDED ANTIQUE PEDESTAL PROPS) ===
      const AAA = window.AAA_ASSETS;
      if (!AAA) return;

      // Left Desk: Ornate Antique Porcelain & Brass Oil Lamp (vintage_oil_lamp) grounded on a warm study pedestal
      const oilLamp = AAA.placeModel("vintage_oil_lamp", {
        targetHeight: 1.38, x: -2.18, y: 0, z: 0.45, rotY: 0.35,
        glassOverride: true, glassTint: 0xffd288, glassOpacity: 0.55, envMapIntensity: 1.35
      });
      if (oilLamp) {
        this.addContactShadow(this.chapterProps, -2.18, 0.45, 0.48, 0.48, 0.78, 0.004);
        this.chapterProps.add(oilLamp);
      }
      this.addCandleFlame(this.chapterProps, -2.18, 1.37, 0.45, 1.35);
      const lampLight = new THREE.PointLight(0xffc978, 2.0, 8.5, 1.55);
      lampLight.position.set(-1.95, 1.32, 0.58);
      this.chapterProps.add(lampLight);

      // Left Foreground: Antique Brass Pocket Watch (vintage_pocket_watch) resting flat on desk
      const watch = AAA.placeModel("vintage_pocket_watch", {
        targetMaxDim: 0.44, x: -1.82, y: 0.004, z: 1.22, rotY: 0.48, envMapIntensity: 1.35
      });
      if (watch) {
        this.addContactShadow(this.chapterProps, -1.82, 1.22, 0.28, 0.28, 0.70, 0.004);
        this.chapterProps.add(watch);
      }

      // Right Desk: Real Leather-Bound Encyclopedia Stack (book_encyclopedia_set_01)
      const books = AAA.placeModel("book_encyclopedia_set_01", {
        targetHeight: 0.54, x: 2.32, y: 0, z: -0.25, rotY: -0.42
      });
      if (books) {
        this.addContactShadow(this.chapterProps, 2.32, -0.25, 0.58, 0.42, 0.75, 0.004);
        this.chapterProps.add(books);
      }

      // Right Midground: Ornate Brass Candleholders (brass_candleholders)
      const candles = AAA.placeModel("brass_candleholders", {
        targetHeight: 0.86, x: 2.08, y: 0, z: 0.62, rotY: -0.55, envMapIntensity: 1.35
      });
      if (candles) {
        this.addContactShadow(this.chapterProps, 2.08, 0.62, 0.42, 0.36, 0.76, 0.004);
        this.chapterProps.add(candles);
      }
      const candleLight = new THREE.PointLight(0xffb454, 0.85, 5.2, 1.7);
      candleLight.position.set(2.08, 0.98, 0.62);
      this.chapterProps.add(candleLight);

      // Right Foreground: Antique Brass Magnifying Glass lying FLAT on the rosewood desk
      const mag = AAA.placeModel("magnifying_glass_01", {
        targetMaxDim: 0.62, x: 1.72, y: 0.004, z: 1.12, localRotX: Math.PI / 2, rotY: -0.68,
        envMapIntensity: 1.45
      });
      if (mag) {
        this.addContactShadow(this.chapterProps, 1.72, 1.12, 0.36, 0.24, 0.65, 0.004);
        this.chapterProps.add(mag);
      }
    }

    buildCabinetShell() {
      this.cabinet = new THREE.Group();
      this.scene.add(this.cabinet);

      // Central cabinet plinth contact shadow + 4 carved rosewood & brass feet with individual AO
      this.addContactShadow(this.cabinet, 0, 0, 1.38, 0.96, 0.72, 0.019);
      const footCoords = [[-0.95, -0.60], [0.95, -0.60], [-0.95, 0.60], [0.95, 0.60]];
      footCoords.forEach(([fx, fz]) => {
        this.addContactShadow(this.cabinet, fx, fz, 0.24, 0.24, 0.80, 0.020);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.22), this.mats.ebony);
        foot.position.set(fx, 0.07, fz); foot.castShadow = true; foot.receiveShadow = true;
        const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.045, 0.25), this.mats.brassBright);
        shoe.position.set(fx, 0.022, fz);
        this.cabinet.add(foot, shoe);
      });
      // Beveled brass corner filigree brackets softening plinth & crown corners
      [[-1.12, 1.02, 0.77, 1, 1], [1.12, 1.02, 0.77, -1, 1], [-1.12, 2.50, 0.77, 1, 1], [1.12, 2.50, 0.77, -1, 1]].forEach(([cx, cy, cz, sx, sz]) => {
        const corner = makeBrassCorner(this.mats.brassBright);
        corner.position.set(cx, cy, cz);
        corner.scale.set(sx, 1, sz);
        this.cabinet.add(corner);
      });

      // Mount sculpted Blender beveled cornice, waist belt, plinth collar & hammered brass corner bosses
      const ch1Frame = window.AAA_ASSETS ? window.AAA_ASSETS.getBakedGLB("cabinet_ch1_ornate_frame") : null;
      if (ch1Frame) {
        const fMap = { Ch1_Ebony: this.mats.ebony, Ch1_Oxblood: this.mats.oxblood, Ch1_Brass: this.mats.brassBright };
        ch1Frame.traverse((n) => {
          if (!n.isMesh) return;
          n.castShadow = true;
          n.receiveShadow = true;
          const mn = n.material && n.material.name ? n.material.name : "";
          if (fMap[mn]) n.material = fMap[mn];
        });
        this.cabinet.add(ch1Frame);
      }

      // Lower plinth body (y = 0.14 .. 1.04)
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.90, 1.52), this.curShell);
      plinth.position.set(0, 0.59, 0);
      plinth.castShadow = true; plinth.receiveShadow = true;
      this.cabinet.add(plinth);

      // Brass molding belt separating plinth & upper body
      const belt = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.05, 1.58), this.mats.brass);
      belt.position.set(0, 1.045, 0);
      this.cabinet.add(belt);

      // Upper cabinet hollow carcass (y = 1.06 .. 2.52) so doors open into a real interior!
      // Back wall
      const backP = new THREE.Mesh(new THREE.BoxGeometry(2.18, 1.46, 0.10), this.curShell);
      backP.position.set(0, 1.79, -0.70); backP.castShadow = true; backP.receiveShadow = true;
      // Left wall
      const leftP = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.46, 1.48), this.curShell);
      leftP.position.set(-1.03, 1.79, 0); leftP.castShadow = true; leftP.receiveShadow = true;
      // Right wall
      const rightP = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.46, 1.48), this.curShell);
      rightP.position.set(1.03, 1.79, 0); rightP.castShadow = true; rightP.receiveShadow = true;
      // Interior floor & ceiling
      const intFloor = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.06, 1.38), this.mats.ebony);
      intFloor.position.set(0, 1.09, -0.02); intFloor.receiveShadow = true;
      const intCeil = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.06, 1.38), this.mats.ebony);
      intCeil.position.set(0, 2.49, -0.02);
      // Crimson velvet interior lining
      const intBackVelvet = new THREE.Mesh(new THREE.PlaneGeometry(1.88, 1.34), this.mats.velvet);
      intBackVelvet.position.set(0, 1.79, -0.64);
      const intFloorVelvet = new THREE.Mesh(new THREE.PlaneGeometry(1.88, 1.32), this.mats.velvet);
      intFloorVelvet.rotation.x = -Math.PI / 2;
      intFloorVelvet.position.set(0, 1.125, -0.02);
      this.cabinet.add(backP, leftP, rightP, intFloor, intCeil, intBackVelvet, intFloorVelvet);

      // Front vertical corner stiles framing the double doors
      const stileL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.46, 0.14), this.mats.ebony);
      stileL.position.set(-1.02, 1.79, 0.70);
      const stileR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.46, 0.14), this.mats.ebony);
      stileR.position.set(1.02, 1.79, 0.70);
      this.cabinet.add(stileL, stileR);

      // Upper cornice crown frame (hollow top well for Top Compartment!)
      const crownFront = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.16, 0.18), this.mats.ebony);
      crownFront.position.set(0, 2.58, 0.72);
      const crownBack = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.16, 0.18), this.mats.ebony);
      crownBack.position.set(0, 2.58, -0.72);
      const crownLeft = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 1.62), this.mats.ebony);
      crownLeft.position.set(-1.08, 2.58, 0);
      const crownRight = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 1.62), this.mats.ebony);
      crownRight.position.set(1.08, 2.58, 0);
      this.cabinet.add(crownFront, crownBack, crownLeft, crownRight);

      // Ornate Brass Corner Brackets at all 8 outer cabinet corners
      [[-1.1, 2.52, 0.76, 0], [1.1, 2.52, 0.76, 1], [-1.1, 1.04, 0.76, 0], [1.1, 1.04, 0.76, 1]].forEach(([x, y, z, flip]) => {
        const c = makeBrassCorner(this.mats.brass);
        c.position.set(x, y, z);
        if (flip) c.scale.x = -1;
        this.cabinet.add(c);
      });

      // Front Center Double Doors (hinged at x = -0.94 and x = +0.94, z = +0.74)
      const AAA_D = window.AAA_ASSETS;
      let doorTexL = T.createChapterDoorPanelTexture(this.chapterId, "left");
      let doorTexR = T.createChapterDoorPanelTexture(this.chapterId, "right");
      if (this.chapterId === "ch1" && AAA_D && AAA_D.art.lotus_lacquer_inlay) {
        doorTexL = AAA_D.getArt("lotus_lacquer_inlay");
        doorTexL.wrapS = THREE.ClampToEdgeWrapping; doorTexL.wrapT = THREE.ClampToEdgeWrapping;
        doorTexL.repeat.set(0.5, 1.0); doorTexL.offset.set(0.0, 0.0);
        doorTexR = AAA_D.getArt("lotus_lacquer_inlay");
        doorTexR.wrapS = THREE.ClampToEdgeWrapping; doorTexR.wrapT = THREE.ClampToEdgeWrapping;
        doorTexR.repeat.set(0.5, 1.0); doorTexR.offset.set(0.5, 0.0);
      }
      const doorMatL = new THREE.MeshPhysicalMaterial({
        map: doorTexL, roughness: 0.30, metalness: 0.10, clearcoat: 1.0, clearcoatRoughness: 0.24, envMapIntensity: 1.1
      });
      const doorMatR = new THREE.MeshPhysicalMaterial({
        map: doorTexR, roughness: 0.30, metalness: 0.10, clearcoat: 1.0, clearcoatRoughness: 0.24, envMapIntensity: 1.1
      });

      this.leftDoorPivot = new THREE.Group();
      this.leftDoorPivot.position.set(-0.94, 1.79, 0.73);
      const lDoor = new THREE.Mesh(new THREE.BoxGeometry(0.93, 1.40, 0.06), doorMatL);
      lDoor.position.set(0.465, 0, 0); lDoor.castShadow = true; lDoor.receiveShadow = true;
      const lPull = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 10, 20), this.mats.brassBright);
      lPull.position.set(0.84, 0, 0.045);
      const lPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.018, 24, 1, false, Math.PI, Math.PI), this.mats.brass);
      lPlate.rotation.x = Math.PI / 2; lPlate.rotation.z = Math.PI / 2;
      lPlate.position.set(0.93, 0, 0.036);
      this.leftDoorPivot.add(lDoor, lPull, lPlate);

      this.rightDoorPivot = new THREE.Group();
      this.rightDoorPivot.position.set(0.94, 1.79, 0.73);
      const rDoor = new THREE.Mesh(new THREE.BoxGeometry(0.93, 1.40, 0.06), doorMatR);
      rDoor.position.set(-0.465, 0, 0); rDoor.castShadow = true; rDoor.receiveShadow = true;
      const rPull = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 10, 20), this.mats.brassBright);
      rPull.position.set(-0.84, 0, 0.045);
      const rPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.018, 24, 1, false, 0, Math.PI), this.mats.brass);
      rPlate.rotation.x = Math.PI / 2; rPlate.rotation.z = Math.PI / 2;
      rPlate.position.set(-0.93, 0, 0.036);
      this.rightDoorPivot.add(rDoor, rPull, rPlate);

      this.cabinet.add(this.leftDoorPivot, this.rightDoorPivot);
    }

    // PUZZLE 1: Front Face — Mother-of-Pearl Lotus Inlay Slide Puzzle

    // Distinct 3D architectural ornaments per chapter (Astrolabe Crown for Ch2, Pagoda Eaves & Jade Finials for Ch3)
    buildChapterOrnaments() {
      if (this.chapterId === "ch2") {
        // Imperial Astrolabe Box (Hue 1889): Gilt-bronze armillary astrolabe crest + 4 crescent corner finials
        const crown = new THREE.Group();
        crown.position.set(0, 2.74, -0.45);
        const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.018, 12, 36), this.mats.brassBright);
        const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.015, 12, 32), this.mats.brassBright);
        r2.rotation.y = Math.PI / 3;
        const r3 = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.013, 12, 28), this.mats.brassBright);
        r3.rotation.x = Math.PI / 2.6;
        const core = new THREE.Mesh(new THREE.SphereGeometry(0.075, 18, 16), this.mats.sapphire);
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.20, 0.14, 20), this.mats.brass);
        ped.position.y = -0.22;
        crown.add(r1, r2, r3, core, ped);
        this.cabinet.add(crown);
        this.armillaryCrown = crown;

        // 4 gilt celestial finials on upper corners
        [[-1.08, 0.72], [1.08, 0.72], [-1.08, -0.72], [1.08, -0.72]].forEach(([x, z]) => {
          const spire = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 8), this.mats.brassBright);
          spire.position.set(x, 2.68, z);
          const orb = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), this.mats.sapphire);
          orb.position.set(x, 2.78, z);
          this.cabinet.add(spire, orb);
        });
      } else if (this.chapterId === "ch3") {
        // Alchemist's Jade Vault (Thang Long 1742): Swept ebony pagoda eaves + carved jade corner finials + cinnabar bands
        const eaveLower = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.07, 1.82), this.mats.ebony);
        eaveLower.position.set(0, 2.54, 0);
        const cinnabarBand = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.055, 1.66), this.mats.cinnabar);
        cinnabarBand.position.set(0, 1.07, 0);
        this.cabinet.add(eaveLower, cinnabarBand);

        // 4 upturned jade pagoda finials
        [[-1.22, 0.86], [1.22, 0.86], [-1.22, -0.86], [1.22, -0.86]].forEach(([x, z]) => {
          const fin = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), this.mats.dragonJade);
          fin.position.set(x, 2.64, z);
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 8, 16), this.mats.brassBright);
          ring.rotation.x = Math.PI / 2;
          ring.position.set(x, 2.58, z);
          this.cabinet.add(fin, ring);
        });
      }
    }

    buildLotusPuzzle() {
      const group = new THREE.Group();
      group.position.set(0, 0.74, 0.765);
      this.cabinet.add(group);

      // Ornate brass frame around the 4 vertical tracks
      const frameBack = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.56, 0.03), this.mats.ebony);
      group.add(frameBack);
      const borderT = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.04, 0.06), this.mats.brass);
      borderT.position.y = 0.28;
      const borderB = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.04, 0.06), this.mats.brass);
      borderB.position.y = -0.28;
      const borderL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.60, 0.06), this.mats.brass);
      borderL.position.x = -0.80;
      const borderR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.60, 0.06), this.mats.brass);
      borderR.position.x = 0.80;
      group.add(borderT, borderB, borderL, borderR);

      // Alignment reference brass notches on left & right rails
      [-0.78, 0.78].forEach(nx => {
        const notch = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.024, 0.075), this.mats.brassBright);
        notch.position.set(nx, -0.095, 0.01);
        group.add(notch);
      });

      const stripTex = T.createChapterStripTextures(this.chapterId);
      this.lotusStrips = [];
      for (let i = 0; i < 4; i++) {
        const mat = new THREE.MeshPhysicalMaterial({
          map: stripTex[i], roughness: 0.18, metalness: 0.12,
          clearcoat: 0.9, clearcoatRoughness: 0.12
        });
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.355, 0.37, 0.036), mat);
        strip.position.set(-0.555 + i * 0.37, 0, 0.022);
        this.registerClickable(strip, "lotus_strip", { index: i });
        group.add(strip);
        this.lotusStrips.push(strip);
      }
    }

    // Hidden Front Lower Lacquer Drawer (opens when Lotus puzzle solved)
    buildHiddenDrawer() {
      this.drawerGroup = new THREE.Group();
      this.drawerGroup.position.set(0, 0.28, 0.68);
      this.cabinet.add(this.drawerGroup);

      // Drawer front face flush with plinth when closed
      const front = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.22, 0.06), this.mats.ebony);
      front.position.set(0, 0, 0.08);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.40, 0.025, 0.075), this.mats.brass);
      trim.position.set(0, 0.105, 0.08);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 12), this.mats.brassBright);
      knob.position.set(0, 0, 0.125);
      // Drawer tray box
      const tray = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.14, 0.56), this.mats.rosewood);
      tray.position.set(0, -0.02, -0.22);
      const trayVelvet = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.48), this.mats.velvet);
      trayVelvet.rotation.x = -Math.PI / 2;
      trayVelvet.position.set(0, 0.052, -0.22);
      this.drawerGroup.add(front, trim, knob, tray, trayVelvet);

      // Tarnished Brass Key resting inside drawer
      this.drawerKeyGroup = new THREE.Group();
      this.drawerKeyGroup.position.set(-0.26, 0.08, -0.16);
      this.drawerKeyGroup.rotation.y = 0.28;
      const kBow = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.014, 10, 20), this.mats.brassBright);
      kBow.rotation.x = Math.PI / 2;
      const kShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.24, 10), this.mats.brassBright);
      kShaft.rotation.z = Math.PI / 2; kShaft.position.x = 0.16;
      const kBit1 = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.014, 0.06), this.mats.brassBright);
      kBit1.position.set(0.24, 0, 0.03);
      const kBit2 = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.014, 0.045), this.mats.brassBright);
      kBit2.position.set(0.20, 0, 0.024);
      const kHit = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.22), new THREE.MeshBasicMaterial({ visible: false }));
      kHit.position.x = 0.11;
      this.registerClickable(kHit, "pickup_key");
      this.drawerKeyGroup.add(kBow, kShaft, kBit1, kBit2, kHit);
      this.drawerGroup.add(this.drawerKeyGroup);

      // Curator's Journal resting inside drawer
      this.drawerJournalGroup = new THREE.Group();
      this.drawerJournalGroup.position.set(0.28, 0.08, -0.18);
      this.drawerJournalGroup.rotation.y = -0.12;
      const jCover = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.045, 0.26), this.curAccent);
      const jPages = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.036, 0.23), this.mats.parchment);
      jPages.position.x = 0.01;
      const jClasp = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.052, 0.07), this.mats.brassBright);
      jClasp.position.x = 0.175;
      this.registerClickable(jCover, "pickup_journal");
      this.drawerJournalGroup.add(jCover, jPages, jClasp);
      this.drawerGroup.add(this.drawerJournalGroup);
    }

    // PUZZLE 2: Right Face — Keyhole Cover Plate & Five-Element Concentric Brass Dial
    buildElementsDial() {
      this.dialRoot = new THREE.Group();
      this.dialRoot.position.set(1.105, 1.76, 0);
      this.cabinet.add(this.dialRoot);

      // Recessed ebony backing well
      const backPlate = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.24, 1.24), this.mats.ebony);
      this.dialRoot.add(backPlate);

      // 5 Concentric Stepped Engraved Brass Rings (Outer 0 -> Inner 4)
      const radii = [0.54, 0.45, 0.36, 0.27, 0.18];
      this.elementRings = [];
      for (let i = 0; i < 5; i++) {
        const ringG = new THREE.Group();
        ringG.position.x = 0.02 + i * 0.018;
        const r = radii[i];
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.008, 0.022, 48), this.mats.brass);
        cyl.rotation.z = -Math.PI / 2;
        const faceTex = T.createChapterRingTexture(this.chapterId, i);
        const faceMat = new THREE.MeshStandardMaterial({
          map: faceTex, roughness: 0.32, metalness: 0.72
        });
        const face = new THREE.Mesh(new THREE.CircleGeometry(r * 0.99, 48), faceMat);
        face.rotation.y = Math.PI / 2;
        face.position.x = 0.012;
        this.registerClickable(face, "element_ring", { index: i });
        this.registerClickable(cyl, "element_ring", { index: i });
        ringG.add(cyl, face);
        this.dialRoot.add(ringG);
        this.elementRings.push(ringG);
      }

      // Center ornate ruby & brass boss
      const centerBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.04, 24), this.mats.brassBright);
      centerBoss.rotation.z = -Math.PI / 2; centerBoss.position.x = 0.115;
      const centerRuby = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), this.mats.ruby);
      centerRuby.position.x = 0.135;
      this.dialRoot.add(centerBoss, centerRuby);

      // Fixed 12 o'clock Open-Windowed Brass Caliper & Ruby Pointer (frames active glyphs without blocking them!)
      const railL = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.52, 0.012), this.mats.brassBright);
      railL.position.set(0.135, 0.36, -0.058);
      const railR = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.52, 0.012), this.mats.brassBright);
      railR.position.set(0.135, 0.36, 0.058);
      const ptrCrown = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.14), this.mats.brassBright);
      ptrCrown.position.set(0.135, 0.61, 0);
      const ptrTip = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.085, 4), this.mats.ruby);
      ptrTip.rotation.z = Math.PI;
      ptrTip.position.set(0.14, 0.565, 0);
      this.dialRoot.add(railL, railR, ptrCrown, ptrTip);

      // Hinged Brass Cover Plate with Keyhole (tucked flush against right face when closed)
      this.dialCoverPivot = new THREE.Group();
      this.dialCoverPivot.position.set(0.125, 0, -0.60);
      const cover = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.22, 1.20), this.mats.brass);
      cover.position.set(0, 0, 0.60); cover.castShadow = true;
      const coverFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.06, 1.04), this.curShell);
      coverFrame.position.set(0.008, 0, 0.60);
      const escutcheon = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.03, 24), this.mats.brassBright);
      escutcheon.rotation.z = -Math.PI / 2;
      escutcheon.position.set(0.045, 0, 0.60);
      const keyholeTop = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.04, 14), this.mats.ebony);
      keyholeTop.rotation.z = -Math.PI / 2; keyholeTop.position.set(0.052, 0.022, 0.60);
      const keyholeSlot = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.022), this.mats.ebony);
      keyholeSlot.position.set(0.052, -0.015, 0.60);

      // Animated inserted key (hidden until used)
      this.insertedKey = new THREE.Group();
      this.insertedKey.position.set(0.16, 0, 0.60);
      this.insertedKey.visible = false;
      const ikShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.22, 10), this.mats.brassBright);
      ikShaft.rotation.z = Math.PI / 2;
      const ikBow = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.015, 10, 20), this.mats.brassBright);
      ikBow.rotation.y = Math.PI / 2; ikBow.position.x = 0.12;
      this.insertedKey.add(ikShaft, ikBow);

      this.registerClickable(cover, "dial_keyhole");
      this.registerClickable(coverFrame, "dial_keyhole");
      this.registerClickable(escutcheon, "dial_keyhole");
      this.dialCoverPivot.add(cover, coverFrame, escutcheon, keyholeTop, keyholeSlot, this.insertedKey);
      this.dialRoot.add(this.dialCoverPivot);
    }

    // Top Lid Compartment (opens when Five-Element Dial is solved -> yields Lens + 3 Bronze Weights)
    buildTopCompartment() {
      // Velvet tray well inside crown
      const wellFloor = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.04, 1.24), this.mats.velvet);
      wellFloor.position.set(0, 2.53, 0);
      this.cabinet.add(wellFloor);

      // Hinged Top Lacquer Lid (hinged at rear z = -0.76)
      this.topLidPivot = new THREE.Group();
      this.topLidPivot.position.set(0, 2.66, -0.76);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.09, 1.66), this.curShell);
      lid.position.set(0, 0.045, 0.76); lid.castShadow = true; lid.receiveShadow = true;
      const lidCap = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.05, 1.32), this.mats.ebony);
      lidCap.position.set(0, 0.105, 0.76);
      const lidTrim = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.025, 1.36), this.mats.brass);
      lidTrim.position.set(0, 0.095, 0.76);
      this.topLidPivot.add(lid, lidCap, lidTrim);
      this.cabinet.add(this.topLidPivot);

      // Smoked-Glass Lens resting on left side of top velvet tray
      this.topLensGroup = new THREE.Group();
      this.topLensGroup.position.set(-0.46, 2.58, 0.06);
      const lensRim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.026, 12, 32), this.mats.brassBright);
      lensRim.rotation.x = Math.PI / 2;
      const lensGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 28), this.mats.smokedGlass);
      const lensHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.028, 0.24, 12), this.mats.brass);
      lensHandle.rotation.z = Math.PI / 2; lensHandle.position.set(0.28, 0, 0.08); lensHandle.rotation.y = -0.3;
      this.registerClickable(lensRim, "pickup_lens");
      this.registerClickable(lensGlass, "pickup_lens");
      this.topLensGroup.add(lensRim, lensGlass, lensHandle);
      this.cabinet.add(this.topLensGroup);

      // 3 Bronze Weights (1, 2, 5 luong) resting on right side of top velvet tray
      this.topWeightsGroup = new THREE.Group();
      this.topWeightsGroup.position.set(0.36, 2.56, 0.04);
      const wSpecs = [
        { val: 1, r: 0.065, h: 0.09, x: -0.24 },
        { val: 2, r: 0.082, h: 0.12, x: 0.02 },
        { val: 5, r: 0.105, h: 0.15, x: 0.30 }
      ];
      wSpecs.forEach(s => {
        const wg = new THREE.Group();
        wg.position.set(s.x, s.h * 0.5, 0);
        const body = new THREE.Mesh(new THREE.CylinderGeometry(s.r * 0.85, s.r, s.h, 20), this.mats.bronze);
        const knob = new THREE.Mesh(new THREE.SphereGeometry(s.r * 0.32, 12, 10), this.mats.brassBright);
        knob.position.y = s.h * 0.58;
        this.registerClickable(body, "pickup_weights");
        wg.add(body, knob);
        this.topWeightsGroup.add(wg);
      });
      this.cabinet.add(this.topWeightsGroup);
    }

    // PUZZLE 4: Left Face — Miniature Bronze Balance Scale & Interlocking Brass Gear Train
    buildBalanceScale() {
      this.scaleRoot = new THREE.Group();
      this.scaleRoot.position.set(-1.105, 1.72, 0);
      this.cabinet.add(this.scaleRoot);

      // Recessed velvet & brass alcove
      const alcoveBack = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.24, 1.24), this.mats.velvet);
      this.scaleRoot.add(alcoveBack);
      const alcoveFrameT = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 1.28), this.mats.brass);
      alcoveFrameT.position.y = 0.62;
      const alcoveFrameB = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 1.28), this.mats.brass);
      alcoveFrameB.position.y = -0.62;
      this.scaleRoot.add(alcoveFrameT, alcoveFrameB);

      // Central brass pillar
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.042, 0.66, 16), this.mats.brass);
      pillar.position.set(-0.14, -0.06, 0);
      const pillarBase = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.34), this.mats.ebony);
      pillarBase.position.set(-0.14, -0.40, 0);
      const goldJewel = new THREE.Mesh(new THREE.SphereGeometry(0.028, 14, 10), this.mats.ruby);
      goldJewel.position.set(-0.14, 0.34, 0);
      this.scaleRoot.add(pillar, pillarBase, goldJewel);

      // Pivoting Balance Beam (tilts around X axis)
      this.balanceBeam = new THREE.Group();
      this.balanceBeam.position.set(-0.14, 0.25, 0);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.036, 0.84), this.mats.brassBright);
      const ptr = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.11, 8), this.mats.brassBright);
      ptr.position.y = 0.07;
      this.balanceBeam.add(bar, ptr);
      this.scaleRoot.add(this.balanceBeam);

      // Front Pan (z = +0.36): Fixed VII (7 luong) Counterweight
      this.leftPanHolder = new THREE.Group();
      this.leftPanHolder.position.set(0, -0.02, 0.36);
      const c1 = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.28, 8), this.mats.brass);
      c1.position.y = -0.14;
      const panL = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.026, 24), this.mats.brass);
      panL.position.y = -0.28;
      const fixedW = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.16, 20), this.mats.bronze);
      fixedW.position.y = -0.19;
      const fixedKnob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), this.mats.brassBright);
      fixedKnob.position.y = -0.09;
      this.leftPanHolder.add(c1, panL, fixedW, fixedKnob);
      this.balanceBeam.add(this.leftPanHolder);

      // Rear Pan (z = -0.36): Interactive Player Weight Pan
      this.rightPanHolder = new THREE.Group();
      this.rightPanHolder.position.set(0, -0.02, -0.36);
      const c2 = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.28, 8), this.mats.brass);
      c2.position.y = -0.14;
      const panR = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.026, 24), this.mats.brassBright);
      panR.position.y = -0.28;
      const panHit = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.32, 16), new THREE.MeshBasicMaterial({ visible: false }));
      panHit.position.y = -0.16;
      this.registerClickable(panR, "scale_pan");
      this.registerClickable(panHit, "scale_pan");
      this.rightPanHolder.add(c2, panR, panHit);
      this.balanceBeam.add(this.rightPanHolder);

      // Placed weight meshes on right pan (toggled visible when placed)
      this.placedWeightMeshes = {};
      [
        { val: 1, r: 0.048, h: 0.075, z: -0.07, x: -0.04 },
        { val: 2, r: 0.062, h: 0.10,  z:  0.06, x: -0.03 },
        { val: 5, r: 0.078, h: 0.13,  z:  0.00, x:  0.05 }
      ].forEach(w => {
        const g = new THREE.Group();
        g.position.set(w.x, -0.265 + w.h * 0.5, w.z);
        g.visible = false;
        const b = new THREE.Mesh(new THREE.CylinderGeometry(w.r * 0.85, w.r, w.h, 18), this.mats.bronze);
        const k = new THREE.Mesh(new THREE.SphereGeometry(w.r * 0.34, 10, 8), this.mats.brassBright);
        k.position.y = w.h * 0.56;
        this.registerClickable(b, "scale_remove_weight", { val: w.val });
        g.add(b, k);
        this.rightPanHolder.add(g);
        this.placedWeightMeshes[w.val] = g;
      });

      // Interlocking 3-Gear Brass Train below the scale leading toward the front doors
      this.gears = [
        makeGearMesh(0.16, 0.045, 12, this.mats.brass),
        makeGearMesh(0.12, 0.045, 9,  this.mats.brassBright),
        makeGearMesh(0.15, 0.045, 11, this.mats.brass)
      ];
      this.gears[0].position.set(-0.04, -0.46, -0.28);
      this.gears[1].position.set(-0.04, -0.46,  0.00);
      this.gears[2].position.set(-0.04, -0.46,  0.27);
      this.gears.forEach(g => this.scaleRoot.add(g));
    }

    // PUZZLE 5: Interior Vault — Nested Red-and-Gold Lacquer Combination Box + Glowing Jade Seal
    buildInteriorVault() {
      this.vaultRoot = new THREE.Group();
      this.vaultRoot.position.set(0, 1.13, 0.02);
      this.cabinet.add(this.vaultRoot);

      // Warm interior lantern light
      this.interiorLight = new THREE.PointLight(0xffb45c, 0.0, 4.2, 1.6);
      this.interiorLight.position.set(0, 1.15, 0.15);
      this.vaultRoot.add(this.interiorLight);

      // Carved stepped interior altar pedestal
      const ped = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.14, 0.92), this.mats.ebony);
      ped.position.set(0, 0.07, -0.04);
      const pedTrim = new THREE.Mesh(new THREE.BoxGeometry(1.40, 0.025, 0.96), this.mats.brass);
      pedTrim.position.set(0, 0.14, -0.04);
      this.vaultRoot.add(ped, pedTrim);

      // Decorative miniature brass incense burner & scroll inside cabinet
      const censer = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.11, 18), this.mats.brass);
      censer.position.set(-0.74, 0.06, -0.35);
      this.vaultRoot.add(censer);

      // Ornate Nested Red-and-Gold Lacquer Box
      this.nestedBox = new THREE.Group();
      this.nestedBox.position.set(0, 0.15, 0.02);
      this.vaultRoot.add(this.nestedBox);

      const boxBase = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.40, 0.66), this.curAccent);
      boxBase.position.set(0, 0.20, 0); boxBase.castShadow = true;
      const boxGoldRim = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.035, 0.70), this.mats.brassBright);
      boxGoldRim.position.set(0, 0.39, 0);
      const boxVelvet = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.04, 0.56), this.mats.velvet);
      boxVelvet.position.set(0, 0.36, 0);
      this.nestedBox.add(boxBase, boxGoldRim, boxVelvet);

      // Hinged Lid of Nested Box (pivots at rear z = -0.33, y = 0.40)
      this.vaultLidPivot = new THREE.Group();
      this.vaultLidPivot.position.set(0, 0.40, -0.33);
      const nLid = new THREE.Mesh(new THREE.BoxGeometry(1.00, 0.16, 0.68), this.curAccent);
      nLid.position.set(0, 0.08, 0.33); nLid.castShadow = true;
      const nLidGold = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.03, 0.46), this.mats.brassBright);
      nLidGold.position.set(0, 0.165, 0.33);
      const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.04), this.mats.brassBright);
      clasp.position.set(0, -0.02, 0.68);
      this.vaultLidPivot.add(nLid, nLidGold, clasp);
      this.nestedBox.add(this.vaultLidPivot);

      // 4-Symbol Rotating Cylinder Tumbler Lock on front of nested box
      const tumTex = T.createChapterTumblerTexture(this.chapterId);
      const tumMat = new THREE.MeshStandardMaterial({ map: tumTex, roughness: 0.28, metalness: 0.35 });
      const lockPlate = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.22, 0.04), this.mats.brass);
      lockPlate.position.set(0, 0.21, 0.335);
      this.nestedBox.add(lockPlate);

      this.tumblers = [];
      for (let i = 0; i < 4; i++) {
        const tg = new THREE.Group();
        tg.position.set(-0.255 + i * 0.17, 0.21, 0.365);
        // Horizontal cylinder rotated so curved surface shows the 4 symbols vertically!
        // Cylinder side wraps around Y -> rotating Z by PI/2 puts axis along X, so rotating X cycles the 4 faces!
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.13, 24, 1, false), [tumMat, this.mats.brass, this.mats.brass]);
        cyl.rotation.z = Math.PI / 2;
        this.registerClickable(cyl, "vault_tumbler", { index: i });
        tg.add(cyl);
        this.nestedBox.add(tg);
        this.tumblers.push(tg);
      }

      // Distinct Sculpted 3D Relic per chapter inside the nested box
      this.jadeSealGroup = new THREE.Group();
      this.jadeSealGroup.position.set(0, 0.44, 0.02);
      const goldPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.025, 0.29), this.mats.brassBright);
      goldPlinth.position.y = -0.055;
      const glowColor = this.chapterId === "ch2" ? 0x4ca6ff : 0x28e896;
      const sealGlow = new THREE.PointLight(glowColor, 0.0, 2.8, 1.8);
      sealGlow.position.y = 0.26;
      this.jadeGlowLight = sealGlow;
      this.jadeSealGroup.add(goldPlinth, sealGlow);

      if (this.chapterId === "ch2") {
        // Ch2: Celestial Orrery Core (Sapphire globe + 3 gilt-bronze armillary rings)
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 20), this.mats.sapphire);
        orb.position.y = 0.08;
        const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.013, 12, 32), this.mats.brassBright);
        r1.position.y = 0.08;
        const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.011, 12, 28), this.mats.brassBright);
        r2.position.y = 0.08; r2.rotation.x = Math.PI / 2.4;
        const r3 = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.01, 12, 32), this.mats.brassBright);
        r3.position.y = 0.08; r3.rotation.y = Math.PI / 3;
        this.orreryRings.push(r1, r2, r3);
        this.registerClickable(orb, "inspect_jade_seal");
        this.registerClickable(r1, "inspect_jade_seal");
        this.jadeSealGroup.add(orb, r1, r2, r3);
      } else if (this.chapterId === "ch3") {
        // Ch3: Immortal Dragon Jade Reliquary Orb on Cinnabar Lotus Pedestal
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.07, 8), this.mats.cinnabar);
        ped.position.y = -0.01;
        const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.115, 2), this.mats.dragonJade);
        orb.position.y = 0.11;
        const halo1 = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.014, 10, 30), this.mats.brassBright);
        halo1.position.y = 0.11; halo1.rotation.x = Math.PI / 3;
        const halo2 = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.012, 10, 28), this.mats.dragonJade);
        halo2.position.y = 0.11; halo2.rotation.y = Math.PI / 2.5;
        this.orreryRings.push(halo1, halo2);
        this.registerClickable(orb, "inspect_jade_seal");
        this.registerClickable(ped, "inspect_jade_seal");
        this.jadeSealGroup.add(ped, orb, halo1, halo2);
      } else {
        // Ch1: Imperial Jade Seal (Ngọc Ấn Gia Truyền)
        const sealBase = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.11, 0.25), this.mats.jade);
        const sealStep = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.045, 0.20), this.mats.jade);
        sealStep.position.y = 0.07;
        const dragonArch = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.024, 14, 24, Math.PI * 1.15), this.mats.jade);
        dragonArch.position.y = 0.095; dragonArch.rotation.z = -0.22;
        const dragonHead = new THREE.Mesh(new THREE.DodecahedronGeometry(0.042, 0), this.mats.jade);
        dragonHead.position.set(0.068, 0.14, 0.01);
        const dragonCrest = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.045, 6), this.mats.brassBright);
        dragonCrest.position.set(0.075, 0.185, 0.01); dragonCrest.rotation.z = -0.35;
        const dragonTail = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), this.mats.jade);
        dragonTail.position.set(-0.072, 0.115, -0.01);
        this.registerClickable(sealBase, "inspect_jade_seal");
        this.registerClickable(dragonArch, "inspect_jade_seal");
        this.jadeSealGroup.add(sealBase, sealStep, dragonArch, dragonHead, dragonCrest, dragonTail);
      }
      this.nestedBox.add(this.jadeSealGroup);

      // Jade sparkle particles rising from open box
      const spCount = 55;
      const spPos = new Float32Array(spCount * 3);
      for (let i = 0; i < spCount; i++) {
        spPos[i * 3]     = (Math.random() - 0.5) * 0.7;
        spPos[i * 3 + 1] = 0.45 + Math.random() * 0.75;
        spPos[i * 3 + 2] = (Math.random() - 0.5) * 0.45;
      }
      const spGeo = new THREE.BufferGeometry();
      spGeo.setAttribute("position", new THREE.BufferAttribute(spPos, 3));
      this.jadeSparkleMat = new THREE.PointsMaterial({
        color: 0x7effcc, size: 0.036, transparent: true, opacity: 0.0,
        blending: THREE.AdditiveBlending, depthWrite: false
      });
      this.jadeSparkles = new THREE.Points(spGeo, this.jadeSparkleMat);
      this.nestedBox.add(this.jadeSparkles);
    }

    // UV / Hidden-Ink Calligraphy Layers (revealed only when Smoked-Glass Lens is active)
    buildHiddenInkLayers() {
      const frontTex = T.createChapterHiddenInkFrontTexture(this.chapterId);
      const frontMat = new THREE.MeshBasicMaterial({
        map: frontTex, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false
      });
      // Mounted cleanly across the front doors (moves with or hides when doors open; also subtle glow on lacquer)
      this.frontInkMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 1.24), frontMat);
      this.frontInkMesh.position.set(0, 1.79, 0.785);
      this.cabinet.add(this.frontInkMesh);
      this.hiddenInkMats.push(frontMat);

      const leftTex = T.createChapterHiddenInkLeftTexture(this.chapterId);
      const leftMat = new THREE.MeshBasicMaterial({
        map: leftTex, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false
      });
      this.leftInkMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.54), leftMat);
      this.leftInkMesh.rotation.y = -Math.PI / 2;
      this.leftInkMesh.position.set(-1.14, 2.38, 0);
      this.cabinet.add(this.leftInkMesh);
      this.hiddenInkMats.push(leftMat);
    }

    // Glowing Brass Inspection Hotspots (visible in Orbit overview, click to zoom in)
    buildHotspots() {
      const defs = window.CabinetChapters.get(this.chapterId).hotspots;

      defs.forEach(d => {
        const g = new THREE.Group();
        g.position.set(d.pos[0], d.pos[1], d.pos[2]);
        // Round 2: warm antique-gold pulsing brass marker with soft amber halo
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.056, 0.084, 40),
          new THREE.MeshBasicMaterial({ color: 0xd9a441, side: THREE.DoubleSide, transparent: true, opacity: 0.98, depthTest: false, toneMapped: false })
        );
        const ringHi = new THREE.Mesh(
          new THREE.RingGeometry(0.066, 0.074, 40),
          new THREE.MeshBasicMaterial({ color: 0xf3cf7e, side: THREE.DoubleSide, transparent: true, opacity: 0.98, depthTest: false, toneMapped: false })
        );
        ringHi.position.z = 0.001;
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({
          map: this.glowHaloTex, color: 0xffb454, transparent: true, opacity: 0.55,
          blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false
        }));
        halo.scale.set(0.40, 0.40, 1);
        halo.position.z = -0.002;
        const dot = new THREE.Mesh(
          new THREE.CircleGeometry(0.024, 20),
          new THREE.MeshBasicMaterial({ color: 0xf0c468, side: THREE.DoubleSide, transparent: true, opacity: 0.98, depthTest: false, toneMapped: false })
        );
        const rimOut = new THREE.Mesh(new THREE.RingGeometry(0.084, 0.092, 40), new THREE.MeshBasicMaterial({ color: 0x7a4e14, side: THREE.DoubleSide, transparent: true, opacity: 0.95, depthTest: false, toneMapped: false }));
        const rimIn = new THREE.Mesh(new THREE.RingGeometry(0.050, 0.056, 40), new THREE.MeshBasicMaterial({ color: 0x7a4e14, side: THREE.DoubleSide, transparent: true, opacity: 0.9, depthTest: false, toneMapped: false }));
        rimOut.position.z = 0.001; rimIn.position.z = 0.001;
        ring.renderOrder = 20; ringHi.renderOrder = 21; dot.renderOrder = 21; halo.renderOrder = 19; rimOut.renderOrder = 21; rimIn.renderOrder = 21;
        const hit = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), new THREE.MeshBasicMaterial({ visible: false }));
        this.registerClickable(hit, "zoom_view", { view: d.id });
        ring.add(ringHi, rimOut, rimIn);
        g.add(halo, ring, dot, hit);
        g.userData = { id: d.id, label: d.label, ring, dot, halo, rims: [rimOut, rimIn] };
        this.scene.add(g);
        this.hotspots.push(g);
      });
    }

    setHotspotVisible(id, vis) {
      const h = this.hotspots.find(x => x.userData.id === id);
      if (h) h.visible = vis;
    }

    springAnim(key, cur, target, stiffness = 135, damping = 14, dt = 0.016) {
      const v = this._vel[key] || 0;
      const [nv, nvel] = springStep(cur, v, target, stiffness, damping, dt);
      this._vel[key] = nvel;
      return nv;
    }

    update(dt, elapsed, camera, isOrbitView) {
      const a = this.animState;
      const lerp = (cur, tgt, sp) => cur + (tgt - cur) * Math.min(1, dt * sp);

      // Common lens reveal
      a.lensBlend = lerp(a.lensBlend, a.lensActive ? 1.0 : 0.0, 6.5);
      this.hiddenInkMats.forEach(m => {
        m.opacity = a.lensBlend * (0.86 + Math.sin(elapsed * 3.5) * 0.08);
      });

      // Organic floating golden dust motes in the warm lamp beam
      if (this.dustParticles && this.dustBasePos) {
        const posArr = this.dustParticles.geometry.attributes.position.array;
        const count = posArr.length / 3;
        for (let i = 0; i < count; i++) {
          const idx = i * 3;
          posArr[idx]     = this.dustBasePos[idx]     + Math.sin(elapsed * 0.35 + i * 0.7) * 0.12;
          posArr[idx + 1] = this.dustBasePos[idx + 1] + Math.sin(elapsed * 0.52 + i * 1.1) * 0.09;
          posArr[idx + 2] = this.dustBasePos[idx + 2] + Math.cos(elapsed * 0.30 + i * 0.9) * 0.10;
        }
        this.dustParticles.geometry.attributes.position.needsUpdate = true;
      }

      // Subtle warm flicker on desk lamp halo
      if (this.lampHalo) {
        this.lampHalo.material.opacity = 0.48 + Math.sin(elapsed * 5.2) * 0.03 + Math.sin(elapsed * 11.7) * 0.015;
      }

      // Update brass glint / sparkle burst particles
      if (this.glintParticles && this.glintPool.length > 0) {
        const gArr = this.glintParticles.geometry.attributes.position.array;
        for (let i = this.glintPool.length - 1; i >= 0; i--) {
          const p = this.glintPool[i];
          p.life -= dt;
          if (p.life <= 0) {
            this.glintPool.splice(i, 1);
            continue;
          }
          p.vy -= 1.8 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
        }
        for (let i = 0; i < 96; i++) {
          if (i < this.glintPool.length) {
            gArr[i * 3]     = this.glintPool[i].x;
            gArr[i * 3 + 1] = this.glintPool[i].y;
            gArr[i * 3 + 2] = this.glintPool[i].z;
          } else {
            gArr[i * 3 + 1] = -999;
          }
        }
        this.glintParticles.geometry.attributes.position.needsUpdate = true;
      }

      const ringHiSync = (h) => { h.userData.ring.children.forEach((c) => { if (c.material && !(h.userData.rims || []).includes(c)) c.material.opacity = h.userData.ring.material.opacity; }); };
      // Billboard & pulse glowing brass hotspots in Orbit overview
      this.hotspots.forEach((h, idx) => {
        if (!h.visible) return;
        h.lookAt(camera.position);
        const breathe = Math.sin(elapsed * 2.4 + idx * 0.9);
        const pulse = 1 + breathe * 0.12;
        h.userData.ring.scale.setScalar(pulse);
        if (h.userData.halo) {
          h.userData.halo.scale.setScalar(0.40 + breathe * 0.05);
          h.userData.halo.material.opacity = lerp(h.userData.halo.material.opacity, isOrbitView ? 0.48 + breathe * 0.16 : 0.0, 10);
        }
        const targetOp = isOrbitView ? 0.92 : 0.0;
        h.userData.ring.material.opacity = lerp(h.userData.ring.material.opacity, targetOp, 10);
        (h.userData.rims || []).forEach((rm) => { rm.material.opacity = h.userData.ring.material.opacity * 0.95; });
        ringHiSync(h);
        h.userData.dot.material.opacity = lerp(h.userData.dot.material.opacity, targetOp, 10);
        h.scale.setScalar(isOrbitView ? 1.0 : 0.001);
      });

      if (this.chapterId === "ch2" && typeof this.updateCh2 === "function") {
        this.updateCh2(dt, elapsed, lerp);
        return;
      }
      if (this.chapterId === "ch3" && typeof this.updateCh3 === "function") {
        this.updateCh3(dt, elapsed, lerp);
        return;
      }

      // Lotus strips — snappy spring settle!
      for (let i = 0; i < 4; i++) {
        a.stripY[i] = this.springAnim("strip_" + i, a.stripY[i], a.stripTargetY[i], 190, 15, dt);
        this.lotusStrips[i].position.y = a.stripY[i];
      }

      // Hidden Drawer slide out — weighted spring pop
      this.drawerGroup.position.z = this.springAnim("drawer", this.drawerGroup.position.z, 0.68 + a.drawerOpen * 0.56, 85, 11, dt);

      // Five-Element Cover Plate swing open
      this.dialCoverPivot.rotation.y = this.springAnim("cover", this.dialCoverPivot.rotation.y, a.coverOpen * 2.25, 72, 10, dt);
      if (a.keyInserted > 0) {
        this.insertedKey.visible = true;
        this.insertedKey.rotation.x = this.springAnim("key", this.insertedKey.rotation.x, Math.PI * 0.5, 150, 14, dt);
      }

      // 5 Concentric Element Rings — crisp ratchet spring overshoot
      for (let i = 0; i < 5; i++) {
        a.ringRot[i] = this.springAnim("ring_" + i, a.ringRot[i], a.ringTargetRot[i], 185, 14.5, dt);
        this.elementRings[i].rotation.x = a.ringRot[i];
      }

      // Top Lid Compartment hinge open
      this.topLidPivot.rotation.x = this.springAnim("topLid", this.topLidPivot.rotation.x, -a.topLidOpen * 1.48, 65, 10, dt);

      // Balance Scale beam tilt — pendulum spring settle!
      a.balanceTilt = this.springAnim("balance", a.balanceTilt, a.balanceTargetTilt, 95, 9.5, dt);
      this.balanceBeam.rotation.x = a.balanceTilt;
      this.leftPanHolder.rotation.x = -a.balanceTilt;
      this.rightPanHolder.rotation.x = -a.balanceTilt;

      // Interlocking Brass Gears
      if (a.gearsSpinning) {
        a.gearAngle += dt * 3.4;
        this.gears[0].rotation.x = a.gearAngle;
        this.gears[1].rotation.x = -a.gearAngle * 1.33;
        this.gears[2].rotation.x = a.gearAngle * 1.09;
      }

      // Front Center Double Doors swing wide open
      this.leftDoorPivot.rotation.y = this.springAnim("doorL", this.leftDoorPivot.rotation.y, -a.doorsOpen * 1.92, 52, 9.5, dt);
      this.rightDoorPivot.rotation.y = this.springAnim("doorR", this.rightDoorPivot.rotation.y, a.doorsOpen * 1.92, 52, 9.5, dt);
      this.interiorLight.intensity = lerp(this.interiorLight.intensity, a.doorsOpen * 1.05, 3.5);
      if (a.doorsOpen > 0.08) this.frontInkMesh.visible = false;

      // Interior Nested Box Tumblers & Lid
      for (let i = 0; i < 4; i++) {
        a.tumblerRot[i] = this.springAnim("tumbler_" + i, a.tumblerRot[i], a.tumblerTargetRot[i], 185, 14.5, dt);
        this.tumblers[i].rotation.x = a.tumblerRot[i];
      }
      this.vaultLidPivot.rotation.x = this.springAnim("vaultLid", this.vaultLidPivot.rotation.x, -a.vaultLidOpen * 1.72, 62, 10, dt);
      if (a.vaultLidOpen > 0.5) {
        this.jadeGlowLight.intensity = lerp(this.jadeGlowLight.intensity, 1.15 + Math.sin(elapsed * 3.0) * 0.18, 4);
        this.jadeSealGroup.position.y = 0.48 + Math.sin(elapsed * 2.2) * 0.035;
        this.jadeSealGroup.rotation.y += dt * 0.55;
        this.jadeSparkleMat.opacity = lerp(this.jadeSparkleMat.opacity, 0.85, 3);
      }
    }
  }

  window.CabinetSceneHelpers = { makeGearMesh, makeBrassCorner, springStep };
  window.CabinetScene = CabinetScene;
})();
