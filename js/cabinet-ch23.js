// Round 3 Unique 3D Silhouettes, Desk Props & Tactile Puzzle Mechanics
// for Chapter II (Imperial Astrolabe Box) & Chapter III (The Alchemist's Jade Vault)
(function() {
  const T = window.CabinetTextures;

  // Antique-brass bevelled index pointer with ivory inlay (replaces flat white triangle look)
  function makeAntiqueIndexPointer(mats) {
    const g = new THREE.Group();
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.052);
    shape.lineTo(0.030, 0.030);
    shape.lineTo(0, 0.044);
    shape.lineTo(-0.030, 0.030);
    shape.closePath();
    const brassMat = new THREE.MeshPhysicalMaterial({
      color: 0xb98a3c, metalness: 0.78, roughness: 0.32, clearcoat: 0.25, clearcoatRoughness: 0.3, envMapIntensity: 1.0
    });
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, {
      depth: 0.012, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2
    }), brassMat);
    body.castShadow = true;
    const inlayShape = new THREE.Shape();
    inlayShape.moveTo(0, -0.032);
    inlayShape.lineTo(0.015, 0.022);
    inlayShape.lineTo(-0.015, 0.022);
    inlayShape.closePath();
    const ivory = new THREE.Mesh(new THREE.ExtrudeGeometry(inlayShape, { depth: 0.004, bevelEnabled: false }),
      new THREE.MeshPhysicalMaterial({ color: 0xe6d3a6, roughness: 0.42, metalness: 0.0, clearcoat: 0.3 }));
    ivory.position.z = 0.017;
    g.add(body, ivory);
    return g;
  }

  const proto = window.CabinetScene.prototype;
  const makeGearMesh = window.CabinetSceneHelpers.makeGearMesh;

  // =========================================================================
  // CHAPTER II — IMPERIAL ASTROLABE BOX (HUẾ, 1889)
  // =========================================================================
  proto.buildCh2DeskProps = function(group) {
    // === CHAPTER II: REAL POLY HAVEN CC0 OBSERVATORY / ASTROLABE DESK PROPS ===
    const AAA = window.AAA_ASSETS;
    if (!AAA) return;

    const oilLamp = AAA.placeModel("vintage_oil_lamp", {
      targetHeight: 1.18, x: -2.32, y: 0, z: 0.45, rotY: 0.42,
      glassOverride: true, glassTint: 0xffd284, transmission: 0.78, envMapIntensity: 1.55
    });
    if (oilLamp) {
      this.addContactShadow(group, -2.32, 0.45, 0.46, 0.46, 0.76, 0.004);
      group.add(oilLamp);
    }
    this.addCandleFlame(group, -2.32, 1.17, 0.45, 1.25);
    const lanternGlow = new THREE.PointLight(0xffcf82, 1.45, 7.8, 1.55);
    lanternGlow.position.set(-2.32, 0.85, 0.45);
    group.add(lanternGlow);


    const compass = AAA.placeModel("seadogs_compass", {
      targetMaxDim: 0.56, x: -1.86, y: 0.005, z: 1.25, rotY: 0.55, envMapIntensity: 1.65
    });
    if (compass) {
      this.addContactShadow(group, -1.86, 1.25, 0.34, 0.34, 0.72, 0.004);
      group.add(compass);
    }

    const watch = AAA.placeModel("vintage_pocket_watch", {
      targetMaxDim: 0.48, x: 1.98, y: 0.005, z: 1.18, rotY: -0.62, envMapIntensity: 1.65
    });
    if (watch) {
      this.addContactShadow(group, 1.98, 1.18, 0.28, 0.28, 0.70, 0.004);
      group.add(watch);
    }

    const goblets = AAA.placeModel("brass_goblets", {
      targetHeight: 0.72, x: 2.38, y: 0, z: 0.45, rotY: -0.45, envMapIntensity: 1.60
    });
    if (goblets) {
      this.addContactShadow(group, 2.38, 0.45, 0.46, 0.38, 0.74, 0.004);
      group.add(goblets);
    }
    const books = AAA.placeModel("book_encyclopedia_set_01", {
      targetHeight: 0.56, x: 2.42, y: 0, z: -0.45, rotY: -0.35
    });
    if (books) {
      this.addContactShadow(group, 2.42, -0.45, 0.58, 0.42, 0.74, 0.004);
      group.add(books);
    }

    const mag = AAA.placeModel("magnifying_glass_01", {
      targetMaxDim: 0.62, x: -2.28, y: 0.004, z: -0.35, localRotX: Math.PI / 2, rotY: 0.85,
      envMapIntensity: 1.45
    });
    if (mag) {
      this.addContactShadow(group, -2.42, -0.42, 0.34, 0.24, 0.65, 0.004);
      group.add(mag);
    }
  };

  proto.buildCh2Astrolabe = function() {
    this.cabinet = new THREE.Group();
    this.scene.add(this.cabinet);

    // Mount sculpted Blender octagonal crown cornice, finials & beveled plinth molding
    const ch2Crown = window.AAA_ASSETS ? window.AAA_ASSETS.getBakedGLB("cabinet_ch2_crown_filigree") : null;
    if (ch2Crown) {
      const m2 = { Ch2_Ebony: this.mats.ebony, Ch2_Brass: this.mats.brassBright };
      ch2Crown.traverse((n) => {
        if (!n.isMesh) return;
        n.castShadow = true;
        n.receiveShadow = true;
        const mn = n.material && n.material.name ? n.material.name : "";
        if (m2[mn]) n.material = m2[mn];
      });
      this.cabinet.add(ch2Crown);
    }

    // 1. Hexagonal Stepped Gilt-Bronze & Midnight-Indigo Plinth + Contact AO
    this.addContactShadow(this.cabinet, 0, 0, 1.88, 1.88, 0.78, 0.019);
    const hexBase1 = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.66, 0.18, 6), this.mats.ebony);
    hexBase1.position.y = 0.09; hexBase1.castShadow = true; hexBase1.receiveShadow = true;
    const hexRim1 = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.57, 0.04, 6), this.mats.brassBright);
    hexRim1.position.y = 0.19;
    const hexBase2 = new THREE.Mesh(new THREE.CylinderGeometry(1.34, 1.44, 0.16, 6), this.mats.indigo);
    hexBase2.position.y = 0.28; hexBase2.castShadow = true;
    this.cabinet.add(hexBase1, hexRim1, hexBase2);

    // 2. Octagonal Astrolabe Chest Core (hollow-front architectural frame)
    const octBack = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.22, 1.72, 8, 1, false, Math.PI * 0.14, Math.PI * 1.72), this.mats.indigo);
    octBack.position.y = 1.22; octBack.castShadow = true; octBack.receiveShadow = true;
    this.cabinet.add(octBack);

    // Solid inner back + floor + ceiling for interior vault
    const innerFloor = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, 0.12, 8), this.mats.velvet);
    innerFloor.position.y = 0.96;
    const innerCeil = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 0.12, 8), this.mats.ebony);
    innerCeil.position.y = 2.12;
    this.cabinet.add(innerFloor, innerCeil);

    // 8 Ornate Vertical Gilt-Bronze Ribs around the octagonal perimeter
    for (let i = 0; i < 8; i++) {
      if (i === 0 || i === 7) continue; // keep front gear train & equatorial doors unoccluded
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const r = 1.18;
      const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 1.80, 10), this.mats.brassBright);
      rib.position.set(Math.sin(a) * r, 1.24, Math.cos(a) * r);
      rib.castShadow = true;
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), this.mats.brassBright);
      cap.position.set(Math.sin(a) * r, 2.18, Math.cos(a) * r);
      this.cabinet.add(rib, cap);
    }

    // Compass-Rose Upper Brass Bezel Collar
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(1.20, 0.055, 12, 8), this.mats.brassBright);
    bezel.rotation.x = Math.PI / 2;
    bezel.rotation.z = Math.PI / 8;
    bezel.position.y = 2.16;
    this.cabinet.add(bezel);

    // 3. Split-Petal Octagonal Brass Dome + Large Multi-Ring Rotating 3D Brass Armillary Sphere!
    this.ch2DomePetals = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const pivot = new THREE.Group();
      pivot.position.set(Math.sin(a) * 0.96, 2.20, Math.cos(a) * 0.96);
      pivot.rotation.y = a;
      const petal = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 0.08), this.mats.indigo);
      petal.position.set(0, 0.16, -0.18);
      petal.rotation.x = -0.58;
      const pTrim = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.05, 0.10), this.mats.brassBright);
      pTrim.position.set(0, 0.34, -0.30);
      pTrim.rotation.x = -0.58;
      pivot.add(petal, pTrim);
      this.cabinet.add(pivot);
      this.ch2DomePetals.push(pivot);
    }

    // Prominent Large Rotating 3D Brass Armillary Sphere crowning the top (y = 3.02)
    const armillary = new THREE.Group();
    armillary.position.set(0, 2.86, 0);
    const armBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 0.22, 16), this.mats.brassBright);
    armBase.position.y = -0.58;
    const meridian1 = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.032, 12, 48), this.mats.brassBright);
    const meridian2 = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.026, 12, 48), this.mats.brass);
    meridian2.rotation.y = Math.PI / 2;
    const ecliptic = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.034, 12, 48), this.mats.brassBright);
    ecliptic.rotation.x = Math.PI / 2;
    ecliptic.rotation.y = 0.41;
    const equator = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.022, 10, 40), this.mats.sapphire);
    equator.rotation.x = Math.PI / 2;
    const axisSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.48, 10), this.mats.brassBright);
    axisSpire.rotation.z = 0.41;
    const sunOrb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 16), this.mats.astrolabeGold);
    const moonOrb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 12), this.mats.sapphire);
    moonOrb.position.set(0.38, 0.08, 0);
    armillary.add(armBase, meridian1, meridian2, ecliptic, equator, axisSpire, sunOrb, moonOrb);
    this.cabinet.add(armillary);
    this.armillaryCrown = armillary;

    // 4. FRONT MECHANISM: Sun & Moon Meshed Gear Train (y = 0.88, z = 1.08)
    const gearPanel = new THREE.Group();
    gearPanel.position.set(0, 0.86, 1.12);
    this.cabinet.add(gearPanel);

    const gBack = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.72, 0.08), this.mats.ebony);
    const gFrame = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.78, 0.05), this.mats.brass);
    gFrame.position.z = -0.02;
    gearPanel.add(gBack, gFrame);

    const gearSpecs = [
      { x: -0.42, y: 0.02, r: 0.21, lbl: "SOL",     sym: "☉", acc: "#ffe985" },
      { x:  0.00, y: 0.02, r: 0.21, lbl: "ECLIPSE", sym: "◐", acc: "#9be2ff" },
      { x:  0.42, y: 0.02, r: 0.21, lbl: "LUNA",    sym: "☽", acc: "#e2f0ff" }
    ];
    this.ch2Gears = [];
    gearSpecs.forEach((gs, i) => {
      const gWrap = new THREE.Group();
      gWrap.position.set(gs.x, gs.y, 0.075);

      // Toothed brass gear rotated to face +Z
      const gearBody = makeGearMesh(gs.r, 0.045, 12, this.mats.brassBright);
      gearBody.rotation.y = Math.PI / 2;
      gWrap.add(gearBody);

      // Engraved Sun/Moon face with bold 12-o'clock eclipse notch
      const faceMat = new THREE.MeshStandardMaterial({
        map: T.createGearFaceTexture(gs.lbl, gs.sym, gs.acc),
        roughness: 0.28, metalness: 0.55
      });
      const faceDisc = new THREE.Mesh(new THREE.CylinderGeometry(gs.r * 0.80, gs.r * 0.80, 0.052, 28), faceMat);
      faceDisc.rotation.x = Math.PI / 2;
      this.registerClickable(faceDisc, "ch2_gear", { index: i });
      gWrap.add(faceDisc);
      gearPanel.add(gWrap);
      this.ch2Gears.push(gWrap);

      // Fixed 12-o'clock golden pointer triangle above each gear
      const ptr = makeAntiqueIndexPointer(this.mats);
      ptr.position.set(gs.x, gs.y + gs.r + 0.075, 0.085);
      gearPanel.add(ptr);
    });

    // Hidden Octagonal Front Drawer below Gear Train
    this.drawerGroup = new THREE.Group();
    this.drawerGroup.position.set(0, 0.44, 0.92);
    const dBox = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 0.58), this.mats.indigo);
    const dFront = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.19, 0.05), this.mats.brassBright);
    dFront.position.z = 0.29;
    const dVelvet = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.02, 0.50), this.mats.velvet);
    dVelvet.position.y = -0.05;
    this.drawerGroup.add(dBox, dFront, dVelvet);

    // Celestial Key inside drawer
    this.drawerKeyGroup = new THREE.Group();
    this.drawerKeyGroup.position.set(-0.20, 0.02, 0.08);
    const kBow = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 8, 18), this.mats.brassBright);
    kBow.rotation.x = Math.PI / 2;
    const kShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 10), this.mats.brassBright);
    kShaft.rotation.z = Math.PI / 2; kShaft.position.x = 0.14;
    const kHit = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.22), new THREE.MeshBasicMaterial({ visible: false }));
    this.registerClickable(kHit, "pickup_key");
    this.drawerKeyGroup.add(kBow, kShaft, kHit);
    this.drawerGroup.add(this.drawerKeyGroup);

    // Royal Star Chart Journal inside drawer
    this.drawerJournalGroup = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.032, 0.24), this.mats.parchment);
    this.drawerJournalGroup.position.set(0.22, 0.01, 0.08);
    this.registerClickable(this.drawerJournalGroup, "pickup_journal");
    this.drawerGroup.add(this.drawerJournalGroup);
    this.cabinet.add(this.drawerGroup);

    // 5. RIGHT FACE MECHANISM: Concentric Planetary Alignment Orrery (x = 1.12, y = 1.48)
    const orreryGroup = new THREE.Group();
    orreryGroup.position.set(1.12, 1.48, 0);
    this.cabinet.add(orreryGroup);

    const oBezel = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.042, 12, 40), this.mats.brassBright);
    oBezel.rotation.y = Math.PI / 2;
    const oPlate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.54, 0.54, 0.04, 40),
      new THREE.MeshStandardMaterial({ map: T.createOrreryDialTexture(), roughness: 0.3, metalness: 0.35 })
    );
    oPlate.rotation.z = -Math.PI / 2;
    orreryGroup.add(oBezel, oPlate);

    // 4 Concentric Brass Orbital Rings with Glowing Planetary Beads (Mercury, Venus, Mars, Jupiter)
    const planetSpecs = [
      { r: 0.15, size: 0.034, color: 0xd8e6f5, emissive: 0x4c6888 }, // Mercury
      { r: 0.25, size: 0.042, color: 0xffd26b, emissive: 0x7a5010 }, // Venus
      { r: 0.35, size: 0.040, color: 0xff6d52, emissive: 0x7a1c0e }, // Mars
      { r: 0.45, size: 0.048, color: 0x7cc8ff, emissive: 0x1b4e8a }  // Jupiter
    ];
    this.ch2PlanetRings = [];
    planetSpecs.forEach((ps, i) => {
      const ringWrap = new THREE.Group();
      ringWrap.position.x = 0.04 + i * 0.008;

      const track = new THREE.Mesh(new THREE.TorusGeometry(ps.r, 0.011, 8, 36), this.mats.brassBright);
      track.rotation.y = Math.PI / 2;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.012, ps.r, 0.016), this.mats.brass);
      arm.position.y = ps.r * 0.5;
      const pMat = new THREE.MeshPhysicalMaterial({
        color: ps.color, emissive: ps.emissive, emissiveIntensity: 0.65,
        roughness: 0.18, metalness: 0.25, clearcoat: 0.9
      });
      // Station 0 is at 12 o'clock (+Y)
      const bead = new THREE.Mesh(new THREE.SphereGeometry(ps.size, 18, 14), pMat);
      bead.position.set(0.025, ps.r, 0);
      const hitRing = new THREE.Mesh(new THREE.TorusGeometry(ps.r, 0.042, 8, 28), new THREE.MeshBasicMaterial({ visible: false }));
      hitRing.rotation.y = Math.PI / 2;
      this.registerClickable(bead, "ch2_planet", { index: i });
      this.registerClickable(hitRing, "ch2_planet", { index: i });

      ringWrap.add(track, arm, bead, hitRing);
      orreryGroup.add(ringWrap);
      this.ch2PlanetRings.push(ringWrap);
    });

    // Hinged Brass Clasp Cover over Orrery (opened with Celestial Key)
    this.dialCoverPivot = new THREE.Group();
    this.dialCoverPivot.position.set(1.18, 1.48, -0.56);
    const coverDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.045, 36), this.mats.brass);
    coverDisc.rotation.z = Math.PI / 2;
    coverDisc.position.set(0.02, 0, 0.56);
    const keyhole = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.16, 0.06), this.mats.ebony);
    keyhole.position.set(0.045, 0, 0.56);
    this.registerClickable(coverDisc, "dial_keyhole");
    this.registerClickable(keyhole, "dial_keyhole");

    this.insertedKey = new THREE.Group();
    this.insertedKey.position.set(0.08, 0, 0.56);
    const ikShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.14, 10), this.mats.brassBright);
    ikShaft.rotation.z = Math.PI / 2;
    const ikBow = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 8, 16), this.mats.brassBright);
    ikBow.rotation.y = Math.PI / 2; ikBow.position.x = 0.08;
    this.insertedKey.add(ikShaft, ikBow);
    this.insertedKey.visible = false;
    this.dialCoverPivot.add(coverDisc, keyhole, this.insertedKey);
    this.cabinet.add(this.dialCoverPivot);

    // 6. TOP COMPARTMENT: Armillary Tray (Celestial Eyepiece + Plumb-Bob Weight)
    this.topLidPivot = new THREE.Group();
    this.topLidPivot.position.set(0, 2.22, -0.68);
    const lidDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.06, 8), this.mats.brass);
    lidDisc.position.set(0, 0.02, 0.68);
    this.topLidPivot.add(lidDisc);
    this.cabinet.add(this.topLidPivot);

    const trayBase = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.03, 8), this.mats.velvet);
    trayBase.position.set(0, 2.19, 0);
    this.cabinet.add(trayBase);

    // Sapphire Celestial Eyepiece (Lens pickup)
    this.topLensGroup = new THREE.Group();
    this.topLensGroup.position.set(-0.28, 2.25, 0.16);
    const lRim = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.026, 12, 28), this.mats.brassBright);
    lRim.rotation.x = Math.PI / 2;
    const lGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.024, 24), this.mats.sapphire);
    const lHit = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.36), new THREE.MeshBasicMaterial({ visible: false }));
    this.registerClickable(lHit, "pickup_lens");
    this.topLensGroup.add(lRim, lGlass, lHit);
    this.cabinet.add(this.topLensGroup);

    // Meridian Plumb-Bob Weight pickup
    this.topWeightsGroup = new THREE.Group();
    this.topWeightsGroup.position.set(0.28, 2.26, 0.16);
    const bob = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 16), this.mats.astrolabeGold);
    bob.rotation.x = Math.PI;
    const bobCap = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 12), this.mats.brassBright);
    bobCap.position.y = 0.09;
    const wHit = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.34), new THREE.MeshBasicMaterial({ visible: false }));
    this.registerClickable(wHit, "pickup_weights");
    this.topWeightsGroup.add(bob, bobCap, wHit);
    this.cabinet.add(this.topWeightsGroup);

    // 7. LEFT FACE MECHANISM: Meridian Plumb-Bob & Tilting Brass Quadrant (x = -1.14, y = 1.48)
    const quadGroup = new THREE.Group();
    quadGroup.position.set(-1.14, 1.48, 0);
    this.cabinet.add(quadGroup);

    // Degree Arc Scale Plaque (0° to 30° with 16° N Huế Citadel marker)
    const arcPlaque = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.56, 1.08),
      new THREE.MeshStandardMaterial({ map: T.createQuadrantArcTexture(), roughness: 0.32, metalness: 0.35 })
    );
    arcPlaque.position.set(0, 0.14, 0);
    quadGroup.add(arcPlaque);

    // Tilting Brass Quadrant Sight Arm (rotates with current latitude degree!)
    this.ch2QuadrantArm = new THREE.Group();
    this.ch2QuadrantArm.position.set(-0.08, 0.24, 0);
    const qBar = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.055, 0.88), this.mats.brassBright);
    const qArc = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.022, 10, 28, Math.PI * 0.65), this.mats.brass);
    qArc.rotation.y = Math.PI / 2;
    qArc.rotation.z = -Math.PI * 0.82;
    const qPivot = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.08, 16), this.mats.astrolabeGold);
    qPivot.rotation.z = Math.PI / 2;
    this.ch2QuadrantArm.add(qBar, qArc, qPivot);
    quadGroup.add(this.ch2QuadrantArm);

    // Swinging Golden Plumb-Bob Pendulum hanging from pivot
    this.ch2PlumbBob = new THREE.Group();
    this.ch2PlumbBob.position.set(-0.11, 0.24, 0);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.44, 8), this.mats.brassBright);
    cord.position.y = -0.22;
    const plumbCone = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.14, 16), this.mats.astrolabeGold);
    plumbCone.rotation.x = Math.PI;
    plumbCone.position.y = -0.46;
    this.ch2PlumbBob.add(cord, plumbCone);
    quadGroup.add(this.ch2PlumbBob);

    // 3 Tactile Brass Vernier Calibration Knobs: -1°, +1°, +5°
    const knobs = [
      { z: -0.34, delta: -1, r: 0.085, mat: this.mats.brass },
      { z:  0.00, delta:  1, r: 0.095, mat: this.mats.brassBright },
      { z:  0.34, delta:  5, r: 0.115, mat: this.mats.astrolabeGold }
    ];
    knobs.forEach((k) => {
      const kn = new THREE.Mesh(new THREE.CylinderGeometry(k.r, k.r * 1.08, 0.09, 20), k.mat);
      kn.rotation.z = Math.PI / 2;
      kn.position.set(-0.07, -0.34, k.z);
      this.registerClickable(kn, "ch2_quadrant", { delta: k.delta });
      quadGroup.add(kn);
    });

    // 8. INTERIOR VAULT: Equatorial Doors + Celestial Orrery Core Finale
    const doorMatL = new THREE.MeshPhysicalMaterial({ map: T.createChapterDoorPanelTexture("ch2", "left"), roughness: 0.2, clearcoat: 0.85 });
    const doorMatR = new THREE.MeshPhysicalMaterial({ map: T.createChapterDoorPanelTexture("ch2", "right"), roughness: 0.2, clearcoat: 0.85 });

    this.leftDoorPivot = new THREE.Group();
    this.leftDoorPivot.position.set(-0.68, 1.56, 1.04);
    const lDoor = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.96, 0.07), doorMatL);
    lDoor.position.set(0.33, 0, 0);
    this.leftDoorPivot.add(lDoor);

    this.rightDoorPivot = new THREE.Group();
    this.rightDoorPivot.position.set(0.68, 1.56, 1.04);
    const rDoor = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.96, 0.07), doorMatR);
    rDoor.position.set(-0.33, 0, 0);
    this.rightDoorPivot.add(rDoor);
    this.cabinet.add(this.leftDoorPivot, this.rightDoorPivot);

    this.interiorLight = new THREE.PointLight(0x88ccff, 0, 4.5, 1.5);
    this.interiorLight.position.set(0, 1.65, 0.25);
    this.cabinet.add(this.interiorLight);

    this.nestedBox = new THREE.Group();
    this.nestedBox.position.set(0, 1.06, 0.05);
    this.cabinet.add(this.nestedBox);

    const corePed = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.56, 0.34, 8), this.mats.ebony);
    corePed.position.y = 0.17;
    this.nestedBox.add(corePed);

    // 4 Constellation Tumblers
    const tumTex = T.createChapterTumblerTexture("ch2");
    const tumMat = new THREE.MeshStandardMaterial({ map: tumTex, roughness: 0.32, metalness: 0.45 });
    this.tumblers = [];
    for (let i = 0; i < 4; i++) {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.14, 24), tumMat);
      cyl.rotation.z = Math.PI / 2;
      cyl.position.set(-0.27 + i * 0.18, 0.20, 0.46);
      this.registerClickable(cyl, "vault_tumbler", { index: i });
      this.nestedBox.add(cyl);
      this.tumblers.push(cyl);
    }

    // Golden Imperial Astrolabe Core (rises & gleams when solved!)
    this.vaultLidPivot = new THREE.Group();
    this.vaultLidPivot.position.set(0, 0.36, -0.35);
    const vLid = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.06, 8), this.mats.brassBright);
    vLid.position.set(0, 0.03, 0.35);
    this.vaultLidPivot.add(vLid);
    this.nestedBox.add(this.vaultLidPivot);

    this.jadeSealGroup = new THREE.Group();
    this.jadeSealGroup.position.set(0, 0.46, 0.02);
    const coreSphere = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 18), this.mats.astrolabeGold);
    const rA = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.018, 10, 32), this.mats.brassBright);
    const rB = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.015, 10, 32), this.mats.sapphire);
    rB.rotation.x = Math.PI / 2;
    const rC = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.014, 10, 32), this.mats.astrolabeGold);
    rC.rotation.y = Math.PI / 3;
    this.orreryRings.push(rA, rB, rC);
    const sealHit = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), new THREE.MeshBasicMaterial({ visible: false }));
    this.registerClickable(sealHit, "inspect_jade_seal");
    this.jadeSealGroup.add(coreSphere, rA, rB, rC, sealHit);
    this.nestedBox.add(this.jadeSealGroup);

    this.jadeGlowLight = new THREE.PointLight(0xffd26b, 0, 3.2, 1.5);
    this.jadeGlowLight.position.set(0, 0.56, 0.06);
    this.nestedBox.add(this.jadeGlowLight);

    // Hidden Star-Chart Constellation Ink Layers
    const frontMat = new THREE.MeshBasicMaterial({
      map: T.createChapterHiddenInkFrontTexture("ch2"), transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    this.frontInkMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.96), frontMat);
    this.frontInkMesh.position.set(0, 1.56, 1.12);
    this.cabinet.add(this.frontInkMesh);
    this.hiddenInkMats.push(frontMat);

    const leftMat = new THREE.MeshBasicMaterial({
      map: T.createChapterHiddenInkLeftTexture("ch2"), transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    this.leftInkMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.48), leftMat);
    this.leftInkMesh.rotation.y = -Math.PI / 2;
    this.leftInkMesh.position.set(-1.24, 2.02, 0);
    this.cabinet.add(this.leftInkMesh);
    this.hiddenInkMats.push(leftMat);
  };

  proto.updateCh2 = function(dt, elapsed, lerp) {
    const a = this.animState;
    if (this.celestialGlobe) this.celestialGlobe.rotation.y += dt * 0.22;
    if (this.armillaryCrown) {
      this.armillaryCrown.rotation.y = elapsed * 0.36;
      this.armillaryCrown.rotation.z = Math.sin(elapsed * 0.6) * 0.05;
    }

    // Meshed gears snappy spring settle
    if (this.ch2Gears) {
      for (let i = 0; i < 3; i++) {
        a.ch2GearRot[i] = this.springAnim("ch2Gear_" + i, a.ch2GearRot[i], a.ch2GearTargetRot[i], 195, 15, dt);
        this.ch2Gears[i].rotation.z = a.ch2GearRot[i];
      }
    }

    // Drawer slide — weighted spring pop
    if (this.drawerGroup) {
      this.drawerGroup.position.z = this.springAnim("ch2Drawer", this.drawerGroup.position.z, 0.92 + a.drawerOpen * 0.54, 85, 11, dt);
    }

    // Orrery cover & planetary rings — tactile ratchet spring
    if (this.dialCoverPivot) {
      this.dialCoverPivot.rotation.y = this.springAnim("ch2Cover", this.dialCoverPivot.rotation.y, a.coverOpen * 2.25, 72, 10, dt);
    }
    if (a.keyInserted > 0 && this.insertedKey) {
      this.insertedKey.visible = true;
      this.insertedKey.rotation.x = this.springAnim("ch2Key", this.insertedKey.rotation.x, Math.PI * 0.5, 150, 14, dt);
    }
    if (this.ch2PlanetRings) {
      for (let i = 0; i < 4; i++) {
        a.ch2PlanetRot[i] = this.springAnim("ch2Planet_" + i, a.ch2PlanetRot[i], a.ch2PlanetTargetRot[i], 165, 13.5, dt);
        this.ch2PlanetRings[i].rotation.x = a.ch2PlanetRot[i];
      }
    }

    // Top dome tray lid
    if (this.topLidPivot) {
      this.topLidPivot.rotation.x = this.springAnim("ch2TopLid", this.topLidPivot.rotation.x, -a.topLidOpen * 1.45, 65, 10, dt);
    }

    // Meridian Brass Quadrant & Swinging Plumb-Bob — spring settle
    a.ch2QuadrantDeg = this.springAnim("ch2Quad", a.ch2QuadrantDeg, a.ch2QuadrantTargetDeg, 120, 11, dt);
    if (this.ch2QuadrantArm) {
      this.ch2QuadrantArm.rotation.x = ((a.ch2QuadrantDeg - 15) / 15) * 0.42;
    }
    if (this.ch2PlumbBob) {
      const targetSwing = Math.sin(elapsed * 3.4) * (Math.abs(a.ch2QuadrantDeg - 16) < 0.2 ? 0.015 : 0.09);
      this.ch2PlumbBob.rotation.x = ((16 - a.ch2QuadrantDeg) / 30) * 0.55 + targetSwing;
    }

    // Equatorial doors + Split Octagonal Dome Petals
    if (this.leftDoorPivot && this.rightDoorPivot) {
      this.leftDoorPivot.rotation.y = lerp(this.leftDoorPivot.rotation.y, -a.doorsOpen * 1.88, 3.8);
      this.rightDoorPivot.rotation.y = lerp(this.rightDoorPivot.rotation.y, a.doorsOpen * 1.88, 3.8);
      if (a.doorsOpen > 0.08 && this.frontInkMesh) this.frontInkMesh.visible = false;
    }
    if (this.interiorLight) {
      this.interiorLight.intensity = lerp(this.interiorLight.intensity, a.doorsOpen * 1.15, 3.5);
    }

    // Constellation tumblers & dome petal split finale
    if (this.tumblers) {
      for (let i = 0; i < this.tumblers.length; i++) {
        a.tumblerRot[i] = lerp(a.tumblerRot[i], a.tumblerTargetRot[i], 9);
        this.tumblers[i].rotation.x = a.tumblerRot[i];
      }
    }
    if (this.vaultLidPivot) {
      this.vaultLidPivot.rotation.x = lerp(this.vaultLidPivot.rotation.x, -a.vaultLidOpen * 1.65, 4.2);
    }
    if (this.ch2DomePetals) {
      const petalOpen = a.vaultLidOpen * 0.85;
      this.ch2DomePetals.forEach((p) => {
        p.children[0].rotation.x = lerp(p.children[0].rotation.x, -0.58 + petalOpen, 4.0);
      });
    }
    if (a.vaultLidOpen > 0.4 && this.jadeSealGroup) {
      this.jadeGlowLight.intensity = lerp(this.jadeGlowLight.intensity, 1.35 + Math.sin(elapsed * 3.0) * 0.2, 4);
      this.jadeSealGroup.position.y = lerp(this.jadeSealGroup.position.y, 0.56 + Math.sin(elapsed * 2.2) * 0.04, 4);
      this.jadeSealGroup.rotation.y += dt * 0.65;
    }
    if (this.orreryRings) {
      this.orreryRings.forEach((r, idx) => {
        r.rotation.z += dt * (0.7 + idx * 0.3);
        r.rotation.x += dt * (0.4 - idx * 0.12);
      });
    }
  };

  // Round 2: sculpted swept eave ridge
  function makeSweptEaveRidge(len, r0, curl) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(len * 0.38, -0.012, 0),
      new THREE.Vector3(len * 0.72, 0.035 * curl, 0),
      new THREE.Vector3(len * 0.92, 0.13 * curl, 0),
      new THREE.Vector3(len * 0.99, 0.25 * curl, 0),
      new THREE.Vector3(len * 0.93, 0.33 * curl, 0)
    ]);
    const tubular = 28, radial = 10;
    const frames = curve.computeFrenetFrames(tubular, false);
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= tubular; i++) {
      const t = i / tubular;
      const P = curve.getPointAt(t);
      const N = frames.normals[i], B = frames.binormals[i];
      const taper = r0 * (1 - 0.62 * Math.pow(t, 1.6)) * (t > 0.97 ? 0.8 : 1);
      for (let j = 0; j <= radial; j++) {
        const v = (j / radial) * Math.PI * 2;
        const sn = -Math.sin(v), c = Math.cos(v);
        pos.push(P.x + taper * (sn * N.x + c * B.x), P.y + taper * (sn * N.y + c * B.y), P.z + taper * (sn * N.z + c * B.z));
        uv.push(t, j / radial);
      }
    }
    for (let i = 1; i <= tubular; i++) for (let j = 1; j <= radial; j++) {
      const a = (radial + 1) * (i - 1) + (j - 1), b = (radial + 1) * i + (j - 1), c = (radial + 1) * i + j, d = (radial + 1) * (i - 1) + j;
      idx.push(a, b, d, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setIndex(idx); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return { geo: g, tip: curve.getPointAt(1), tipUnder: curve.getPointAt(0.9) };
  }

  function makeWindBell(brass, brassBright, scale = 1) {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const link = new THREE.Mesh(new THREE.TorusGeometry(0.009 * scale, 0.003 * scale, 6, 10), brass);
      link.position.y = -i * 0.016 * scale;
      link.rotation.y = i % 2 ? Math.PI / 2 : 0;
      g.add(link);
    }
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.012 * scale, 10, 8), brassBright);
    cap.position.y = -0.048 * scale;
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.022 * scale, 0.040 * scale, 0.062 * scale, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0xc99a45, roughness: 0.28, metalness: 0.9, side: THREE.DoubleSide, envMapIntensity: 1.6 }));
    bell.position.y = -0.082 * scale;
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.040 * scale, 0.004 * scale, 6, 18), brassBright);
    lip.rotation.x = Math.PI / 2; lip.position.y = -0.113 * scale;
    const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.009 * scale, 8, 6), brassBright);
    clapper.position.y = -0.124 * scale;
    g.add(cap, bell, lip, clapper);
    return g;
  }

  // =========================================================================
  // CHAPTER III — THE ALCHEMIST'S JADE VAULT (THĂNG LONG, 1742)
  // =========================================================================
  proto.buildCh3DeskProps = function(group) {
    // === CHAPTER III: REAL POLY HAVEN CC0 APOTHECARY GLASS BOTTLES, BOWL, CERAMIC VASE & PARCHMENT LABELS ===
    const AAA = window.AAA_ASSETS;
    if (!AAA) return;

    const chemSet = AAA.placeModel("chemistry_set", {
      targetHeight: 0.88, x: -2.35, y: 0, z: 0.38, rotY: 0.38,
      glassOverride: true,
      glassPalette: [0x2e6e48, 0xb86b24, 0x2a4f8a, 0x7a2228], glassOpacity: 0.86, antiqueGlass: true,
      transmission: 0.88,
      thickness: 0.38,
      attenuationDistance: 0.28,
      envMapIntensity: 1.65
    });
    if (chemSet) {
      this.addContactShadow(group, -2.35, 0.38, 0.68, 0.56, 0.78, 0.004);
      group.add(chemSet);
    }

    const bottles = AAA.placeModel("wine_bottles_01", {
      targetHeight: 0.78, x: -2.18, y: 0, z: -0.52, rotY: 0.65,
      glassOverride: true,
      glassPalette: [0x2e6e48, 0xb86b24, 0x7a2228], glassOpacity: 0.88, antiqueGlass: true,
      transmission: 0.86,
      thickness: 0.42,
      attenuationDistance: 0.30,
      envMapIntensity: 1.65
    });
    if (bottles) {
      this.addContactShadow(group, -2.18, -0.52, 0.56, 0.48, 0.78, 0.004);
      group.add(bottles);
    }

    const labelTex = AAA.getArt("apothecary_labels");
    if (labelTex) {
      const sheetMat = new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.86, metalness: 0.02 });
      const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.006, 0.68), sheetMat);
      sheet.position.set(-1.98, 0.006, 1.28);
      sheet.rotation.y = 0.22;
      sheet.receiveShadow = true;
      this.addContactShadow(group, -1.98, 1.28, 0.42, 0.42, 0.55, 0.002);
      group.add(sheet);
    }

    const alchGlow = new THREE.PointLight(0xffd9a0, 1.5, 4.2, 1.6);
    alchGlow.position.set(-2.15, 1.05, 0.45);
    group.add(alchGlow);

    const bowl = AAA.placeModel("wooden_bowl_01", {
      targetMaxDim: 0.64, x: 1.88, y: 0, z: 0.78, rotY: -0.45, envMapIntensity: 1.15
    });
    if (bowl) {
      this.addContactShadow(group, 1.88, 0.78, 0.38, 0.38, 0.78, 0.004);
      group.add(bowl);
    }
    const pestleProf = [
      [0.0, 0.0], [0.048, 0.015], [0.055, 0.075], [0.036, 0.18], [0.028, 0.34], [0.036, 0.43], [0.0, 0.45]
    ].map(([r, y]) => new THREE.Vector2(r, y));
    const pestle = new THREE.Mesh(new THREE.LatheGeometry(pestleProf, 24), this.mats.jade);
    pestle.position.set(1.84, 0.06, 0.78);
    pestle.rotation.z = -0.62;
    pestle.rotation.x = 0.22;
    pestle.castShadow = true;
    group.add(pestle);

    const vase = AAA.placeModel("antique_ceramic_vase_01", {
      targetHeight: 0.76, x: 2.32, y: 0, z: -0.02, rotY: -0.52, envMapIntensity: 1.25
    });
    if (vase) {
      this.addContactShadow(group, 2.32, -0.02, 0.36, 0.36, 0.76, 0.004);
      group.add(vase);
    }

    const candles = AAA.placeModel("brass_candleholders", {
      targetHeight: 0.86, x: 2.32, y: 0, z: -0.45, rotY: -0.35, envMapIntensity: 1.65
    });
    if (candles) {
      this.addContactShadow(group, 2.32, -0.45, 0.40, 0.34, 0.74, 0.004);
      group.add(candles);
    }
    const cLight = new THREE.PointLight(0xffb85c, 0.82, 5.2, 1.7);
    cLight.position.set(2.32, 0.94, -0.45);
    group.add(cLight);

  };

  proto.buildCh3Pagoda = function() {
    this.cabinet = new THREE.Group();
    this.scene.add(this.cabinet);

    // Mount sculpted Blender Vietnamese imperial pagoda ribbed roof tiles, dougong brackets & gilded lotus plinth
    const ch3Roof = window.AAA_ASSETS ? window.AAA_ASSETS.getBakedGLB("cabinet_ch3_pagoda_eaves") : null;
    if (ch3Roof) {
      const m3 = { Ch3_RoofTile: this.mats.celadon, Ch3_Ebony: this.mats.ebony, Ch3_Brass: this.mats.brassBright, Ch3_Cinnabar: this.mats.cinnabar };
      ch3Roof.traverse((n) => {
        if (!n.isMesh) return;
        n.castShadow = true;
        n.receiveShadow = true;
        const mn = n.material && n.material.name ? n.material.name : "";
        if (m3[mn]) n.material = m3[mn];
      });
      this.cabinet.add(ch3Roof);
    }

    // 1. Carved Ebony & Celadon Lotus Pedestal Base + Soft Contact AO
    this.addContactShadow(this.cabinet, 0, 0, 1.86, 1.86, 0.78, 0.019);
    const ped1 = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.62, 0.16, 8), this.mats.ebony);
    ped1.position.y = 0.08; ped1.castShadow = true; ped1.receiveShadow = true;
    const ped2 = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.44, 0.14, 8), this.mats.celadon);
    ped2.position.y = 0.23;
    this.cabinet.add(ped1, ped2);

    // 8 Carved Lotus Petals around the pedestal
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.10), this.mats.cinnabar);
      petal.position.set(Math.sin(a) * 1.38, 0.20, Math.cos(a) * 1.38);
      petal.rotation.y = a;
      petal.rotation.x = 0.45;
      this.cabinet.add(petal);
    }

    // 2. Lower Pavilion Tier (Celadon-Jade walls + 4 Vermilion Corner Columns!)
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(1.94, 1.42, 0.10), this.mats.celadon);
    backWall.position.set(0, 1.02, -0.72);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.42, 1.48), this.mats.celadon);
    leftWall.position.set(-0.96, 1.02, 0);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.42, 1.48), this.mats.celadon);
    rightWall.position.set(0.96, 1.02, 0);
    const floor1 = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.10, 1.50), this.mats.ebony);
    floor1.position.set(0, 0.34, 0);
    const innerVelvet = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.04, 1.30), this.mats.velvet);
    innerVelvet.position.set(0, 0.41, 0);
    this.cabinet.add(backWall, leftWall, rightWall, floor1, innerVelvet);

    // 4 Tall Vermilion Lacquered Corner Columns with Gilded Capitals
    const vermMat = this.mats.cinnabar;
    [[-1.02, 0.78], [1.02, 0.78], [-1.02, -0.78], [1.02, -0.78]].forEach(([x, z]) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.092, 1.48, 16), vermMat);
      col.position.set(x, 1.04, z); col.castShadow = true;
      const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.095, 0.10, 16), this.mats.brassBright);
      capTop.position.set(x, 1.76, z);
      const capBot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.10, 16), this.mats.brass);
      capBot.position.set(x, 0.34, z);
      this.cabinet.add(col, capTop, capBot);
    });

    // 3. Swept Upturned Pagoda Eaves (Tier 1 at y = 1.84)
    const eave1 = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.12, 2.18), this.mats.ebony);
    eave1.position.set(0, 1.84, 0); eave1.castShadow = true;
    const eave1Trim = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.045, 2.24), this.mats.brassBright);
    eave1Trim.position.set(0, 1.91, 0);
    this.cabinet.add(eave1, eave1Trim);

    // 4 Sculpted Swept Upturned Lacquer/Dark-Timber Eave Ridges (Tier 1) + hanging brass wind-bells
    const eaveLacquerMat = this.mats.oxblood;
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => {
      const ridge = makeSweptEaveRidge(0.62, 0.062, 1.0);
      const horn = new THREE.Mesh(ridge.geo, eaveLacquerMat);
      horn.position.set(sx * 1.22, 1.90, sz * 0.98);
      const ry = Math.atan2(-sz, sx);
      horn.rotation.y = ry;
      horn.castShadow = true;
      const tipW = ridge.tip.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), ry).add(horn.position);
      const scroll = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.013, 8, 16, Math.PI * 1.5), this.mats.brassBright);
      scroll.position.copy(tipW); scroll.rotation.y = ry + Math.PI / 2;
      const under = ridge.tipUnder.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), ry).add(horn.position);
      const bell = makeWindBell(this.mats.brass, this.mats.brassBright, 1.0);
      bell.position.set(under.x, under.y - 0.05, under.z);
      this.cabinet.add(horn, scroll, bell);
    });

    // 4. Upper Pavilion Tier (y = 2.28): Backlit warm rice-paper lantern behind dark carved walnut latticework
    const paperTex = T.createRicePaperTexture();
    const paperMat = new THREE.MeshStandardMaterial({ color: 0xf4dca8, map: paperTex, emissive: 0xd98a38, emissiveMap: paperTex, emissiveIntensity: 0.62, roughness: 0.88, metalness: 0.0 });
    const paperCore = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.70, 1.04), paperMat);
    paperCore.position.set(0, 2.30, 0);
    this.cabinet.add(paperCore);
    const lanternInnerLight = new THREE.PointLight(0xffc878, 0.55, 2.2, 1.8);
    lanternInnerLight.position.set(0, 2.30, 0);
    this.cabinet.add(lanternInnerLight);
    this.addBloomHalo(this.cabinet, 0, 2.30, 0.62, 1.35, 0xffcf86, 0.22);

    const walnutLatticeMat = this.mats.walnut;
    const latticeFrameMat = this.mats.ebony;
    const addLatticeFace = (w, h, px, py, pz, ry) => {
      const fg = new THREE.Group();
      fg.position.set(px, py, pz); fg.rotation.y = ry;
      const bar = 0.022, depth = 0.03;
      const frameT = 0.05;
      [[0, h / 2 - frameT / 2, w, frameT], [0, -h / 2 + frameT / 2, w, frameT]].forEach(([x, y, bw, bh]) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, depth + 0.012), latticeFrameMat); m.position.set(x, y, 0); fg.add(m);
      });
      [[-w / 2 + frameT / 2, 0], [w / 2 - frameT / 2, 0]].forEach(([x, y]) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(frameT, h, depth + 0.012), latticeFrameMat); m.position.set(x, y, 0); fg.add(m);
      });
      const innerW = w - frameT * 2, innerH = h - frameT * 2;
      const nv = Math.max(2, Math.round(innerW / 0.17)), nh = Math.max(2, Math.round(innerH / 0.17));
      for (let i = 1; i < nv; i++) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(bar, innerH, depth), walnutLatticeMat);
        m.position.set(-innerW / 2 + (innerW * i) / nv, 0, 0); m.castShadow = true; fg.add(m);
      }
      for (let i = 1; i < nh; i++) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(innerW, bar, depth), walnutLatticeMat);
        m.position.set(0, -innerH / 2 + (innerH * i) / nh, 0); m.castShadow = true; fg.add(m);
      }
      const ring = new THREE.Mesh(new THREE.TorusGeometry(Math.min(innerW, innerH) * 0.30, 0.016, 8, 32), walnutLatticeMat);
      ring.position.z = 0.006; fg.add(ring);
      const ringLip = new THREE.Mesh(new THREE.TorusGeometry(Math.min(innerW, innerH) * 0.30, 0.005, 6, 32), this.mats.brass);
      ringLip.position.z = 0.018; fg.add(ringLip);
      this.cabinet.add(fg);
    };
    addLatticeFace(1.42, 0.76, 0, 2.30, 0.545, 0);
    addLatticeFace(1.42, 0.76, 0, 2.30, -0.545, Math.PI);
    addLatticeFace(1.12, 0.76, 0.695, 2.30, 0, Math.PI / 2);
    addLatticeFace(1.12, 0.76, -0.695, 2.30, 0, -Math.PI / 2);
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.035, 1.16), latticeFrameMat); railTop.position.set(0, 2.665, 0);
    const railBot = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.035, 1.16), latticeFrameMat); railBot.position.set(0, 1.935, 0);
    this.cabinet.add(railTop, railBot);

    [[-0.72, 0.56], [0.72, 0.56], [-0.72, -0.56], [0.72, -0.56]].forEach(([x, z]) => {
      const uCol = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 0.78, 12), vermMat);
      uCol.position.set(x, 2.30, z);
      this.cabinet.add(uCol);
    });

    // 5. Swept Upturned Pagoda Roof (Tier 2 — Hinged Top Apothecary Chamber!) + Gilded Lotus Spire
    this.topLidPivot = new THREE.Group();
    this.topLidPivot.position.set(0, 2.70, -0.65);

    const roof2Base = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.11, 1.68), this.mats.ebony);
    roof2Base.position.set(0, 0.05, 0.65);
    const roof2Slope = new THREE.Mesh(new THREE.ConeGeometry(1.24, 0.58, 4), this.mats.celadon);
    roof2Slope.rotation.y = Math.PI / 4;
    roof2Slope.position.set(0, 0.36, 0.65);
    const spireBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.16, 12), this.mats.brassBright);
    spireBase.position.set(0, 0.68, 0.65);
    const spireNeedle = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.42, 8), this.mats.brassBright);
    spireNeedle.position.set(0, 0.94, 0.65);
    const spireJade = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), this.mats.dragonJade);
    spireJade.position.set(0, 0.80, 0.65);
    this.addBloomHalo(this.topLidPivot, 0, 0.80, 0.65, 0.62, 0x52ffad, 0.42);
    this.topLidPivot.add(roof2Base, roof2Slope, spireBase, spireNeedle, spireJade);

    // 4 Upper Sculpted Swept Upturned Roof Eave Ridges + small brass wind-bells
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => {
      const ridge = makeSweptEaveRidge(0.46, 0.048, 1.0);
      const h2 = new THREE.Mesh(ridge.geo, eaveLacquerMat);
      h2.position.set(sx * 0.90, 0.07, 0.65 + sz * 0.72);
      const ry = Math.atan2(-sz, sx);
      h2.rotation.y = ry;
      h2.castShadow = true;
      const tipW = ridge.tip.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), ry).add(h2.position);
      const scroll = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.010, 8, 16, Math.PI * 1.5), this.mats.brassBright);
      scroll.position.copy(tipW); scroll.rotation.y = ry + Math.PI / 2;
      const under = ridge.tipUnder.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), ry).add(h2.position);
      const bell = makeWindBell(this.mats.brass, this.mats.brassBright, 0.78);
      bell.position.set(under.x, under.y - 0.04, under.z);
      this.topLidPivot.add(h2, scroll, bell);
    });
    this.cabinet.add(this.topLidPivot);

    // Top Roof Apothecary Chamber Contents (UV Jade Lens + 3 Glowing Elixir Vials)
    const roofTray = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.04, 0.96), this.mats.velvet);
    roofTray.position.set(0, 2.68, 0);
    this.cabinet.add(roofTray);

    this.topLensGroup = new THREE.Group();
    this.topLensGroup.position.set(-0.32, 2.75, 0.08);
    const uvRim = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.024, 12, 28), this.mats.brassBright);
    uvRim.rotation.x = Math.PI / 2;
    const uvGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.022, 24), this.mats.dragonJade);
    const uvHit = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.20, 0.36), new THREE.MeshBasicMaterial({ visible: false }));
    this.registerClickable(uvHit, "pickup_lens");
    this.topLensGroup.add(uvRim, uvGlass, uvHit);
    this.cabinet.add(this.topLensGroup);

    this.topWeightsGroup = new THREE.Group();
    this.topWeightsGroup.position.set(0.28, 2.75, 0.08);
    [0xe64533, 0x9fd4ff, 0x3ce096].forEach((col, idx) => {
      const vial = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.052, 0.16, 16),
        new THREE.MeshPhysicalMaterial({ color: col, emissive: col, emissiveIntensity: 0.45, roughness: 0.15, clearcoat: 0.9 })
      );
      vial.position.set((idx - 1) * 0.13, 0.05, 0);
      this.topWeightsGroup.add(vial);
    });
    const elixHit = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.26, 0.28), new THREE.MeshBasicMaterial({ visible: false }));
    this.registerClickable(elixHit, "pickup_weights");
    this.topWeightsGroup.add(elixHit);
    this.cabinet.add(this.topWeightsGroup);

    // 6. FRONT MECHANISM: 3×3 Sliding Jade Tile Seal (y = 0.94, z = 0.80)
    const tileFrameGroup = new THREE.Group();
    tileFrameGroup.position.set(0, 0.94, 0.78);
    this.cabinet.add(tileFrameGroup);

    const frameOuter = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.98, 0.08), this.mats.ebony);
    const frameRim = new THREE.Mesh(new THREE.BoxGeometry(1.04, 1.04, 0.05), this.mats.brassBright);
    frameRim.position.z = -0.02;
    tileFrameGroup.add(frameOuter, frameRim);

    this.ch3Tiles = {};
    const cellStep = 0.295;
    for (let num = 1; num <= 8; num++) {
      const tMat = new THREE.MeshStandardMaterial({
        map: T.createJadeTileTexture(num), roughness: 0.24, metalness: 0.18
      });
      const tile = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.27, 0.055), tMat);
      tile.position.z = 0.055;
      this.registerClickable(tile, "ch3_tile", { tileNum: num });
      tileFrameGroup.add(tile);
      this.ch3Tiles[num] = tile;
    }
    this._ch3CellXY = (idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      return { x: (col - 1) * cellStep, y: (1 - row) * cellStep };
    };
    const initBoard = [1, 3, 5, 4, 2, 0, 7, 8, 6];
    initBoard.forEach((num, idx) => {
      if (num > 0 && this.ch3Tiles[num]) {
        const xy = this._ch3CellXY(idx);
        this.ch3Tiles[num].position.x = xy.x;
        this.ch3Tiles[num].position.y = xy.y;
      }
    });

    // Hidden Lotus Drawer below 3x3 Jade Tiles
    this.drawerGroup = new THREE.Group();
    this.drawerGroup.position.set(0, 0.36, 0.68);
    const dBox = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.14, 0.52), this.mats.ebony);
    const dFront = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.17, 0.05), this.mats.cinnabar);
    dFront.position.z = 0.26;
    const dVel = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.02, 0.44), this.mats.velvet);
    dVel.position.y = -0.04;
    this.drawerGroup.add(dBox, dFront, dVel);

    // Flint Striker & Formula Scroll inside drawer
    this.drawerKeyGroup = new THREE.Group();
    this.drawerKeyGroup.position.set(-0.20, 0.02, 0.08);
    const flint = new THREE.Mesh(new THREE.DodecahedronGeometry(0.065, 0), this.mats.brassBright);
    const striker = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.015, 8, 16, Math.PI), this.mats.ebony);
    striker.position.x = 0.09;
    const fHit = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.22), new THREE.MeshBasicMaterial({ visible: false }));
    this.registerClickable(fHit, "pickup_key");
    this.drawerKeyGroup.add(flint, striker, fHit);
    this.drawerGroup.add(this.drawerKeyGroup);

    this.drawerJournalGroup = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.032, 0.22), this.mats.parchment);
    this.drawerJournalGroup.position.set(0.20, 0.01, 0.08);
    this.registerClickable(this.drawerJournalGroup, "pickup_journal");
    this.drawerGroup.add(this.drawerJournalGroup);
    this.cabinet.add(this.drawerGroup);

    // 7. RIGHT FACE MECHANISM: Hanging Brass Incense Censer + 3 Smoke Vent Rings + Eave Formula
    const censerArea = new THREE.Group();
    censerArea.position.set(1.06, 1.48, 0);
    this.cabinet.add(censerArea);

    // Curved Brass Dragon Bracket extending from Tier 1 Eave
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.08), this.mats.brassBright);
    bracket.position.set(0.20, 0.36, 0);
    censerArea.add(bracket);

    // Hanging Perforated Brass Incense Censer Bowl
    const censer = new THREE.Group();
    censer.position.set(0.36, 0.06, 0);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.30, 6), this.mats.brass);
      chain.position.set(Math.cos(a) * 0.09, 0.15, Math.sin(a) * 0.09);
      censer.add(chain);
    }
    const cBowl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14, 0, Math.PI * 2, Math.PI * 0.38, Math.PI * 0.62), this.mats.brassBright);
    const cLid = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.14, 16), this.mats.brass);
    cLid.position.y = 0.06;
    const emberMat = new THREE.MeshBasicMaterial({ color: 0xff5a28, transparent: true, opacity: 0.1 });
    this.ch3EmberMesh = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), emberMat);
    this.ch3EmberMesh.position.y = 0.02;
    this.ch3EmberLight = new THREE.PointLight(0xff6b35, 0, 2.4, 1.8);
    this.ch3EmberLight.position.y = 0.05;
    const cHit = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), new THREE.MeshBasicMaterial({ visible: false }));
    this.registerClickable(cHit, "ch3_ignite_censer");
    censer.add(cBowl, cLid, this.ch3EmberMesh, this.ch3EmberLight, cHit);
    censerArea.add(censer);

    // Rising Luminous Smoke Particles above censer
    const sCount = 48;
    const sPos = new Float32Array(sCount * 3);
    for (let i = 0; i < sCount; i++) {
      sPos[i * 3]     = (Math.random() - 0.5) * 0.16;
      sPos[i * 3 + 1] = Math.random() * 1.15;
      sPos[i * 3 + 2] = (Math.random() - 0.5) * 0.16;
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3));
    this.ch3SmokeMat = new THREE.PointsMaterial({
      color: 0x7effc8, size: 0.085, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    this.ch3SmokeParticles = new THREE.Points(sGeo, this.ch3SmokeMat);
    this.ch3SmokeParticles.position.set(0.36, 0.16, 0);
    censerArea.add(this.ch3SmokeParticles);

    // 3 Brass Smoke Vent Rings on right wall beneath censer
    this.ch3VentRings = [];
    for (let i = 0; i < 3; i++) {
      const vWrap = new THREE.Group();
      vWrap.position.set(0.02, -0.32, (i - 1) * 0.34);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.026, 10, 24), this.mats.brassBright);
      ring.rotation.y = Math.PI / 2;
      const notch = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.065, 0.032), this.mats.dragonJade);
      notch.position.set(0.02, 0.11, 0);
      const hit = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshBasicMaterial({ visible: false }));
      this.registerClickable(hit, "ch3_vent", { index: i });
      vWrap.add(ring, notch, hit);
      censerArea.add(vWrap);
      this.ch3VentRings.push(vWrap);

      // Fixed top pointer above each vent ring
      const ptr = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.055, 4), this.mats.cinnabar);
      ptr.rotation.z = Math.PI;
      ptr.position.set(0.03, -0.15, (i - 1) * 0.34);
      censerArea.add(ptr);
    }

    // Glowing Cinnabar Smoke Formula revealed on the upper right pagoda wall/eave
    this.ch3SmokeFormulaMat = new THREE.MeshBasicMaterial({
      map: T.createAlchemyFormulaTexture(), transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    const formulaPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.56), this.ch3SmokeFormulaMat);
    formulaPlane.rotation.y = Math.PI / 2;
    formulaPlane.position.set(0.08, 0.72, 0);
    censerArea.add(formulaPlane);

    // 8. LEFT FACE MECHANISM: Five-Element Alchemy Crucible Mixing (x = -1.16, y = 1.18)
    const crucGroup = new THREE.Group();
    crucGroup.position.set(-1.18, 1.18, 0);
    this.cabinet.add(crucGroup);

    // Veranda shelf supporting crucible
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.07, 1.18), this.mats.ebony);
    shelf.position.set(-0.08, -0.24, 0);
    crucGroup.add(shelf);

    // Tripod Bronze Crucible Bowl
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.015, 0.24, 8), this.mats.brass);
      leg.position.set(-0.08 + Math.cos(a) * 0.16, -0.10, Math.sin(a) * 0.16);
      crucGroup.add(leg);
    }
    const cVessel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.16, 0.26, 24),
      this.mats.brassBright
    );
    cVessel.position.set(-0.08, 0.06, 0);
    const cRim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.024, 10, 28), this.mats.brass);
    cRim.rotation.x = Math.PI / 2;
    cRim.position.set(-0.08, 0.19, 0);

    // Bubbling Color-Shifting Liquid inside Crucible
    this.ch3CrucibleMat = new THREE.MeshPhysicalMaterial({
      color: 0x1d2624, emissive: 0x0a1412, emissiveIntensity: 0.5,
      roughness: 0.12, metalness: 0.15, clearcoat: 1.0
    });
    this.ch3CrucibleLiquid = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.04, 24), this.ch3CrucibleMat);
    this.ch3CrucibleLiquid.position.set(-0.08, 0.17, 0);

    // Bubbling spheres
    this.ch3Bubbles = [];
    for (let i = 0; i < 6; i++) {
      const bub = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), this.ch3CrucibleMat);
      bub.position.set(-0.08 + (Math.random() - 0.5) * 0.24, 0.19, (Math.random() - 0.5) * 0.24);
      bub.visible = false;
      crucGroup.add(bub);
      this.ch3Bubbles.push(bub);
    }

    const crucHit = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.34, 16), new THREE.MeshBasicMaterial({ visible: false }));
    crucHit.position.set(-0.08, 0.08, 0);
    this.registerClickable(crucHit, "ch3_pour_crucible");
    crucGroup.add(cVessel, cRim, this.ch3CrucibleLiquid, crucHit);

    // 3 Quick-Pour Reagent Flasks sitting beside crucible on veranda (also clickable once collected!)
    const flaskSpecs = [
      { id: "e1", z: -0.44, color: 0xe64533 },
      { id: "e2", z:  0.42, color: 0x9fd4ff },
      { id: "e3", z:  0.54, color: 0x3ce096 }
    ];
    this.ch3VerandaFlasks = [];
    flaskSpecs.forEach((fs) => {
      const f = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.048, 0.16, 14),
        new THREE.MeshPhysicalMaterial({ color: fs.color, emissive: fs.color, emissiveIntensity: 0.45, roughness: 0.15, clearcoat: 0.9 })
      );
      f.position.set(-0.08, -0.12, fs.z);
      this.registerClickable(f, "ch3_pour_crucible", { elixirId: fs.id });
      f.visible = false;
      crucGroup.add(f);
      this.ch3VerandaFlasks.push(f);
    });

    // 9. INTERIOR VAULT: Vermilion Pagoda Doors + Cinnabar Tri-Lock Wheel + Dragon Jade Reliquary
    const doorMatL = new THREE.MeshPhysicalMaterial({ map: T.createChapterDoorPanelTexture("ch3", "left"), roughness: 0.2, clearcoat: 0.85 });
    const doorMatR = new THREE.MeshPhysicalMaterial({ map: T.createChapterDoorPanelTexture("ch3", "right"), roughness: 0.2, clearcoat: 0.85 });

    this.leftDoorPivot = new THREE.Group();
    this.leftDoorPivot.position.set(-0.88, 1.38, 0.76);
    const lDoor = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.82, 0.06), doorMatL);
    lDoor.position.set(0.43, 0, 0);
    this.leftDoorPivot.add(lDoor);

    this.rightDoorPivot = new THREE.Group();
    this.rightDoorPivot.position.set(0.88, 1.38, 0.76);
    const rDoor = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.82, 0.06), doorMatR);
    rDoor.position.set(-0.43, 0, 0);
    this.rightDoorPivot.add(rDoor);
    this.cabinet.add(this.leftDoorPivot, this.rightDoorPivot);

    this.interiorLight = new THREE.PointLight(0x66ffbb, 0, 4.5, 1.5);
    this.interiorLight.position.set(0, 1.55, 0.25);
    this.cabinet.add(this.interiorLight);

    this.nestedBox = new THREE.Group();
    this.nestedBox.position.set(0, 1.04, 0.02);
    this.cabinet.add(this.nestedBox);

    const shrineBase = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.36, 0.68), this.mats.cinnabar);
    shrineBase.position.y = 0.18;
    this.nestedBox.add(shrineBase);

    // 3 Cinnabar Tri-Lock Wheels
    const tumTex = T.createChapterTumblerTexture("ch3");
    const tumMat = new THREE.MeshStandardMaterial({ map: tumTex, roughness: 0.3, metalness: 0.4 });
    this.tumblers = [];
    for (let i = 0; i < 3; i++) {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.15, 24), tumMat);
      cyl.rotation.z = Math.PI / 2;
      cyl.position.set(-0.24 + i * 0.24, 0.20, 0.36);
      this.registerClickable(cyl, "vault_tumbler", { index: i });
      this.nestedBox.add(cyl);
      this.tumblers.push(cyl);
    }

    this.vaultLidPivot = new THREE.Group();
    this.vaultLidPivot.position.set(0, 0.38, -0.34);
    const vLid = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.08, 0.70), this.mats.ebony);
    vLid.position.set(0, 0.04, 0.34);
    this.vaultLidPivot.add(vLid);
    this.nestedBox.add(this.vaultLidPivot);

    // Immortal Dragon Jade Reliquary Relic
    this.jadeSealGroup = new THREE.Group();
    this.jadeSealGroup.position.set(0, 0.48, 0.02);
    const dragonBody = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 1), this.mats.dragonJade);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.018, 10, 32), this.mats.brassBright);
    this.orreryRings.push(halo);
    const relicHit = new THREE.Mesh(new THREE.SphereGeometry(0.30, 12, 10), new THREE.MeshBasicMaterial({ visible: false }));
    this.registerClickable(relicHit, "inspect_jade_seal");
    this.jadeSealGroup.add(dragonBody, halo, relicHit);
    this.nestedBox.add(this.jadeSealGroup);

    this.jadeGlowLight = new THREE.PointLight(0x4effa6, 0, 3.2, 1.5);
    this.jadeGlowLight.position.set(0, 0.56, 0.06);
    this.nestedBox.add(this.jadeGlowLight);

    // UV Jade Lens Hidden Ink Layers
    const frontMat = new THREE.MeshBasicMaterial({
      map: T.createChapterHiddenInkFrontTexture("ch3"), transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    this.frontInkMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.96), frontMat);
    this.frontInkMesh.position.set(0, 1.48, 0.86);
    this.cabinet.add(this.frontInkMesh);
    this.hiddenInkMats.push(frontMat);

    const leftMat = new THREE.MeshBasicMaterial({
      map: T.createChapterHiddenInkLeftTexture("ch3"), transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    this.leftInkMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.50), leftMat);
    this.leftInkMesh.rotation.y = -Math.PI / 2;
    this.leftInkMesh.position.set(-1.12, 1.66, 0);
    this.cabinet.add(this.leftInkMesh);
    this.hiddenInkMats.push(leftMat);
  };

  proto.updateCh3 = function(dt, elapsed, lerp) {
    const a = this.animState;

    // 3x3 Sliding Jade Tiles snappy spring snap
    if (this.ch3Tiles && a.ch3TileTargetPos) {
      for (let num = 1; num <= 8; num++) {
        const tile = this.ch3Tiles[num];
        const tgt = a.ch3TileTargetPos[num];
        if (tile && tgt) {
          tile.position.x = this.springAnim("ch3TileX_" + num, tile.position.x, tgt.x, 220, 16, dt);
          tile.position.y = this.springAnim("ch3TileY_" + num, tile.position.y, tgt.y, 220, 16, dt);
        }
      }
    }

    // Drawer slide — weighted spring pop
    if (this.drawerGroup) {
      this.drawerGroup.position.z = this.springAnim("ch3Drawer", this.drawerGroup.position.z, 0.68 + a.drawerOpen * 0.52, 85, 11, dt);
    }

    // Incense Censer Embers, Smoke Particles & Vent Rings
    if (this.ch3EmberLight && this.ch3EmberMesh) {
      const lit = a.ch3CenserLit;
      this.ch3EmberLight.intensity = lerp(this.ch3EmberLight.intensity, lit * (1.1 + Math.sin(elapsed * 8) * 0.2), 6);
      this.ch3EmberMesh.material.opacity = lerp(this.ch3EmberMesh.material.opacity, lit ? 0.95 : 0.1, 6);
    }
    if (this.ch3SmokeParticles && this.ch3SmokeMat) {
      const targetOp = a.ch3SmokeReveal ? 0.85 : (a.ch3CenserLit ? 0.45 : 0);
      this.ch3SmokeMat.opacity = lerp(this.ch3SmokeMat.opacity, targetOp, 4);
      if (targetOp > 0.01) {
        const pos = this.ch3SmokeParticles.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          let y = pos.getY(i) + dt * (a.ch3SmokeReveal ? 0.65 : 0.35);
          if (y > 1.2) y = 0;
          pos.setY(i, y);
          pos.setX(i, Math.sin(elapsed * 2.0 + i) * 0.09);
        }
        pos.needsUpdate = true;
      }
    }
    if (this.ch3SmokeFormulaMat) {
      this.ch3SmokeFormulaMat.opacity = lerp(this.ch3SmokeFormulaMat.opacity, a.ch3SmokeReveal ? 0.92 : 0, 3.5);
    }
    if (this.ch3VentRings) {
      for (let i = 0; i < 3; i++) {
        a.ch3VentRot[i] = lerp(a.ch3VentRot[i], a.ch3VentTargetRot[i], 9);
        this.ch3VentRings[i].rotation.x = a.ch3VentRot[i];
      }
    }

    // Top Roof Apothecary Chamber lid
    if (this.topLidPivot) {
      this.topLidPivot.rotation.x = lerp(this.topLidPivot.rotation.x, -a.topLidOpen * 1.25, 4.2);
    }

    // Bubbling Alchemy Crucible animation
    if (this.ch3Bubbles && a.ch3CrucibleLevel > 0) {
      this.ch3Bubbles.forEach((b, idx) => {
        b.visible = true;
        b.position.y = 0.19 + ((elapsed * 0.45 + idx * 0.17) % 0.18);
        const s = 0.6 + Math.sin(elapsed * 5 + idx) * 0.35;
        b.scale.setScalar(s);
      });
    }

    // Vermilion Pagoda Doors + Cinnabar Tri-Lock Reliquary
    if (this.leftDoorPivot && this.rightDoorPivot) {
      this.leftDoorPivot.rotation.y = lerp(this.leftDoorPivot.rotation.y, -a.doorsOpen * 1.88, 3.8);
      this.rightDoorPivot.rotation.y = lerp(this.rightDoorPivot.rotation.y, a.doorsOpen * 1.88, 3.8);
      if (a.doorsOpen > 0.08 && this.frontInkMesh) this.frontInkMesh.visible = false;
    }
    if (this.interiorLight) {
      this.interiorLight.intensity = lerp(this.interiorLight.intensity, a.doorsOpen * 1.15, 3.5);
    }
    if (this.tumblers) {
      for (let i = 0; i < this.tumblers.length; i++) {
        a.tumblerRot[i] = lerp(a.tumblerRot[i], a.tumblerTargetRot[i], 9);
        this.tumblers[i].rotation.x = a.tumblerRot[i];
      }
    }
    if (this.vaultLidPivot) {
      this.vaultLidPivot.rotation.x = lerp(this.vaultLidPivot.rotation.x, -a.vaultLidOpen * 1.65, 4.2);
    }
    if (a.vaultLidOpen > 0.4 && this.jadeSealGroup) {
      this.jadeGlowLight.intensity = lerp(this.jadeGlowLight.intensity, 1.35 + Math.sin(elapsed * 3.0) * 0.2, 4);
      this.jadeSealGroup.position.y = lerp(this.jadeSealGroup.position.y, 0.54 + Math.sin(elapsed * 2.2) * 0.04, 4);
      this.jadeSealGroup.rotation.y += dt * 0.65;
    }
    if (this.orreryRings) {
      this.orreryRings.forEach((r) => { r.rotation.z += dt * 0.85; r.rotation.x += dt * 0.35; });
    }
  };
})();
