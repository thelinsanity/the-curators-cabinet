// Procedural PBR Texture Suite for The Curator's Cabinet
(function() {
  function makeCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    return c;
  }

  function texFromCanvas(c, isColor = true, repeatX = 1, repeatY = 1) {
    const t = new THREE.CanvasTexture(c);
    if (isColor) t.encoding = THREE.sRGBEncoding;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    t.anisotropy = 8;
    return t;
  }

  // Seeded pseudo-random for deterministic rich textures
  function mulberry32(a) {
    return function() {
      let t = a += 0x6D2B79F5;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // 1. Deep Vietnamese Lacquer (Son Mai) - Oxblood or Ebony with crackle & gold leaf flecks
  function createLacquerSet(variant = "oxblood") {
    const W = 512, H = 512;
    const rand = mulberry32(variant === "oxblood" ? 101 : 202);
    const colC = makeCanvas(W, H), ctx = colC.getContext("2d");
    const bumpC = makeCanvas(W, H), bctx = bumpC.getContext("2d");
    const roughC = makeCanvas(W, H), rctx = roughC.getContext("2d");

    // Base rich gradient
    const grd = ctx.createRadialGradient(W*0.48, H*0.42, 40, W*0.5, H*0.5, W*0.72);
    if (variant === "oxblood") {
      grd.addColorStop(0, "#4e1116");
      grd.addColorStop(0.6, "#32090d");
      grd.addColorStop(1, "#1a0406");
    } else if (variant === "crimson") {
      grd.addColorStop(0, "#7c1818");
      grd.addColorStop(0.65, "#4c0d0e");
      grd.addColorStop(1, "#260506");
    } else if (variant === "indigo") {
      grd.addColorStop(0, "#192d59");
      grd.addColorStop(0.6, "#0e1a38");
      grd.addColorStop(1, "#070d1e");
    } else if (variant === "celadon") {
      grd.addColorStop(0, "#1e5645");
      grd.addColorStop(0.6, "#12382d");
      grd.addColorStop(1, "#091e18");
    } else if (variant === "cinnabar") {
      grd.addColorStop(0, "#9c281c");
      grd.addColorStop(0.65, "#681610");
      grd.addColorStop(1, "#350906");
    } else {
      grd.addColorStop(0, "#211b19");
      grd.addColorStop(0.65, "#151110");
      grd.addColorStop(1, "#0b0909");
    }
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, W, H);

    bctx.fillStyle = "#808080";
    bctx.fillRect(0, 0, W, H);
    rctx.fillStyle = variant === "crimson" ? "#363636" : "#444444";
    rctx.fillRect(0, 0, W, H);

    // Subtle underlying lacquer woodgrain streaks
    for (let i = 0; i < 180; i++) {
      const y = rand() * H;
      const alpha = 0.02 + rand() * 0.04;
      ctx.fillStyle = rand() > 0.5 ? "rgba(255,180,140," + alpha + ")" : "rgba(0,0,0," + (alpha*1.6) + ")";
      ctx.fillRect(0, y, W, 1 + rand() * 3);
      rctx.fillStyle = "rgba(110,110,110," + (alpha*1.8) + ")";
      rctx.fillRect(0, y, W, 1 + rand() * 2);
    }

    // Fine antique lacquer crackle (ran son)
    ctx.strokeStyle = "rgba(8,3,3,0.42)";
    bctx.strokeStyle = "rgba(35,35,35,0.65)";
    rctx.strokeStyle = "rgba(180,180,180,0.45)";
    for (let i = 0; i < 42; i++) {
      let x = rand() * W, y = rand() * H;
      ctx.lineWidth = 0.7 + rand() * 0.6;
      bctx.lineWidth = 1.0;
      ctx.beginPath(); bctx.beginPath(); rctx.beginPath();
      ctx.moveTo(x, y); bctx.moveTo(x, y); rctx.moveTo(x, y);
      const segs = 4 + Math.floor(rand() * 6);
      for (let s = 0; s < segs; s++) {
        x += (rand() - 0.5) * 75;
        y += (rand() - 0.5) * 75;
        ctx.lineTo(x, y); bctx.lineTo(x, y); rctx.lineTo(x, y);
      }
      ctx.stroke(); bctx.stroke(); rctx.stroke();
    }

    // Subtle gold-leaf dust flecks (vang quy)
    const fleckCount = variant === "crimson" ? 110 : 55;
    for (let i = 0; i < fleckCount; i++) {
      const x = rand() * W, y = rand() * H, r = 0.6 + rand() * 1.6;
      ctx.fillStyle = "rgba(218,175,85," + (0.12 + rand() * 0.25) + ")";
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      rctx.fillStyle = "rgba(25,25,25,0.5)";
      rctx.beginPath(); rctx.arc(x, y, r, 0, Math.PI * 2); rctx.fill();
    }

    // Rubbed-edge patina variation: matte worn border vs high-gloss lacquered center
    const edgeGrad = rctx.createRadialGradient(W * 0.5, H * 0.5, W * 0.24, W * 0.5, H * 0.5, W * 0.68);
    edgeGrad.addColorStop(0, "rgba(0,0,0,0)");
    edgeGrad.addColorStop(0.72, "rgba(95,95,95,0.22)");
    edgeGrad.addColorStop(1, "rgba(185,185,185,0.52)");
    rctx.fillStyle = edgeGrad;
    rctx.fillRect(0, 0, W, H);

    // Subtle antique warm-umber patina darkening at outer edges
    const patGrad = ctx.createRadialGradient(W * 0.5, H * 0.5, W * 0.28, W * 0.5, H * 0.5, W * 0.72);
    patGrad.addColorStop(0, "rgba(0,0,0,0)");
    patGrad.addColorStop(0.8, "rgba(18,8,4,0.16)");
    patGrad.addColorStop(1, "rgba(8,3,2,0.38)");
    ctx.fillStyle = patGrad;
    ctx.fillRect(0, 0, W, H);

    return {
      map: texFromCanvas(colC, true),
      bumpMap: texFromCanvas(bumpC, false),
      roughnessMap: texFromCanvas(roughC, false)
    };
  }

  // 2. Brushed Tarnished Antique Brass
  function createBrassSet() {
    const W = 512, H = 512;
    const rand = mulberry32(303);
    const colC = makeCanvas(W, H), ctx = colC.getContext("2d");
    const bumpC = makeCanvas(W, H), bctx = bumpC.getContext("2d");
    const roughC = makeCanvas(W, H), rctx = roughC.getContext("2d");

    ctx.fillStyle = "#b58d46";
    ctx.fillRect(0, 0, W, H);
    bctx.fillStyle = "#808080";
    bctx.fillRect(0, 0, W, H);
    rctx.fillStyle = "#5a5a5a";
    rctx.fillRect(0, 0, W, H);

    // Directional fine brushing
    for (let i = 0; i < 650; i++) {
      const y = rand() * H;
      const bright = rand() > 0.45;
      ctx.fillStyle = bright ? "rgba(245,215,135,0.08)" : "rgba(65,42,14,0.10)";
      ctx.fillRect(0, y, W, 1 + rand() * 1.4);
      bctx.fillStyle = bright ? "rgba(170,170,170,0.14)" : "rgba(90,90,90,0.14)";
      bctx.fillRect(0, y, W, 1);
      rctx.fillStyle = bright ? "rgba(55,55,55,0.16)" : "rgba(135,135,135,0.16)";
      rctx.fillRect(0, y, W, 1.2);
    }

    // Tarnish mottling & tiny verdigris age patina
    for (let i = 0; i < 65; i++) {
      const x = rand() * W, y = rand() * H, r = 12 + rand() * 38;
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      const isVerdigris = rand() > 0.86;
      g.addColorStop(0, isVerdigris ? "rgba(55,95,78,0.14)" : "rgba(45,30,12,0.18)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);

      const rg = rctx.createRadialGradient(x, y, 2, x, y, r);
      rg.addColorStop(0, "rgba(170,170,170,0.28)");
      rg.addColorStop(1, "rgba(90,90,90,0)");
      rctx.fillStyle = rg;
      rctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    return {
      map: texFromCanvas(colC, true),
      bumpMap: texFromCanvas(bumpC, false),
      roughnessMap: texFromCanvas(roughC, false)
    };
  }

  // 3. Dark Carved Rosewood (Framing & Desk with organic grain + oiled satin roughness)
  function buildRosewoodCanvas(seed, repeatX, repeatY, isDesk = false) {
    const W = 512, H = 512;
    const rand = mulberry32(seed);
    const colC = makeCanvas(W, H), ctx = colC.getContext("2d");
    const bumpC = makeCanvas(W, H), bctx = bumpC.getContext("2d");
    const roughC = makeCanvas(W, H), rctx = roughC.getContext("2d");

    ctx.fillStyle = isDesk ? "#24130d" : "#26140e";
    ctx.fillRect(0, 0, W, H);
    bctx.fillStyle = "#808080";
    bctx.fillRect(0, 0, W, H);
    rctx.fillStyle = isDesk ? "#666666" : "#808080";
    rctx.fillRect(0, 0, W, H);

    // Subtle wood plank seams for desk realism
    if (isDesk) {
      for (let p = 0; p < 4; p++) {
        const py = p * (H / 4);
        const shade = (p % 2 === 0) ? "rgba(64,32,18,0.14)" : "rgba(14,6,3,0.16)";
        ctx.fillStyle = shade;
        ctx.fillRect(0, py, W, H / 4);
        ctx.fillStyle = "rgba(6,2,1,0.55)";
        ctx.fillRect(0, py, W, 2);
        bctx.fillStyle = "#363636";
        bctx.fillRect(0, py, W, 2);
        rctx.fillStyle = "#b8b8b8";
        rctx.fillRect(0, py, W, 3);
      }
    }

    // Organic wavy rosewood grain fibers (no rigid stretched stripes)
    for (let i = 0; i < 260; i++) {
      const y0 = rand() * H;
      const amp = 2 + rand() * 7;
      const freq = (1 + Math.floor(rand() * 3)) * Math.PI * 2 / W;
      const phase = rand() * Math.PI * 2;
      const dark = rand() > 0.42;
      const lw = 0.8 + rand() * 2.8;

      ctx.strokeStyle = dark ? "rgba(10,4,2,0.34)" : "rgba(108,52,28,0.20)";
      ctx.lineWidth = lw;
      bctx.strokeStyle = dark ? "rgba(58,58,58,0.32)" : "rgba(155,155,155,0.22)";
      bctx.lineWidth = lw * 0.7;
      rctx.strokeStyle = dark ? "rgba(140,140,140,0.25)" : "rgba(75,75,75,0.22)";
      rctx.lineWidth = lw;

      ctx.beginPath(); bctx.beginPath(); rctx.beginPath();
      for (let x = 0; x <= W; x += 16) {
        const yy = y0 + Math.sin(x * freq + phase) * amp;
        if (x === 0) { ctx.moveTo(x, yy); bctx.moveTo(x, yy); rctx.moveTo(x, yy); }
        else { ctx.lineTo(x, yy); bctx.lineTo(x, yy); rctx.lineTo(x, yy); }
      }
      ctx.stroke(); bctx.stroke(); rctx.stroke();
    }

    // Fine oiled wood pores
    for (let i = 0; i < 700; i++) {
      const x = rand() * W, y = rand() * H, len = 4 + rand() * 14;
      ctx.fillStyle = "rgba(8,3,1,0.28)";
      ctx.fillRect(x, y, len, 1);
      rctx.fillStyle = "rgba(175,175,175,0.24)";
      rctx.fillRect(x, y, len, 1);
    }

    return {
      map: texFromCanvas(colC, true, repeatX, repeatY),
      bumpMap: texFromCanvas(bumpC, false, repeatX, repeatY),
      roughnessMap: texFromCanvas(roughC, false, repeatX, repeatY)
    };
  }

  function createRosewoodSet() {
    return buildRosewoodCanvas(404, 2, 2, false);
  }

  function createDeskRosewoodSet() {
    return buildRosewoodCanvas(409, 4, 2.5, true);
  }


  // 3b. Deep Crimson Brocade Velvet (avoids washed-out pink under bright light)
  function createVelvetTexture() {
    const W = 256, H = 256;
    const rand = mulberry32(454);
    const c = makeCanvas(W, H), ctx = c.getContext("2d");
    const grd = ctx.createRadialGradient(W/2, H/2, 20, W/2, H/2, W*0.75);
    grd.addColorStop(0, "#2c060a");
    grd.addColorStop(1, "#140204");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, W, H);
    // Fine woven pile grain
    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = rand() > 0.5 ? "rgba(85,12,18,0.18)" : "rgba(5,0,1,0.28)";
      ctx.fillRect(rand()*W, rand()*H, 2, 2);
    }
    // Subtle dark gold damask diamond motif
    ctx.strokeStyle = "rgba(120,76,30,0.14)";
    ctx.lineWidth = 1.5;
    for (let x = 0; x < W; x += 64) {
      for (let y = 0; y < H; y += 64) {
        ctx.beginPath();
        ctx.moveTo(x + 32, y + 6); ctx.lineTo(x + 58, y + 32);
        ctx.lineTo(x + 32, y + 58); ctx.lineTo(x + 6, y + 32);
        ctx.closePath(); ctx.stroke();
      }
    }
    return texFromCanvas(c, true, 3, 3);
  }

  // 4. Mother-of-Pearl Lotus Inlay (4 vertical strips forming one continuous blooming lotus)
  function createLotusStripTextures() {
    // Draw a master 1024x512 mother-of-pearl artwork, then slice into 4 vertical strips (256x512)
    const W = 1024, H = 512;
    const master = makeCanvas(W, H);
    const ctx = master.getContext("2d");

    // Deep ebony lacquer background
    ctx.fillStyle = "#110d0d";
    ctx.fillRect(0, 0, W, H);

    // Subtle lacquer texture
    const rand = mulberry32(505);
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = "rgba(255,210,160,0.025)";
      ctx.fillRect(0, rand()*H, W, 1.5);
    }

    // Golden brass registration horizon line across all 4 strips (visual alignment cue!)
    ctx.strokeStyle = "rgba(215,172,82,0.55)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.76);
    ctx.lineTo(W, H * 0.76);
    ctx.stroke();

    // Water ripples in iridescent pearl
    const pearlGrad = ctx.createLinearGradient(0, 0, W, H);
    pearlGrad.addColorStop(0.0, "#d8f4f0");
    pearlGrad.addColorStop(0.25, "#f8e2ef");
    pearlGrad.addColorStop(0.5, "#cdeae6");
    pearlGrad.addColorStop(0.75, "#f5ecd6");
    pearlGrad.addColorStop(1.0, "#d4eef5");

    ctx.strokeStyle = pearlGrad;
    ctx.lineWidth = 5;
    for (let r = 0; r < 3; r++) {
      ctx.beginPath();
      const ry = H * (0.81 + r * 0.055);
      for (let x = 20; x < W - 20; x += 8) {
        const y = ry + Math.sin(x * 0.025 + r * 1.4) * 5;
        if (x === 20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Sweeping graceful Lotus Stem spanning all 4 strips (from bottom-left x=90 to blossom x=790)
    ctx.strokeStyle = pearlGrad;
    ctx.lineWidth = 14;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(85, H * 0.75);
    ctx.bezierCurveTo(260, H * 0.68, 420, H * 0.56, 610, H * 0.44);
    ctx.bezierCurveTo(690, H * 0.39, 755, H * 0.38, 825, H * 0.37);
    ctx.stroke();

    // Secondary curving stem to lotus pad on strip 1-2
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(205, H * 0.71);
    ctx.quadraticCurveTo(310, H * 0.42, 410, H * 0.34);
    ctx.stroke();

    // Large carved Mother-of-Pearl Lotus Pad (centered around x=385, spanning strips 1 & 2)
    function drawPearlShape(drawFn, fillStyle) {
      ctx.save();
      ctx.fillStyle = fillStyle || pearlGrad;
      ctx.shadowColor = "rgba(180,245,235,0.45)";
      ctx.shadowBlur = 10;
      drawFn();
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.65)";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }

    drawPearlShape(() => {
      ctx.beginPath();
      ctx.ellipse(395, H * 0.31, 138, 52, -0.14, 0, Math.PI * 2);
    });
    // Leaf veins
    ctx.strokeStyle = "#181414";
    ctx.lineWidth = 3;
    for (let a = -2.4; a <= 2.4; a += 0.6) {
      ctx.beginPath();
      ctx.moveTo(395, H * 0.31);
      ctx.lineTo(395 + Math.cos(a) * 110, H * 0.31 + Math.sin(a) * 40);
      ctx.stroke();
    }

    // Small lotus bud on strip 2-3 (around x=595, y=H*0.26)
    drawPearlShape(() => {
      ctx.beginPath();
      ctx.moveTo(585, H * 0.45);
      ctx.quadraticCurveTo(545, H * 0.30, 595, H * 0.16);
      ctx.quadraticCurveTo(645, H * 0.30, 605, H * 0.45);
      ctx.closePath();
    });

    // Radiant Blooming Mother-of-Pearl Lotus Flower (spanning strips 2 & 3, centered x=815, y=H*0.33)
    const cx = 815, cy = H * 0.34;
    const petals = [
      { ang: -1.15, len: 122, wid: 34 },
      { ang: -0.65, len: 140, wid: 38 },
      { ang: -0.22, len: 152, wid: 40 },
      { ang:  0.22, len: 152, wid: 40 },
      { ang:  0.65, len: 140, wid: 38 },
      { ang:  1.15, len: 122, wid: 34 },
      { ang:  0.00, len: 160, wid: 42 }
    ];
    petals.forEach((p, idx) => {
      ctx.save();
      ctx.translate(cx, cy + 28);
      ctx.rotate(p.ang);
      const pg = ctx.createLinearGradient(0, 0, 0, -p.len);
      pg.addColorStop(0, idx % 2 ? "#c7ebe8" : "#f4d7e8");
      pg.addColorStop(0.55, "#f9f7f2");
      pg.addColorStop(1, "#f2c6dc");
      drawPearlShape(() => {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-p.wid, -p.len * 0.55, 0, -p.len);
        ctx.quadraticCurveTo(p.wid, -p.len * 0.55, 0, 0);
        ctx.closePath();
      }, pg);
      ctx.restore();
    });

    // Golden stamen heart
    ctx.fillStyle = "#e6b852";
    ctx.beginPath();
    ctx.arc(cx, cy + 16, 18, 0, Math.PI * 2);
    ctx.fill();

    // Small pearl lotus leaf on strip 0
    drawPearlShape(() => {
      ctx.beginPath();
      ctx.ellipse(130, H * 0.56, 72, 30, 0.25, 0, Math.PI * 2);
    });

    // Slice into 4 separate 256x512 textures with brass border accents
    const strips = [];
    for (let i = 0; i < 4; i++) {
      const sc = makeCanvas(256, 512);
      const sctx = sc.getContext("2d");
      sctx.drawImage(master, i * 256, 0, 256, 512, 0, 0, 256, 512);
      // Subtle brass trim border on each strip
      sctx.strokeStyle = "rgba(195,152,72,0.75)";
      sctx.lineWidth = 6;
      sctx.strokeRect(3, 3, 250, 506);
      // Alignment pip at bottom center
      sctx.fillStyle = "#d8ae58";
      sctx.beginPath();
      sctx.arc(128, 492, 6, 0, Math.PI * 2);
      sctx.fill();
      strips.push(texFromCanvas(sc, true));
    }
    return strips;
  }

  // 5. Five-Element Concentric Brass Ring Textures (Mộc, Hỏa, Thổ, Kim, Thủy)
  const ELEMENTS = [
    { key: "moc",  vn: "MỘC",  han: "木", color: "#3aa66d", glow: "#6ef0a8" },
    { key: "hoa",  vn: "HỎA",  han: "火", color: "#d64538", glow: "#ff8870" },
    { key: "tho",  vn: "THỔ",  han: "土", color: "#d9a23b", glow: "#ffe082" },
    { key: "kim",  vn: "KIM",  han: "金", color: "#cfd8dc", glow: "#ffffff" },
    { key: "thuy", vn: "THỦY", han: "水", color: "#3878c4", glow: "#7cc4ff" }
  ];

  function createElementRingTexture(ringIndex) {
    const S = 512;
    const c = makeCanvas(S, S);
    const ctx = c.getContext("2d");
    const cx = S / 2, cy = S / 2;

    // Brushed brass radial plate
    const grd = ctx.createRadialGradient(cx, cy, 40, cx, cy, S * 0.5);
    grd.addColorStop(0, "#8f6b2f");
    grd.addColorStop(0.55, "#c59b4f");
    grd.addColorStop(0.85, "#9c7532");
    grd.addColorStop(1, "#5c4119");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, S, S);

    // Concentric engraved grooves
    ctx.strokeStyle = "rgba(40,26,8,0.65)";
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy, S * 0.47, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, S * 0.34, 0, Math.PI * 2); ctx.stroke();

    // 5 sectors starting from 12 o'clock (-PI/2) clockwise
    for (let i = 0; i < 5; i++) {
      const ang = -Math.PI / 2 + i * (Math.PI * 2 / 5);
      // Sector divider line
      const divAng = ang - Math.PI / 5;
      ctx.strokeStyle = "rgba(45,28,10,0.75)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(divAng) * S * 0.33, cy + Math.sin(divAng) * S * 0.33);
      ctx.lineTo(cx + Math.cos(divAng) * S * 0.49, cy + Math.sin(divAng) * S * 0.49);
      ctx.stroke();

      // Element medallion on the ring band
      const rMid = S * 0.415;
      const ex = cx + Math.cos(ang) * rMid;
      const ey = cy + Math.sin(ang) * rMid;
      const el = ELEMENTS[i];

      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(ang + Math.PI / 2);

      // Enamel inlay disc
      ctx.fillStyle = "#1c1410";
      ctx.beginPath(); ctx.arc(0, 0, 31, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = el.color;
      ctx.lineWidth = 4;
      ctx.stroke();

      // Han glyph
      ctx.fillStyle = el.glow;
      ctx.font = "bold 28px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(el.han, 0, -5);

      // Vietnamese label
      ctx.fillStyle = "#f2dfb5";
      ctx.font = "bold 11px Georgia, serif";
      ctx.fillText(el.vn, 0, 17);

      ctx.restore();
    }

    return texFromCanvas(c, true);
  }

  // 6. Hidden UV Ink Decals (revealed only when Smoked-Glass Lens is active!)
  function createHiddenInkFrontTexture() {
    const W = 512, H = 512;
    const c = makeCanvas(W, H);
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, W, H);

    // Ornate talismanic border
    ctx.strokeStyle = "rgba(95, 255, 195, 0.85)";
    ctx.lineWidth = 3;
    ctx.strokeRect(26, 26, W - 52, H - 52);
    ctx.strokeStyle = "rgba(230, 210, 110, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(36, 36, W - 72, H - 72);

    ctx.shadowColor = "#38ffb8";
    ctx.shadowBlur = 16;

    // Header calligraphy
    ctx.fillStyle = "#3affad";
    ctx.font = "bold 26px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("MẬT THƯ NGỌC ẤN", W / 2, 82);

    ctx.fillStyle = "#f5e396";
    ctx.font = "italic 18px Georgia, serif";
    ctx.fillText("Thứ tự mở Hộp Ấn (I → IV):", W / 2, 118);

    // 4 Heirloom Symbols clearly drawn & labeled
    const syms = [
      { roman: "I",   name: "SEN (Lotus)",   icon: "❀" },
      { roman: "II",  name: "HẠC (Crane)",   icon: "✦" },
      { roman: "III", name: "LONG (Dragon)", icon: "◈" },
      { roman: "IV",  name: "NGUYỆT (Moon)", icon: "☾" }
    ];

    syms.forEach((s, idx) => {
      const y = 168 + idx * 66;
      ctx.fillStyle = "rgba(12, 95, 65, 0.32)";
      ctx.fillRect(68, y - 24, W - 136, 48);
      ctx.strokeStyle = "rgba(110, 255, 200, 0.6)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(68, y - 24, W - 136, 48);

      ctx.fillStyle = "#ffe896";
      ctx.font = "bold 22px Georgia, serif";
      ctx.textAlign = "left";
      ctx.fillText(s.roman + ".", 86, y + 7);

      ctx.fillStyle = "#8affd8";
      ctx.font = "bold 28px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText(s.icon, 165, y + 9);

      ctx.fillStyle = "#5cffbe";
      ctx.font = "bold 21px Georgia, serif";
      ctx.textAlign = "left";
      ctx.fillText(s.name, 205, y + 7);
    });

    // Bottom poetic hint + Scale clue cross-reference
    ctx.fillStyle = "#9effdc";
    ctx.font = "italic 16px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("“Cân đủ Thất Lượng (VII) — Cửa tủ khắc khai”", W / 2, 448);

    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    return t;
  }

  function createHiddenInkLeftTexture() {
    const W = 512, H = 256;
    const c = makeCanvas(W, H);
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, W, H);
    ctx.shadowColor = "#38ffb8";
    ctx.shadowBlur = 18;

    ctx.strokeStyle = "rgba(105, 255, 205, 0.8)";
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, W - 36, H - 36);

    ctx.fillStyle = "#a6ffde";
    ctx.font = "bold 30px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("THẤT LƯỢNG — VII (7)", W / 2, 95);

    ctx.fillStyle = "#ffe896";
    ctx.font = "italic 24px Georgia, serif";
    ctx.fillText("Nhị + Ngũ = Thất   ( 2 + 5 = 7 )", W / 2, 155);

    ctx.fillStyle = "#8affd8";
    ctx.font = "18px Georgia, serif";
    ctx.fillText("Đặt đúng quả cân đồng để mở khóa bánh răng", W / 2, 205);

    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    return t;
  }

  // 7. Nested Vault Tumbler Cylinder Texture (4 faces around cylinder, rotated so they read UPRIGHT horizontally!)
  function createTumblerTexture() {
    const W = 512, H = 128;
    const c = makeCanvas(W, H);
    const ctx = c.getContext("2d");

    ctx.fillStyle = "#480a0d";
    ctx.fillRect(0, 0, W, H);

    const faces = [
      { icon: "❀", label: "SEN" },
      { icon: "✦", label: "HẠC" },
      { icon: "◈", label: "LONG" },
      { icon: "☾", label: "NGUYỆT" }
    ];

    for (let i = 0; i < 4; i++) {
      const cx = i * 128 + 64;
      const cy = 64;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 2); // Compensate for cyl.rotation.z = Math.PI / 2 so text is 100% upright!

      // Gold lacquer frame
      ctx.strokeStyle = "#d8ab4e";
      ctx.lineWidth = 4;
      ctx.strokeRect(-54, -56, 108, 112);

      // Symbol
      ctx.fillStyle = "#ffe8a3";
      ctx.font = "bold 42px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(faces[i].icon, 0, -14);

      ctx.fillStyle = "#f6d27a";
      ctx.font = "bold 16px Georgia, serif";
      ctx.fillText(faces[i].label, 0, 32);
      ctx.restore();
    }
    return texFromCanvas(c, true);
  }

  // 8. Ornate Gilded Front Door Panel Relief
  function createDoorPanelTexture(side = "left") {
    const W = 256, H = 512;
    const c = makeCanvas(W, H);
    const ctx = c.getContext("2d");
    const grd = ctx.createLinearGradient(0, 0, W, H);
    grd.addColorStop(0, "#4a0f14");
    grd.addColorStop(0.5, "#33080c");
    grd.addColorStop(1, "#1e0406");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, W, H);

    // Double gold-leaf border with corner key frets (hoi van)
    ctx.strokeStyle = "#c89b48";
    ctx.lineWidth = 5;
    ctx.strokeRect(18, 22, W - 36, H - 44);
    ctx.strokeStyle = "rgba(218,175,85,0.45)";
    ctx.lineWidth = 2;
    ctx.strokeRect(30, 34, W - 60, H - 68);

    // Corner ornaments
    [[26,30],[W-26,30],[26,H-30],[W-26,H-30]].forEach(([x,y]) => {
      ctx.fillStyle = "#d9ae55";
      ctx.fillRect(x - 6, y - 6, 12, 12);
    });

    // Subtle gilded cloud / bamboo motif
    ctx.strokeStyle = "rgba(216,174,88,0.28)";
    ctx.lineWidth = 2.5;
    const cx = side === "left" ? W * 0.85 : W * 0.15;
    ctx.beginPath();
    ctx.arc(cx, H * 0.5, 84, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, H * 0.5, 62, 0, Math.PI * 2);
    ctx.stroke();

    return texFromCanvas(c, true);
  }


  function createChapterStripTextures(chapterId) {
    if (chapterId === "ch1") return createLotusStripTextures();
    const W = 1024, H = 512;
    const master = makeCanvas(W, H);
    const ctx = master.getContext("2d");

    if (chapterId === "ch2") {
      // Midnight-indigo & Gilt-Bronze Celestial Meridian + Crescent Moon inlay
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#0b1530");
      bg.addColorStop(0.5, "#15264f");
      bg.addColorStop(1, "#081024");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Horizontal gilt meridian band
      ctx.strokeStyle = "#f0c86e";
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(0, H * 0.5); ctx.lineTo(W, H * 0.5); ctx.stroke();
      ctx.strokeStyle = "rgba(140, 200, 255, 0.55)";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, H * 0.5 - 16); ctx.lineTo(W, H * 0.5 - 16); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, H * 0.5 + 16); ctx.lineTo(W, H * 0.5 + 16); ctx.stroke();

      // Astrolabe central celestial rings
      const cx = W * 0.5, cy = H * 0.5;
      ctx.strokeStyle = "#f6d482";
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(cx, cy, 138, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy, 96, 0, Math.PI * 2); ctx.stroke();
      // Crescent moon & stars
      ctx.fillStyle = "#ffe6a0";
      ctx.beginPath(); ctx.arc(cx, cy, 48, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#122146";
      ctx.beginPath(); ctx.arc(cx + 18, cy - 8, 40, 0, Math.PI * 2); ctx.fill();
      // Constellation stars across strips
      [[128, 256], [384, 210], [640, 290], [896, 256]].forEach(([x, y]) => {
        ctx.fillStyle = "#9ad0ff";
        ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.fill();
      });
    } else {
      // Ch3: Celadon-ebony & Cinnabar-Gold Alchemical Seal Matrix
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#0a2019");
      bg.addColorStop(0.5, "#153d30");
      bg.addColorStop(1, "#081812");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Cinnabar horizontal seal band
      ctx.fillStyle = "#9c241b";
      ctx.fillRect(0, H * 0.5 - 32, W, 64);
      ctx.strokeStyle = "#f2cc78";
      ctx.lineWidth = 6;
      ctx.strokeRect(4, H * 0.5 - 32, W - 8, 64);

      // Carved octagonal jade-and-gold elixir seal in center
      const cx = W * 0.5, cy = H * 0.5;
      ctx.fillStyle = "#185a44";
      ctx.strokeStyle = "#ffd980";
      ctx.lineWidth = 8;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const px = cx + Math.cos(a) * 125;
        const py = cy + Math.sin(a) * 125;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = "#ffe59e";
      ctx.font = "bold 92px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("丹", cx, cy + 4);
    }

    const strips = [];
    for (let i = 0; i < 4; i++) {
      const sc = makeCanvas(256, 512);
      const sctx = sc.getContext("2d");
      sctx.drawImage(master, i * 256, 0, 256, 512, 0, 0, 256, 512);
      sctx.strokeStyle = chapterId === "ch2" ? "rgba(235,196,105,0.8)" : "rgba(218,175,88,0.8)";
      sctx.lineWidth = 6;
      sctx.strokeRect(3, 3, 250, 506);
      sctx.fillStyle = chapterId === "ch2" ? "#9ad0ff" : "#5ef0b0";
      sctx.beginPath(); sctx.arc(128, 492, 6, 0, Math.PI * 2); sctx.fill();
      strips.push(texFromCanvas(sc, true));
    }
    return strips;
  }

  function createChapterRingTexture(chapterId, ringIndex) {
    if (chapterId === "ch1") return createElementRingTexture(ringIndex);
    const ch = window.CabinetChapters.get(chapterId);
    const S = 512;
    const c = makeCanvas(S, S);
    const ctx = c.getContext("2d");
    const cx = S / 2, cy = S / 2;

    const grd = ctx.createRadialGradient(cx, cy, 40, cx, cy, S * 0.5);
    if (chapterId === "ch2") {
      grd.addColorStop(0, "#1c3264");
      grd.addColorStop(0.55, "#c9a452");
      grd.addColorStop(0.85, "#8f6d2c");
      grd.addColorStop(1, "#162448");
    } else {
      grd.addColorStop(0, "#12382b");
      grd.addColorStop(0.55, "#b68e42");
      grd.addColorStop(0.85, "#7d5d24");
      grd.addColorStop(1, "#0b241b");
    }
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, S, S);

    ctx.strokeStyle = "rgba(20,14,6,0.7)";
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy, S * 0.47, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, S * 0.34, 0, Math.PI * 2); ctx.stroke();

    for (let i = 0; i < 5; i++) {
      const ang = -Math.PI / 2 + i * (Math.PI * 2 / 5);
      const divAng = ang - Math.PI / 5;
      ctx.strokeStyle = "rgba(35,22,8,0.75)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(divAng) * S * 0.33, cy + Math.sin(divAng) * S * 0.33);
      ctx.lineTo(cx + Math.cos(divAng) * S * 0.49, cy + Math.sin(divAng) * S * 0.49);
      ctx.stroke();

      const rMid = S * 0.415;
      const ex = cx + Math.cos(ang) * rMid;
      const ey = cy + Math.sin(ang) * rMid;
      const el = ch.rings[i];

      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(ang + Math.PI / 2);
      ctx.fillStyle = chapterId === "ch2" ? "#0e1a36" : "#0e261d";
      ctx.beginPath(); ctx.arc(0, 0, 31, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = el.color;
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.fillStyle = "#fff5d8";
      ctx.font = "bold 26px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(el.han, 0, -5);

      ctx.fillStyle = el.color;
      ctx.font = "bold 10px Georgia, serif";
      ctx.fillText(el.name.toUpperCase(), 0, 17);
      ctx.restore();
    }
    return texFromCanvas(c, true);
  }

  function createChapterHiddenInkFrontTexture(chapterId) {
    if (chapterId === "ch1") return createHiddenInkFrontTexture();
    const ch = window.CabinetChapters.get(chapterId);
    const W = 512, H = 512;
    const c = makeCanvas(W, H);
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, W, H);
    const glow = chapterId === "ch2" ? "#7cc8ff" : "#48ffb2";
    const fill = chapterId === "ch2" ? "#a8dcff" : "#5cffbe";

    ctx.strokeStyle = glow;
    ctx.lineWidth = 3;
    ctx.strokeRect(26, 26, W - 52, H - 52);
    ctx.shadowColor = glow;
    ctx.shadowBlur = 16;

    ctx.fillStyle = fill;
    ctx.font = "bold 25px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(ch.hiddenInkFront.title, W / 2, 82);

    ctx.fillStyle = "#ffe896";
    ctx.font = "italic 18px Georgia, serif";
    ctx.fillText("Vault Tumbler Sequence (I → IV):", W / 2, 118);

    ch.tumblers.forEach((t, idx) => {
      const y = 168 + idx * 66;
      const roman = ["I", "II", "III", "IV"][idx];
      ctx.fillStyle = chapterId === "ch2" ? "rgba(25, 70, 130, 0.35)" : "rgba(12, 95, 65, 0.35)";
      ctx.fillRect(68, y - 24, W - 136, 48);
      ctx.strokeStyle = glow;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(68, y - 24, W - 136, 48);

      ctx.fillStyle = "#ffe896";
      ctx.font = "bold 22px Georgia, serif";
      ctx.textAlign = "left";
      ctx.fillText(roman + ".", 86, y + 7);

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 26px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText(t.sym, 165, y + 9);

      ctx.fillStyle = fill;
      ctx.font = "bold 21px Georgia, serif";
      ctx.textAlign = "left";
      ctx.fillText(t.label, 205, y + 7);
    });

    ctx.fillStyle = "#ffe896";
    ctx.font = "italic 17px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("Left Scale Target: " + ch.hiddenInkLeft.roman + " (" + ch.targetWeight + " " + ch.targetWeightUnit + ")", W / 2, 448);

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createChapterHiddenInkLeftTexture(chapterId) {
    if (chapterId === "ch1") return createHiddenInkLeftTexture();
    const ch = window.CabinetChapters.get(chapterId);
    const W = 512, H = 256;
    const c = makeCanvas(W, H);
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, W, H);
    const glow = chapterId === "ch2" ? "#7cc8ff" : "#48ffb2";
    ctx.shadowColor = glow;
    ctx.shadowBlur = 18;
    ctx.strokeStyle = glow;
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, W - 36, H - 36);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 34px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(ch.hiddenInkLeft.roman, W / 2, 95);

    ctx.fillStyle = "#ffe896";
    ctx.font = "italic 23px Georgia, serif";
    ctx.fillText(ch.hiddenInkLeft.sub, W / 2, 152);

    ctx.fillStyle = glow;
    ctx.font = "18px Georgia, serif";
    ctx.fillText(chapterId === "ch2" ? "Calibrate Brass Quadrant with Vernier Knobs" : "Pour Elixirs into Crucible in Exact Order", W / 2, 202);

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createChapterTumblerTexture(chapterId) {
    if (chapterId === "ch1") return createTumblerTexture();
    const ch = window.CabinetChapters.get(chapterId);
    const W = 512, H = 128;
    const c = makeCanvas(W, H);
    const ctx = c.getContext("2d");
    ctx.fillStyle = chapterId === "ch2" ? "#11224a" : "#113a2c";
    ctx.fillRect(0, 0, W, H);

    const slotW = W / ch.tumblers.length;
    ch.tumblers.forEach((t, i) => {
      const x = i * slotW;
      ctx.strokeStyle = "#d9ae55";
      ctx.lineWidth = 4;
      ctx.strokeRect(x + 4, 4, slotW - 8, H - 8);
      ctx.save();
      ctx.translate(x + slotW / 2, H / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = "#fff1c2";
      ctx.font = "bold 34px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(t.sym, 0, -14);
      ctx.fillStyle = chapterId === "ch2" ? "#9ad0ff" : "#7effcc";
      ctx.font = "bold 16px Georgia, serif";
      ctx.fillText(t.label, 0, 22);
      ctx.restore();
    });
    return texFromCanvas(c, true);
  }

  function createChapterDoorPanelTexture(chapterId, side = "left") {
    if (chapterId === "ch1") return createDoorPanelTexture(side);
    const W = 256, H = 512;
    const c = makeCanvas(W, H);
    const ctx = c.getContext("2d");
    const grd = ctx.createLinearGradient(0, 0, W, H);
    if (chapterId === "ch2") {
      grd.addColorStop(0, "#192d5c");
      grd.addColorStop(1, "#0b142c");
    } else {
      grd.addColorStop(0, "#1e5645");
      grd.addColorStop(1, "#0a221b");
    }
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "#d9ae55";
    ctx.lineWidth = 5;
    ctx.strokeRect(14, 16, W - 28, H - 32);
    ctx.strokeStyle = chapterId === "ch2" ? "rgba(130,195,255,0.45)" : "rgba(195,62,48,0.55)";
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 26, W - 48, H - 52);

    const cx = side === "left" ? W * 0.85 : W * 0.15;
    ctx.strokeStyle = "rgba(240,200,110,0.42)";
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, H * 0.5, 92, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, H * 0.5, 64, 0, Math.PI * 2); ctx.stroke();
    if (chapterId === "ch2") {
      ctx.beginPath(); ctx.arc(cx, H * 0.5, 36, 0, Math.PI * 2); ctx.stroke();
    } else {
      ctx.strokeStyle = "rgba(218,88,68,0.55)";
      ctx.strokeRect(cx - 42, H * 0.5 - 42, 84, 84);
    }
    return texFromCanvas(c, true);
  }


  function createCelestialGlobeTexture() {
    const W = 512, H = 256;
    const c = makeCanvas(W, H);
    const ctx = c.getContext("2d");
    const grd = ctx.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, "#0b1736");
    grd.addColorStop(0.5, "#132959");
    grd.addColorStop(1, "#09132b");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, W, H);

    // Golden latitude & longitude grid
    ctx.strokeStyle = "rgba(232,190,96,0.38)";
    ctx.lineWidth = 1.5;
    for (let x = 0; x <= W; x += W / 12) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 32; y < H; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    // Ecliptic sine wave
    ctx.strokeStyle = "rgba(255,214,120,0.85)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 4) {
      const y = H * 0.5 + Math.sin((x / W) * Math.PI * 2) * 52;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Stars & constellation lines
    let _s = 1889; const r = () => { _s = (_s * 16807) % 2147483647; return (_s - 1) / 2147483646; };
    const pts = [];
    for (let i = 0; i < 65; i++) {
      const sx = r() * W, sy = 18 + r() * (H - 36);
      pts.push([sx, sy]);
      ctx.fillStyle = i % 5 === 0 ? "#ffe599" : "#cde6ff";
      ctx.beginPath(); ctx.arc(sx, sy, i % 5 === 0 ? 2.6 : 1.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = "rgba(180,220,255,0.35)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 24; i += 2) {
      ctx.beginPath(); ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[i + 1][0], pts[i + 1][1]); ctx.stroke();
    }
    return texFromCanvas(c, true);
  }

  function createGearFaceTexture(label, sym, accent) {
    const S = 256;
    const c = makeCanvas(S, S);
    const ctx = c.getContext("2d");
    const cx = S / 2, cy = S / 2;

    const grd = ctx.createRadialGradient(cx, cy, 12, cx, cy, 122);
    grd.addColorStop(0, "#f0c86e");
    grd.addColorStop(0.55, "#b88934");
    grd.addColorStop(1, "#6f4e18");
    ctx.fillStyle = grd;
    ctx.beginPath(); ctx.arc(cx, cy, 124, 0, Math.PI * 2); ctx.fill();

    // Recessed midnight ring
    ctx.strokeStyle = "#162952";
    ctx.lineWidth = 18;
    ctx.beginPath(); ctx.arc(cx, cy, 82, 0, Math.PI * 2); ctx.stroke();

    // 6 radial spokes
    ctx.strokeStyle = "#e6be6a";
    ctx.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28);
      ctx.lineTo(cx + Math.cos(a) * 116, cy + Math.sin(a) * 116);
      ctx.stroke();
    }

    // Bright 12-o'clock eclipse alignment notch
    ctx.fillStyle = accent || "#fff1a8";
    ctx.beginPath();
    ctx.moveTo(cx, 6);
    ctx.lineTo(cx - 18, 42);
    ctx.lineTo(cx + 18, 42);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#1a1206";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Center hub + symbol
    ctx.fillStyle = "#15254a";
    ctx.beginPath(); ctx.arc(cx, cy, 38, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#f2cb72";
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = "#ffe8a6";
    ctx.font = "bold 36px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(sym, cx, cy - 2);

    ctx.fillStyle = "#d9ecff";
    ctx.font = "bold 16px Georgia, serif";
    ctx.fillText(label, cx, cy + 84);
    return texFromCanvas(c, true);
  }

  function createOrreryDialTexture() {
    const S = 512;
    const c = makeCanvas(S, S);
    const ctx = c.getContext("2d");
    const cx = S / 2, cy = S / 2;

    const grd = ctx.createRadialGradient(cx, cy, 20, cx, cy, 250);
    grd.addColorStop(0, "#1c3363");
    grd.addColorStop(0.7, "#0e1d3f");
    grd.addColorStop(1, "#081024");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, S, S);

    // 4 orbital guide circles
    [68, 112, 156, 200].forEach((rad) => {
      ctx.strokeStyle = "rgba(232,190,96,0.55)";
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
    });

    // 6 zodiac radial lines & Roman numerals (0..5 clockwise from top)
    const romans = ["XII", "II", "IV", "VI", "VIII", "X"];
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i / 6) * Math.PI * 2;
      ctx.strokeStyle = "rgba(180,210,255,0.3)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 40, cy + Math.sin(a) * 40);
      ctx.lineTo(cx + Math.cos(a) * 238, cy + Math.sin(a) * 238);
      ctx.stroke();

      ctx.fillStyle = "#f2cf78";
      ctx.font = "bold 20px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(romans[i], cx + Math.cos(a) * 226, cy + Math.sin(a) * 226);
    }

    // Target alignment gems on each orbit: Mercury(0=XII), Venus(1=II), Mars(2=IV), Jupiter(4=VIII)
    const targets = [
      { r: 68,  idx: 0, color: "#d8e6f5", lbl: "☿" },
      { r: 112, idx: 1, color: "#ffd26b", lbl: "♀" },
      { r: 156, idx: 2, color: "#ff6d52", lbl: "♂" },
      { r: 200, idx: 4, color: "#7cc8ff", lbl: "♃" }
    ];
    targets.forEach((t) => {
      const a = -Math.PI / 2 + (t.idx / 6) * Math.PI * 2;
      const tx = cx + Math.cos(a) * t.r;
      const ty = cy + Math.sin(a) * t.r;
      ctx.strokeStyle = t.color;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(tx, ty, 13, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = t.color;
      ctx.font = "bold 16px Georgia, serif";
      ctx.fillText(t.lbl, tx, ty + 1);
    });

    return texFromCanvas(c, true);
  }

  function createQuadrantArcTexture() {
    const W = 512, H = 256;
    const c = makeCanvas(W, H);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#162445";
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "#e0b65c";
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, W - 16, H - 16);

    ctx.fillStyle = "#f2cf7c";
    ctx.font = "bold 26px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("MERIDIAN QUADRANT · HUẾ CITADEL", W / 2, 46);

    // Degree scale 0° to 30°
    const x0 = 46, x1 = W - 46, yBar = 152;
    ctx.strokeStyle = "#d9ae54";
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x0, yBar); ctx.lineTo(x1, yBar); ctx.stroke();

    for (let deg = 0; deg <= 30; deg++) {
      const x = x0 + (deg / 30) * (x1 - x0);
      const isMajor = deg % 5 === 0;
      const isHue = deg === 16;
      ctx.strokeStyle = isHue ? "#7effcc" : "#f2d282";
      ctx.lineWidth = isHue ? 5 : (isMajor ? 3 : 1.5);
      ctx.beginPath();
      ctx.moveTo(x, yBar - (isHue ? 38 : isMajor ? 26 : 12));
      ctx.lineTo(x, yBar + (isMajor ? 16 : 8));
      ctx.stroke();

      if (isMajor) {
        ctx.fillStyle = "#e8d29c";
        ctx.font = "bold 20px Georgia, serif";
        ctx.fillText(deg + "°", x, yBar + 44);
      }
      if (isHue) {
        ctx.fillStyle = "#7effcc";
        ctx.font = "bold 22px Georgia, serif";
        ctx.fillText("16°N", x, yBar - 50);
      }
    }
    return texFromCanvas(c, true);
  }

  function createJadeTileTexture(num) {
    const S = 256;
    const c = makeCanvas(S, S);
    const ctx = c.getContext("2d");

    // Rich celadon-jade tile gradient
    const grd = ctx.createLinearGradient(0, 0, S, S);
    grd.addColorStop(0, "#2f7c66");
    grd.addColorStop(0.5, "#1f5a49");
    grd.addColorStop(1, "#12382d");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, S, S);

    // Carved gold border
    ctx.strokeStyle = "#e0b860";
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, S - 24, S - 24);
    ctx.strokeStyle = "rgba(180,255,220,0.45)";
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, S - 48, S - 48);

    // Corner dragon filigree
    const romans = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII"];
    const glyphs = ["", "龍", "丹", "玉", "火", "水", "木", "金", "土"];

    ctx.fillStyle = "#f5d78c";
    ctx.font = "bold 88px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(glyphs[num] || String(num), S / 2, S / 2 - 14);

    ctx.fillStyle = "#a8ffdf";
    ctx.font = "bold 36px Georgia, serif";
    ctx.fillText(romans[num] || String(num), S / 2, S - 52);

    return texFromCanvas(c, true);
  }

  function createAlchemyFormulaTexture() {
    const W = 512, H = 256;
    const c = makeCanvas(W, H);
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, W, H);

    ctx.strokeStyle = "rgba(255,112,82,0.9)";
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, W - 28, H - 28);

    ctx.shadowColor = "rgba(120,255,195,0.95)";
    ctx.shadowBlur = 16;
    ctx.fillStyle = "#9effd8";
    ctx.font = "bold 28px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("SMOKE FORMULA · CRUCIBLE ORDER", W / 2, 58);

    ctx.font = "bold 30px Georgia, serif";
    ctx.fillStyle = "#ff7a60";
    ctx.fillText("I. CINNABAR (RED)", W / 2, 114);
    ctx.fillStyle = "#b8e0ff";
    ctx.fillText("II. QUICKSILVER (SILVER)", W / 2, 162);
    ctx.fillStyle = "#7effba";
    ctx.fillText("III. VERDIGRIS (JADE)", W / 2, 210);
    return texFromCanvas(c, true);
  }

  function createPagodaLatticeTexture() {
    const S = 256;
    const c = makeCanvas(S, S);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#123429";
    ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = "#d9ae55";
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, S - 16, S - 16);
    ctx.strokeStyle = "#a83328";
    ctx.lineWidth = 4;
    for (let i = 32; i < S; i += 32) {
      ctx.beginPath(); ctx.moveTo(i, 12); ctx.lineTo(i, S - 12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(12, i); ctx.lineTo(S - 12, i); ctx.stroke();
    }
    ctx.strokeStyle = "#e6c373";
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(S / 2, S / 2, 54, 0, Math.PI * 2); ctx.stroke();
    return texFromCanvas(c, true);
  }

  // =========================================================================
  // ROUND 1 AAA LOOK-DEV PROCEDURAL TEXTURES (Shadows, Bloom, Study Backdrop)
  // =========================================================================
  // =========================================================================
  // ROUND 2 AAA POLISH PROCEDURAL TEXTURES
  // =========================================================================
  function ld2Rand(seed) { let x = seed >>> 0; return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; }; }

  // Speckled carved stone / celadon-porcelain (color + grayscale bump)
  function createSpeckledStoneTexture(bump = false) {
    const S = 256;
    const c = makeCanvas(S, S), ctx = c.getContext("2d");
    const rnd = ld2Rand(bump ? 77 : 31);
    ctx.fillStyle = bump ? "#808080" : "#8d9a86";
    ctx.fillRect(0, 0, S, S);
    // cloudy mottling
    for (let i = 0; i < 90; i++) {
      const x = rnd() * S, y = rnd() * S, r = 8 + rnd() * 34;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const light = rnd() > 0.5;
      g.addColorStop(0, bump ? (light ? "rgba(170,170,170,0.25)" : "rgba(80,80,80,0.25)") : (light ? "rgba(196,206,184,0.28)" : "rgba(70,84,66,0.24)"));
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    // mineral speckles
    for (let i = 0; i < 2600; i++) {
      const x = rnd() * S, y = rnd() * S, r = 0.5 + rnd() * 1.6;
      const k = rnd();
      ctx.fillStyle = bump
        ? (k > 0.5 ? "rgba(210,210,210,0.55)" : "rgba(40,40,40,0.55)")
        : (k > 0.72 ? "rgba(226,222,198,0.75)" : k > 0.4 ? "rgba(48,56,44,0.7)" : "rgba(120,96,62,0.55)");
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    return texFromCanvas(c, !bump, 2, 1);
  }

  // Dark-green medicinal herb leaf with midrib & side veins (alpha cutout)
  function createHerbLeafTexture() {
    const W = 128, H = 256;
    const c = makeCanvas(W, H), ctx = c.getContext("2d");
    ctx.clearRect(0, 0, W, H);
    ctx.beginPath();
    ctx.moveTo(W / 2, H - 4);
    ctx.bezierCurveTo(W * 1.02, H * 0.72, W * 0.92, H * 0.22, W / 2, 4);
    ctx.bezierCurveTo(W * 0.08, H * 0.22, -W * 0.02, H * 0.72, W / 2, H - 4);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, H, 0, 0);
    g.addColorStop(0, "#1d4a24"); g.addColorStop(0.5, "#2f6b31"); g.addColorStop(1, "#3d7d3a");
    ctx.fillStyle = g; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.strokeStyle = "rgba(150,190,110,0.55)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(W / 2, H - 4); ctx.lineTo(W / 2, 6); ctx.stroke();
    ctx.lineWidth = 1.4; ctx.strokeStyle = "rgba(140,180,100,0.38)";
    for (let y = H - 30; y > 24; y -= 22) {
      ctx.beginPath(); ctx.moveTo(W / 2, y); ctx.quadraticCurveTo(W * 0.7, y - 10, W * 0.86, y - 30); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(W / 2, y); ctx.quadraticCurveTo(W * 0.3, y - 10, W * 0.14, y - 30); ctx.stroke();
    }
    ctx.restore();
    const t = texFromCanvas(c, true);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  }

  // Aged parchment label with tiny ink calligraphy markings
  function createAgedLabelTexture(seed = 1) {
    const W = 256, H = 128;
    const c = makeCanvas(W, H), ctx = c.getContext("2d");
    const rnd = ld2Rand(seed * 97 + 5);
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#d9c191"); g.addColorStop(0.5, "#cdb183"); g.addColorStop(1, "#b8986a");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 700; i++) {
      ctx.fillStyle = rnd() > 0.5 ? "rgba(110,80,40,0.10)" : "rgba(255,240,200,0.10)";
      ctx.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 3, 1);
    }
    // stained edges
    ctx.strokeStyle = "rgba(90,58,26,0.55)"; ctx.lineWidth = 6; ctx.strokeRect(3, 3, W - 6, H - 6);
    ctx.strokeStyle = "rgba(60,36,16,0.35)"; ctx.lineWidth = 1.5; ctx.strokeRect(12, 12, W - 24, H - 24);
    // ink brush calligraphy strokes (abstract Hán-tự like marks)
    ctx.strokeStyle = "rgba(28,18,12,0.86)"; ctx.lineCap = "round";
    const cols = [64, 128, 192];
    cols.forEach((cx) => {
      const n = 3 + Math.floor(rnd() * 3);
      for (let k = 0; k < n; k++) {
        const y = 34 + k * (60 / n) + rnd() * 4;
        ctx.lineWidth = 3 + rnd() * 2.5;
        ctx.beginPath();
        if (rnd() > 0.45) { ctx.moveTo(cx - 24 + rnd() * 6, y); ctx.lineTo(cx + 24 - rnd() * 6, y + (rnd() - 0.5) * 6); }
        else { ctx.moveTo(cx + (rnd() - 0.5) * 10, y - 10); ctx.lineTo(cx + (rnd() - 0.5) * 22, y + 12); }
        ctx.stroke();
      }
    });
    const t = texFromCanvas(c, true);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  }

  // Natural cork stopper (porous tan grain)
  function createCorkTexture() {
    const S = 128;
    const c = makeCanvas(S, S), ctx = c.getContext("2d");
    const rnd = ld2Rand(404);
    ctx.fillStyle = "#b98a55"; ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 420; i++) {
      const x = rnd() * S, y = rnd() * S;
      ctx.fillStyle = rnd() > 0.5 ? "rgba(96,60,28,0.45)" : "rgba(222,184,130,0.45)";
      ctx.beginPath(); ctx.ellipse(x, y, 1 + rnd() * 4, 0.8 + rnd() * 2, rnd() * 3, 0, Math.PI * 2); ctx.fill();
    }
    return texFromCanvas(c, true, 1, 1);
  }

  // Warm rice-paper: soft fibre grain with gentle centre glow
  function createRicePaperTexture() {
    const S = 256;
    const c = makeCanvas(S, S), ctx = c.getContext("2d");
    const rnd = ld2Rand(909);
    const g = ctx.createRadialGradient(S / 2, S / 2, 10, S / 2, S / 2, S * 0.72);
    g.addColorStop(0, "#fff1cc"); g.addColorStop(0.55, "#ffdfa0"); g.addColorStop(1, "#f2c27a");
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 520; i++) {
      const x = rnd() * S, y = rnd() * S, a = rnd() * Math.PI, l = 6 + rnd() * 22;
      ctx.strokeStyle = rnd() > 0.5 ? "rgba(170,120,60,0.16)" : "rgba(255,250,230,0.30)";
      ctx.lineWidth = 0.8 + rnd();
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke();
    }
    return texFromCanvas(c, true);
  }

  // Deep burgundy velvet/wool drape with vertical weave
  function createBurgundyWeaveTexture() {
    const S = 256;
    const c = makeCanvas(S, S), ctx = c.getContext("2d");
    const rnd = ld2Rand(5150);
    ctx.fillStyle = "#3b161b"; ctx.fillRect(0, 0, S, S);
    for (let x = 0; x < S; x += 3) {
      ctx.fillStyle = (x / 3) % 2 ? "rgba(255,170,150,0.05)" : "rgba(0,0,0,0.14)";
      ctx.fillRect(x, 0, 1.4, S);
    }
    for (let y = 0; y < S; y += 3) {
      ctx.fillStyle = "rgba(0,0,0,0.08)"; ctx.fillRect(0, y, S, 1);
    }
    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = rnd() > 0.5 ? "rgba(120,50,52,0.18)" : "rgba(10,2,4,0.2)";
      ctx.fillRect(rnd() * S, rnd() * S, 1, 2 + rnd() * 3);
    }
    return texFromCanvas(c, true, 2, 3);
  }

  function createContactShadowTexture() {
    const S = 256;
    const c = makeCanvas(S, S), ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(S / 2, S / 2, 6, S / 2, S / 2, S / 2);
    g.addColorStop(0.0, "rgba(4,2,1,0.88)");
    g.addColorStop(0.38, "rgba(5,3,2,0.58)");
    g.addColorStop(0.72, "rgba(6,3,2,0.18)");
    g.addColorStop(1.0, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    return t;
  }

  function createGlowHaloTexture() {
    const S = 256;
    const c = makeCanvas(S, S), ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    g.addColorStop(0.0, "rgba(255,248,225,1.0)");
    g.addColorStop(0.18, "rgba(255,222,155,0.68)");
    g.addColorStop(0.48, "rgba(255,176,82,0.22)");
    g.addColorStop(1.0, "rgba(255,140,40,0.0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    return new THREE.CanvasTexture(c);
  }

  function createDustMoteTexture() {
    const S = 64;
    const c = makeCanvas(S, S), ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    g.addColorStop(0.0, "rgba(255,244,210,1.0)");
    g.addColorStop(0.35, "rgba(255,214,132,0.65)");
    g.addColorStop(0.75, "rgba(255,180,80,0.14)");
    g.addColorStop(1.0, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    return new THREE.CanvasTexture(c);
  }

  function createWainscotingTexture() {
    const W = 512, H = 512;
    const rand = mulberry32(901);
    const colC = makeCanvas(W, H), ctx = colC.getContext("2d");
    const bumpC = makeCanvas(W, H), bctx = bumpC.getContext("2d");

    ctx.fillStyle = "#1c110d";
    ctx.fillRect(0, 0, W, H);
    bctx.fillStyle = "#808080";
    bctx.fillRect(0, 0, W, H);

    for (let i = 0; i < 220; i++) {
      const x = rand() * W;
      ctx.fillStyle = rand() > 0.5 ? "rgba(62,32,18,0.16)" : "rgba(6,2,1,0.28)";
      ctx.fillRect(x, 0, 1 + rand() * 3, H);
    }

    const drawPanel = (px, py, pw, ph) => {
      ctx.strokeStyle = "rgba(5,2,1,0.85)";
      ctx.lineWidth = 6;
      ctx.strokeRect(px, py, pw, ph);
      ctx.strokeStyle = "rgba(115,66,36,0.42)";
      ctx.lineWidth = 3;
      ctx.strokeRect(px + 8, py + 8, pw - 16, ph - 16);
      const pg = ctx.createLinearGradient(px, py, px + pw, py + ph);
      pg.addColorStop(0, "rgba(44,24,15,0.55)");
      pg.addColorStop(1, "rgba(14,7,5,0.65)");
      ctx.fillStyle = pg;
      ctx.fillRect(px + 12, py + 12, pw - 24, ph - 24);
      ctx.fillStyle = "rgba(178,134,62,0.35)";
      [[px + 18, py + 18], [px + pw - 18, py + 18], [px + 18, py + ph - 18], [px + pw - 18, py + ph - 18]].forEach(([cx, cy]) => {
        ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2); ctx.fill();
      });

      bctx.strokeStyle = "#303030"; bctx.lineWidth = 7; bctx.strokeRect(px, py, pw, ph);
      bctx.strokeStyle = "#c8c8c8"; bctx.lineWidth = 4; bctx.strokeRect(px + 8, py + 8, pw - 16, ph - 16);
    };

    drawPanel(22, 34, 218, 444);
    drawPanel(272, 34, 218, 444);

    ctx.fillStyle = "#2b1810";
    ctx.fillRect(0, 0, W, 22);
    ctx.fillStyle = "rgba(165,112,56,0.35)";
    ctx.fillRect(0, 20, W, 3);

    return {
      map: texFromCanvas(colC, true, 5, 1),
      bumpMap: texFromCanvas(bumpC, false, 5, 1)
    };
  }

  function createBookshelfTexture() {
    const W = 512, H = 512;
    const rand = mulberry32(912);
    const c = makeCanvas(W, H), ctx = c.getContext("2d");

    ctx.fillStyle = "#0e0806";
    ctx.fillRect(0, 0, W, H);

    const spineColors = ["#4c1816", "#1d2d3d", "#243624", "#5c3b1a", "#3a1e2e", "#2b2019", "#692519", "#1c2530"];
    const shelfCount = 4;
    const shelfH = H / shelfCount;

    for (let s = 0; s < shelfCount; s++) {
      const yTop = s * shelfH;
      const yShelf = (s + 1) * shelfH - 14;

      const sg = ctx.createLinearGradient(0, yTop, 0, yTop + 34);
      sg.addColorStop(0, "rgba(0,0,0,0.88)");
      sg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = sg;
      ctx.fillRect(0, yTop, W, 34);

      let x = 14;
      while (x < W - 26) {
        if (rand() < 0.12) {
          x += 28 + rand() * 24;
          if (x < W - 30) {
            ctx.fillStyle = "#3a2816";
            ctx.beginPath();
            ctx.ellipse(x - 14, yShelf - 18, 10, 16, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "rgba(218,170,84,0.35)";
            ctx.fillRect(x - 19, yShelf - 35, 10, 4);
          }
          continue;
        }
        const bw = 13 + Math.floor(rand() * 16);
        const bh = Math.floor(shelfH * (0.58 + rand() * 0.28));
        const col = spineColors[Math.floor(rand() * spineColors.length)];
        const by = yShelf - bh;

        const bg = ctx.createLinearGradient(x, 0, x + bw, 0);
        bg.addColorStop(0, "rgba(0,0,0,0.45)");
        bg.addColorStop(0.35, col);
        bg.addColorStop(0.75, col);
        bg.addColorStop(1, "rgba(0,0,0,0.58)");
        ctx.fillStyle = col;
        ctx.fillRect(x, by, bw, bh);
        ctx.fillStyle = bg;
        ctx.fillRect(x, by, bw, bh);

        ctx.fillStyle = "rgba(218,175,88,0.52)";
        ctx.fillRect(x + 2, by + 10, bw - 4, 2);
        ctx.fillRect(x + 2, by + 15, bw - 4, 1.5);
        ctx.fillRect(x + 2, yShelf - 14, bw - 4, 2);
        if (rand() > 0.45) {
          ctx.fillStyle = "rgba(180,140,72,0.34)";
          ctx.fillRect(x + 3, by + bh * 0.36, bw - 6, 8);
        }
        x += bw + 1;
      }

      const pl = ctx.createLinearGradient(0, yShelf, 0, yShelf + 14);
      pl.addColorStop(0, "#4a2a19");
      pl.addColorStop(0.35, "#2b160d");
      pl.addColorStop(1, "#120805");
      ctx.fillStyle = pl;
      ctx.fillRect(0, yShelf, W, 14);
    }

    return texFromCanvas(c, true, 1, 1);
  }

  function createScrollArtTexture() {
    const W = 256, H = 512;
    const c = makeCanvas(W, H), ctx = c.getContext("2d");
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#8f7a58");
    bg.addColorStop(0.5, "#a38d68");
    bg.addColorStop(1, "#7a6646");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "#4d3822";
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, W - 20, H - 20);
    ctx.strokeStyle = "rgba(196,154,74,0.5)";
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, W - 36, H - 36);

    ctx.fillStyle = "rgba(28,24,20,0.42)";
    ctx.beginPath();
    ctx.moveTo(22, 340); ctx.quadraticCurveTo(85, 220, 140, 290);
    ctx.quadraticCurveTo(195, 195, 234, 320); ctx.lineTo(234, 440); ctx.lineTo(22, 440);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = "rgba(18,15,13,0.62)";
    ctx.beginPath();
    ctx.moveTo(22, 385); ctx.quadraticCurveTo(75, 295, 130, 355);
    ctx.quadraticCurveTo(180, 275, 234, 365); ctx.lineTo(234, 470); ctx.lineTo(22, 470);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = "rgba(235,220,185,0.65)";
    ctx.beginPath(); ctx.arc(176, 135, 24, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = "rgba(20,15,12,0.78)";
    ctx.font = "bold 24px Georgia, serif";
    ctx.textAlign = "center";
    ["古", "物", "珍", "藏"].forEach((ch, idx) => {
      ctx.fillText(ch, 68, 92 + idx * 34);
    });

    ctx.fillStyle = "#8f221b";
    ctx.fillRect(54, 218, 28, 28);
    ctx.strokeStyle = "#d8b48c";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(58, 222, 20, 20);

    return texFromCanvas(c, true, 1, 1);
  }

  function createStudyWindowTexture() {
    const W = 512, H = 512;
    const c = makeCanvas(W, H), ctx = c.getContext("2d");

    const sky = ctx.createRadialGradient(W * 0.62, H * 0.28, 18, W * 0.5, H * 0.45, W * 0.72);
    sky.addColorStop(0.0, "#7ab4d8");
    sky.addColorStop(0.28, "#386588");
    sky.addColorStop(0.65, "#19334a");
    sky.addColorStop(1.0, "#0b1826");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    const moon = ctx.createRadialGradient(W * 0.64, H * 0.24, 4, W * 0.64, H * 0.24, 62);
    moon.addColorStop(0, "rgba(235,248,255,0.85)");
    moon.addColorStop(0.4, "rgba(155,210,240,0.28)");
    moon.addColorStop(1, "rgba(100,160,200,0)");
    ctx.fillStyle = moon;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "rgba(195,228,248,0.14)";
    ctx.lineWidth = 1.2;
    const rand = mulberry32(997);
    for (let i = 0; i < 65; i++) {
      const rx = rand() * W, ry = rand() * H, rl = 16 + rand() * 34;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - rl * 0.18, ry + rl); ctx.stroke();
    }

    ctx.fillStyle = "#160d09";
    ctx.fillRect(0, 0, W, 18);
    ctx.fillRect(0, H - 18, W, 18);
    ctx.fillRect(0, 0, 18, H);
    ctx.fillRect(W - 18, 0, 18, H);
    ctx.fillRect(W * 0.33 - 6, 0, 12, H);
    ctx.fillRect(W * 0.66 - 6, 0, 12, H);
    ctx.fillRect(0, H * 0.25 - 5, W, 10);
    ctx.fillRect(0, H * 0.50 - 7, W, 14);
    ctx.fillRect(0, H * 0.75 - 5, W, 10);

    ctx.fillStyle = "#b88a42";
    ctx.fillRect(W * 0.5 - 6, H * 0.5 - 12, 12, 24);

    return texFromCanvas(c, true, 1, 1);
  }

  window.CabinetTextures = {
    ELEMENTS,
    createDeskRosewoodSet,
    createContactShadowTexture,
    createGlowHaloTexture,
    createDustMoteTexture,
    createWainscotingTexture,
    createBookshelfTexture,
    createScrollArtTexture,
    createStudyWindowTexture,
    createLacquerSet,
    createBrassSet,
    createRosewoodSet,
    createVelvetTexture,
    createLotusStripTextures,
    createElementRingTexture,
    createHiddenInkFrontTexture,
    createHiddenInkLeftTexture,
    createTumblerTexture,
    createDoorPanelTexture,
    createChapterStripTextures,
    createChapterRingTexture,
    createChapterHiddenInkFrontTexture,
    createChapterHiddenInkLeftTexture,
    createChapterTumblerTexture,
    createChapterDoorPanelTexture,
    createCelestialGlobeTexture,
    createGearFaceTexture,
    createOrreryDialTexture,
    createQuadrantArcTexture,
    createJadeTileTexture,
    createAlchemyFormulaTexture,
    createPagodaLatticeTexture,
    createSpeckledStoneTexture,
    createHerbLeafTexture,
    createAgedLabelTexture,
    createCorkTexture,
    createRicePaperTexture,
    createBurgundyWeaveTexture
  };
})();
