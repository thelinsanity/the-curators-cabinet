// 3-Cabinet Anthology Definitions — Genuine Unique Mechanics per Chapter
// Ch I: Hanoi Lacquer Cabinet (1954)
// Ch II: Imperial Astrolabe Box (Hue, 1889) — Meshed Gears, Planetary Orrery, Meridian Quadrant
// Ch III: The Alchemist's Jade Vault (Thang Long, 1742) — 3x3 Sliding Jade Tiles, Incense Censer, Alchemy Crucible
(function() {
  const CHAPTER_ORDER = ["ch1", "ch2", "ch3"];

  const CHAPTERS = {
    ch1: {
      id: "ch1",
      roman: "I",
      title: "Hanoi Lacquer Cabinet",
      subtitle: "Tủ Cổ Vật Hà Nội",
      era: "Hanoi · 1954",
      tagline: "Oxblood lacquer, mother-of-pearl lotus inlay & the Imperial Jade Seal.",
      badgeColor: "#c99c4a",
      accentHex: 0xd4a854,
      lensLabel: "KÍNH KHÓI · SMOKED-GLASS LENS ACTIVE",
      lensBtnName: "Smoked-Glass Lens",
      keyLightColor: 0xffbd72,
      rimLightColor: 0x5ea2c4,
      bgHex: 0x0c0a0b,
      palette: {
        shell: "oxblood",
        trim: "ebony",
        accent: "crimson",
        metal: "brass",
        relic: "jade",
        velvet: 0x6a1a22
      },
      views: {
        inlay:    { label: "Front — Mother-of-Pearl Lotus Inlay",   pos: [0.0, 0.74, 2.30],   target: [0.0, 0.62, 0.76] },
        elements: { label: "Right — Five-Element Brass Dial",       pos: [2.98, 1.76, 0.04],  target: [1.10, 1.76, 0.0] },
        top:      { label: "Top — Lacquer Velvet Compartment",      pos: [0.05, 4.18, 1.48],  target: [0.0, 2.56, 0.02] },
        scale:    { label: "Left — Miniature Bronze Balance Scale", pos: [-2.85, 1.78, 0.05], target: [-1.10, 1.72, 0.0] },
        vault:    { label: "Interior Vault — Heirloom Lacquer Box", pos: [0.0, 1.92, 2.28],   target: [0.0, 1.48, 0.05] }
      },
      hotspots: [
        { id: "inlay",    label: "Mother-of-Pearl Lotus Inlay", pos: [0, 0.74, 0.88] },
        { id: "elements", label: "Five-Element Brass Dial",     pos: [1.32, 1.76, 0] },
        { id: "scale",    label: "Bronze Balance Scale",        pos: [-1.32, 1.72, 0] },
        { id: "top",      label: "Top Lid Compartment",         pos: [0, 2.86, 0.12], initiallyHidden: true },
        { id: "vault",    label: "Interior Lacquer Vault",      pos: [0, 1.65, 0.62], initiallyHidden: true }
      ],
      items: {
        key: { name: "Brass Key",  sub: "Chìa Khóa Đồng", icon: "🗝️" },
        w1:  { name: "1 Lượng",    sub: "Quả Cân 1",      icon: "⚖️", weight: 1 },
        w2:  { name: "2 Lượng",    sub: "Quả Cân 2",      icon: "⚖️", weight: 2 },
        w5:  { name: "5 Lượng",    sub: "Quả Cân 5",      icon: "⚖️", weight: 5 }
      },
      weightIds: ["w1", "w2", "w5"],
      weightValues: [1, 2, 5],
      targetWeight: 7,
      targetWeightRoman: "VII",
      targetWeightUnit: "lượng",
      initialState: () => ({
        lotusOffsets: [1, -1, 1, -1],
        lotusSolved: false,
        hasKey: false,
        hasJournal: false,
        dialUnlocked: false,
        ringIndices: [2, 4, 0, 1, 3],
        dialSolved: false,
        hasLens: false,
        hasWeights: false,
        lensActive: false,
        placedWeights: [],
        scaleSolved: false,
        tumblerIndices: [2, 0, 3, 1],
        vaultSolved: false
      }),
      rings: [
        { name: "Mộc",  en: "Wood",  han: "木", color: "#58b878" },
        { name: "Hỏa",  en: "Fire",  han: "火", color: "#e55b42" },
        { name: "Thổ",  en: "Earth", han: "土", color: "#dca94c" },
        { name: "Kim",  en: "Metal", han: "金", color: "#d5dce6" },
        { name: "Thủy", en: "Water", han: "水", color: "#4aa6db" }
      ],
      tumblers: [
        { sym: "❀", label: "SEN" },
        { sym: "✦", label: "HẠC" },
        { sym: "◈", label: "LONG" },
        { sym: "☾", label: "NGUYỆT" }
      ],
      hiddenInkFront: {
        title: "NGỌC ẤN · HEIRLOOM",
        lines: ["I · SEN", "II · HẠC", "III · LONG", "IV · NGUYỆT"]
      },
      hiddenInkLeft: {
        roman: "VII",
        sub: "7 LƯỢNG · BALANCE"
      },
      journalTitle: "Curator's Journal — Nhật Ký Cụ Đồ",
      journalHtml: (s) => {
        if (!s.hasJournal) {
          return `<p class="j-date">Hanoi, Autumn 1954</p>
            <p>You have not yet found the Curator's folded notebook. Inspect the lower front mother-of-pearl lotus inlay carefully.</p>`;
        }
        return `<p class="j-date">Hanoi, 14 October 1954 — Entry IV</p>
          <p>My son, if you hold this brass key, the lotus has already answered your hand. Inside this cabinet rests our family's Imperial Jade Seal — safe from careless eyes.</p>
          <p class="j-poem">"Wood feeds Fire, Fire yields Earth,<br/>Earth bears Metal, Metal gathers Water.<br/>From the outer rim inward to the heart,<br/>let the Five Elements turn in harmony."</p>
          <p>Once the upper velvet tray opens, take the <em>Smoked-Glass Lens</em>. Through its amber tint, the lacquer speaks what daylight conceals — both the measure of bronze upon the left scale and the four heirloom signs guarding the inner box.</p>`;
      },
      toasts: {
        lotusSolved: "A brass latch releases — a hidden drawer slides open!",
        pickupKey: "Collected Brass Key & Curator's Journal (press J to read).",
        dialUnlocked: "Key turned! The brass cover swings open revealing the Five-Element Dial.",
        dialSolved: "Harmony aligned! The Top Lacquer Lid clicks open!",
        pickupLens: "Collected Smoked-Glass Lens — toggle with Lens button or key L!",
        pickupWeights: "Collected Bronze Counterweights (1, 2, and 5 lượng).",
        scaleSolved: "Perfect balance (7 lượng)! The front lacquer doors swing wide open!",
        vaultSolved: "The lacquer lid lifts — behold the Imperial Jade Seal!"
      },
      completion: {
        title: "The Imperial Jade Seal — Ngọc Ấn Gia Truyền",
        date: "Hanoi · 1954 — Curator's Final Letter",
        quote: "\"You have opened every latch with patience rather than haste. May this jade seal remind you that what endures is never hidden by force, but by craft.\"",
        nextChapter: "ch2"
      },
      hints: [
        [
          "Look at the lower front of the cabinet. Four mother-of-pearl lotus strips appear misaligned.",
          "Click each vertical lacquer strip on the front inlay to slide it until the golden lotus flower forms a seamless center.",
          "Zoom to the Front Inlay and click each misaligned lotus strip until all four sit level (0 offset)."
        ],
        [
          "A hidden drawer popped out beneath the lotus inlay. Look inside it!",
          "Click the Brass Key and folded Curator's Journal inside the open front drawer.",
          "Zoom to the Front Inlay and click the glowing Brass Key inside the open drawer."
        ],
        [
          "Orbit to the Right Face of the cabinet. A round brass escutcheon hides a mechanism.",
          "Select the Brass Key in your bottom inventory bar, then click the keyhole on the Right Face.",
          "Zoom to the Right Face, click Brass Key in the inventory bar, then click the center keyhole."
        ],
        [
          "Read the Curator's Journal (J) for the generative cycle of the Five Elements (Ngũ Hành).",
          "Align each ring from Outer to Inner at the top brass pointer: Wood → Fire → Earth → Metal → Water.",
          "Set the 5 rings Outer to Inner to: Mộc (Wood) · Hỏa (Fire) · Thổ (Earth) · Kim (Metal) · Thủy (Water)."
        ],
        [
          "The Top Lid unlocked! Orbit upward or click the Top marker to inspect the velvet tray.",
          "Click both the Smoked-Glass Lens and the 3 Bronze Weights inside the top compartment.",
          "Zoom to Top Compartment and click the amber Lens and the three bronze weights."
        ],
        [
          "The Left Face holds a bronze balance scale. Try activating your Smoked-Glass Lens (L) to inspect the lacquer above it.",
          "Through the Smoked-Glass Lens (L), golden ink above the left scale reads VII (7 lượng).",
          "Zoom to the Left Face Balance Scale. Select the 2 Lượng and 5 Lượng weights from your inventory and click the right pan (2 + 5 = 7)."
        ],
        [
          "The center doors are open! Inside sits a nested lacquer box with four rotating symbol tumblers.",
          "Turn on the Smoked-Glass Lens (L) to reveal the 4 heirloom symbols (I → IV) on the front woodwork.",
          "Zoom to the Interior Vault and set the 4 tumblers Left to Right to: ❀ SEN · ✦ HẠC · ◈ LONG · ☾ NGUYỆT."
        ],
        [
          "The Imperial Jade Seal rests glowing inside the open lacquer box.",
          "Click the glowing Imperial Jade Seal to claim it and finish Chapter I!",
          "Click the glowing Imperial Jade Seal inside the opened box."
        ]
      ]
    },

    ch2: {
      id: "ch2",
      roman: "II",
      title: "Imperial Astrolabe Box",
      subtitle: "Hộp Thiên Văn Kinh Thành Huế",
      era: "Huế · 1889",
      tagline: "Octagonal brass astrolabe, meshed eclipse gears, planetary orrery & meridian quadrant.",
      badgeColor: "#63b3ed",
      accentHex: 0x73c2ff,
      lensLabel: "KÍNH THIÊN VĂN · CELESTIAL EYEPIECE ACTIVE",
      lensBtnName: "Celestial Eyepiece",
      keyLightColor: 0xffe0a8,
      rimLightColor: 0x62a8ff,
      bgHex: 0x070b14,
      palette: {
        shell: "indigo",
        trim: "ebony",
        accent: "sapphire",
        metal: "brassBright",
        relic: "astrolabeGold",
        velvet: 0x162448
      },
      views: {
        inlay:    { label: "Front — Sun & Moon Meshed Gear Train",    pos: [0.0, 0.92, 2.55],   target: [0.0, 0.88, 0.88] },
        elements: { label: "Right — Concentric Planetary Orrery",     pos: [3.08, 1.52, 0.04],  target: [1.15, 1.48, 0.0] },
        top:      { label: "Top — Armillary Dome & Eyepiece Tray",    pos: [0.06, 4.35, 1.65],  target: [0.0, 2.65, 0.0] },
        scale:    { label: "Left — Meridian Plumb-Bob & Quadrant",    pos: [-3.05, 1.52, 0.05], target: [-1.15, 1.48, 0.0] },
        vault:    { label: "Interior — Celestial Orrery Core",        pos: [0.0, 1.88, 2.48],   target: [0.0, 1.48, 0.05] }
      },
      hotspots: [
        { id: "inlay",    label: "Sun & Moon Meshed Gears",      pos: [0, 0.88, 1.18] },
        { id: "elements", label: "Planetary Alignment Orrery",   pos: [1.42, 1.48, 0] },
        { id: "scale",    label: "Meridian Brass Quadrant",      pos: [-1.42, 1.48, 0] },
        { id: "top",      label: "Armillary Dome Tray",          pos: [0, 3.25, 0.14], initiallyHidden: true },
        { id: "vault",    label: "Celestial Orrery Core",        pos: [0, 1.56, 0.88], initiallyHidden: true }
      ],
      items: {
        key: { name: "Celestial Key",   sub: "Chìa Thiên Văn",  icon: "🔑" },
        cal: { name: "Plumb-Bob Weight", sub: "Quả Dọi Kinh Tuyến", icon: "🧭" }
      },
      weightIds: ["cal"],
      targetLatitude: 16,
      planetTargets: [0, 1, 2, 4], // Mercury XII, Venus II, Mars IV, Jupiter VIII
      planets: [
        { name: "Mercury", sym: "☿", targetStation: "XII (12 o'clock)", color: "#d8e6f5" },
        { name: "Venus",   sym: "♀", targetStation: "II (2 o'clock)",   color: "#ffd26b" },
        { name: "Mars",    sym: "♂", targetStation: "IV (4 o'clock)",   color: "#ff6d52" },
        { name: "Jupiter", sym: "♃", targetStation: "VIII (8 o'clock)", color: "#7cc8ff" }
      ],
      initialState: () => ({
        gearSteps: [4, 1, 1], // (4+1+1)%6 === 0 -> 3 clicks to [0,0,0]
        lotusSolved: false,   // front gear train solved
        hasKey: false,
        hasJournal: false,
        dialUnlocked: false,  // orrery clasp unlocked
        planetIndices: [2, 4, 5, 1],
        dialSolved: false,    // planetary orrery aligned
        hasLens: false,
        hasWeights: false,    // has plumb-bob calibration weight
        lensActive: false,
        quadrantDeg: 6,       // target: 16° N (Hue Imperial Citadel)
        scaleSolved: false,   // quadrant calibrated to 16° N
        tumblerIndices: [2, 0, 3, 1],
        vaultSolved: false
      }),
      tumblers: [
        { sym: "☉", label: "SOL" },
        { sym: "☽", label: "LUNA" },
        { sym: "✧", label: "DRACO" },
        { sym: "✦", label: "PHOENIX" }
      ],
      hiddenInkFront: {
        title: "HUẾ ECLIPSE · CONSTELLATIONS",
        lines: ["I · SOL", "II · LUNA", "III · DRACO", "IV · PHOENIX"]
      },
      hiddenInkLeft: {
        roman: "16° N",
        sub: "HUẾ CITADEL · MERIDIAN"
      },
      journalTitle: "Royal Astronomer's Star Chart — Khâm Thiên Giám",
      journalHtml: (s) => {
        if (!s.hasJournal) {
          return `<p class="j-date">Huế Imperial Observatory, 1889</p>
            <p>The Royal Astronomer's Star Chart is sealed behind the front Sun & Moon meshed gear train. Align all three golden eclipse notches to the top pointers.</p>`;
        }
        return `<p class="j-date">Huế Imperial Observatory, Autumn Equinox 1889</p>
          <p>The octagonal astrolabe chest preserves the Golden Astrolabe Core of Khâm Thiên Giám. Unlock the right planetary orrery with the Celestial Key and align the four wandering stars to the 1889 Eclipse Chart:</p>
          <p class="j-poem">☿ Mercury → XII &nbsp;·&nbsp; ♀ Venus → II<br/>♂ Mars → IV &nbsp;·&nbsp; ♃ Jupiter → VIII</p>
          <p>When the upper armillary tray opens, claim the <em>Celestial Eyepiece</em> and <em>Plumb-Bob Weight</em>. Through the eyepiece, read the Imperial Citadel's meridian latitude on the left face (<strong>16° N</strong>) and calibrate the brass quadrant with its vernier knobs.</p>`;
      },
      toasts: {
        lotusSolved: "Eclipse gears aligned! The octagonal base drawer slides open!",
        pickupKey: "Collected Celestial Key & Royal Star Chart (press J to read).",
        dialUnlocked: "Clasp released! The Concentric Planetary Orrery gleams open.",
        dialSolved: "Planetary conjunction complete! The Armillary Dome Tray unlocks!",
        pickupLens: "Collected Celestial Eyepiece — toggle star-chart vision with L!",
        pickupWeights: "Collected Meridian Plumb-Bob Weight — calibrate the Left Brass Quadrant!",
        scaleSolved: "Meridian locked at 16° N (Huế Citadel)! The octagonal equatorial doors part!",
        vaultSolved: "The octagonal dome petals split open — behold the Golden Astrolabe Core!"
      },
      completion: {
        title: "Golden Imperial Astrolabe Core — Tinh Cầu Hoàng Triều",
        date: "Huế · 1889 — Royal Observatory Archive",
        quote: "\"When gears mesh in silence, planets find their station, and the plumb-bob rests true at 16° North, the heavens surrender their measure.\"",
        nextChapter: "ch3"
      },
      hints: [
        [
          "Inspect the Front Face: three interlocking brass gears mesh together. Turning one gear counter-rotates its neighbor.",
          "Click Gear A (left) to turn A +60° and B -60°; Gear B turns B +60° and C -60°; Gear C turns C +60° and A -60°. Point all 3 gold notches straight up.",
          "Zoom to the Front Gears: click Left Gear (A) twice, then click Center Gear (B) once to align all 3 notches to 12 o'clock."
        ],
        [
          "The octagonal drawer beneath the gear train slid open! Look inside.",
          "Collect the Celestial Key and Royal Star Chart from the open front drawer.",
          "Zoom to the Front Gears and click the Celestial Key inside the open drawer."
        ],
        [
          "Orbit to the Right Face to find the locked brass planetary clasp.",
          "Select the Celestial Key in your inventory bar, then click the center keyhole on the Right Face.",
          "Zoom to the Right Face, click Celestial Key in your inventory bar, then click the center brass lock."
        ],
        [
          "Align the 4 glowing planetary beads on the concentric orrery to match the engraved target rings (and your Star Chart, J).",
          "Click each orbital ring to step its planet by 60°: Mercury → XII, Venus → II, Mars → IV, Jupiter → VIII.",
          "Click Mercury (innermost) to 12 o'clock, Venus to 2 o'clock, Mars to 4 o'clock, and Jupiter (outermost) to 8 o'clock."
        ],
        [
          "The Top Armillary Dome Tray is open! Orbit up to collect your instruments.",
          "Pick up both the Celestial Eyepiece (Lens) and the Meridian Plumb-Bob Weight.",
          "Zoom to Top Compartment and click both the sapphire Celestial Eyepiece and the brass Plumb-Bob Weight."
        ],
        [
          "The Left Face holds a tilting Meridian Brass Quadrant. Toggle the Celestial Eyepiece (L) to read the hidden latitude.",
          "Through the Celestial Eyepiece (L), glowing constellations reveal 16° N (Huế Citadel). Use the +5° / +1° / -1° brass vernier knobs.",
          "Zoom to the Left Quadrant: click the +5° brass knob twice (6° → 16° N) to lock the swinging plumb-bob!"
        ],
        [
          "The octagonal equatorial doors have parted! Inside sits the Celestial Core with 4 constellation rings.",
          "Use the Celestial Eyepiece (L) to inspect the 4 constellation sequence (I → IV).",
          "Zoom to Interior Core and set the 4 constellation dials Left to Right to: ☉ SOL · ☽ LUNA · ✧ DRACO · ✦ PHOENIX."
        ],
        [
          "The Golden Imperial Astrolabe Core floats luminous inside the split octagonal dome.",
          "Click the glowing Golden Astrolabe Core to unlock Chapter III!",
          "Click the spinning Golden Astrolabe Core."
        ]
      ]
    },

    ch3: {
      id: "ch3",
      roman: "III",
      title: "The Alchemist's Jade Vault",
      subtitle: "Bảo Tháp Ngọc Luyện Đan",
      era: "Thăng Long · 1742",
      tagline: "Two-tier jade pagoda, 3×3 sliding dragon tiles, smoking censer & alchemy crucible.",
      badgeColor: "#48bb78",
      accentHex: 0x5eeea8,
      lensLabel: "KÍNH NGỌC UV · UV JADE LENS ACTIVE",
      lensBtnName: "UV Jade Lens",
      keyLightColor: 0xffd28e,
      rimLightColor: 0x45d4a0,
      bgHex: 0x060f0c,
      palette: {
        shell: "jade",
        trim: "ebony",
        accent: "cinnabar",
        metal: "brass",
        relic: "dragonJade",
        velvet: 0x103628
      },
      views: {
        inlay:    { label: "Front — 3×3 Sliding Jade Tile Seal",      pos: [0.0, 0.94, 2.48],   target: [0.0, 0.90, 0.78] },
        elements: { label: "Right — Brass Incense Censer & Vents",    pos: [3.05, 1.56, 0.08],  target: [1.18, 1.52, 0.0] },
        top:      { label: "Top — Pagoda Roof Apothecary Chamber",    pos: [0.05, 4.42, 1.62],  target: [0.0, 2.78, 0.0] },
        scale:    { label: "Left — Five-Element Alchemy Crucible",    pos: [-3.02, 1.52, 0.08], target: [-1.15, 1.46, 0.0] },
        vault:    { label: "Interior — Cinnabar Dragon Reliquary",    pos: [0.0, 1.88, 2.42],   target: [0.0, 1.48, 0.05] }
      },
      hotspots: [
        { id: "inlay",    label: "3×3 Sliding Jade Tiles",       pos: [0, 0.92, 1.06] },
        { id: "elements", label: "Hanging Brass Incense Censer", pos: [1.46, 1.54, 0] },
        { id: "scale",    label: "Alchemy Crucible Brazier",     pos: [-1.42, 1.48, 0] },
        { id: "top",      label: "Pagoda Roof Chamber",          pos: [0, 3.32, 0.14], initiallyHidden: true },
        { id: "vault",    label: "Dragon Jade Reliquary",        pos: [0, 1.56, 0.80], initiallyHidden: true }
      ],
      items: {
        key: { name: "Flint Striker",   sub: "Đá Lửa Luyện Đan", icon: "🔥" },
        e1:  { name: "Cinnabar Vial",   sub: "Châu Sa (Red)",    icon: "🧪", elixirColor: 0xe64533 },
        e2:  { name: "Quicksilver Vial",sub: "Thủy Ngân (Silver)",icon: "⚗️", elixirColor: 0x9fd4ff },
        e3:  { name: "Verdigris Vial",  sub: "Thanh Đồng (Jade)", icon: "🌿", elixirColor: 0x3ce096 }
      },
      weightIds: ["e1", "e2", "e3"],
      elixirOrder: ["e1", "e2", "e3"],
      initialState: () => ({
        jadeTiles: [1, 3, 5, 4, 2, 0, 7, 8, 6], // 5 crisp slides to [1,2,3,4,5,6,7,8,0]
        lotusSolved: false, // 3x3 jade tile seal solved
        hasKey: false,      // has Flint Striker
        hasJournal: false,
        dialUnlocked: false,// incense censer ignited with flint
        ventRings: [1, 2, 3], // 3 brass smoke vent rings -> target [0,0,0]
        dialSolved: false,  // incense smoke reveals cinnabar formula
        hasLens: false,
        hasWeights: false,  // has 3 alchemy elixir vials
        lensActive: false,
        cruciblePours: [],  // target ["e1", "e2", "e3"]
        scaleSolved: false, // crucible transmuted to golden jade
        tumblerIndices: [2, 0, 1], // 3 cinnabar tri-lock wheels -> target [0,1,2]
        vaultSolved: false
      }),
      tumblers: [
        { sym: "❖", label: "ĐAN" },
        { sym: "✧", label: "PHƯỢNG" },
        { sym: "🐉", label: "LONG" }
      ],
      hiddenInkFront: {
        title: "CỬU LONG · TRI-LOCK SEAL",
        lines: ["I · ĐAN", "II · PHƯỢNG", "III · LONG"]
      },
      hiddenInkLeft: {
        roman: "I→II→III",
        sub: "CINNABAR · QUICKSILVER · VERDIGRIS"
      },
      journalTitle: "Alchemist's Formula Scroll — Đan Kinh Thăng Long",
      journalHtml: (s) => {
        if (!s.hasJournal) {
          return `<p class="j-date">Thăng Long Apothecary, 1742</p>
            <p>Assemble the carved 3×3 Jade Dragon Tile Seal on the front of the pagoda reliquary (I through VIII in order, empty slot at bottom-right) to release the lotus drawer.</p>`;
        }
        return `<p class="j-date">Thăng Long, Year of the Water Dog (1742)</p>
          <p>Strike the hanging brass incense censer on the right eave with your <em>Flint Striker</em>, then align its three brass smoke vents so sacred smoke rises across the pagoda eaves.</p>
          <p class="j-poem">"First Crimson Cinnabar ignites the bowl,<br/>Second Silver Quicksilver binds the heat,<br/>Third Emerald Verdigris crowns the Jade."</p>
          <p>Gather the <em>UV Jade Lens</em> and three Elixir Vials from the upper roof chamber, pour them into the Left Alchemy Crucible in exact order, and unlock the Cinnabar Tri-Lock Wheel guarding the Immortal Dragon Jade.</p>`;
      },
      toasts: {
        lotusSolved: "Jade Dragon Seal complete! The carved lotus drawer slides out!",
        pickupKey: "Collected Flint Striker & Alchemist's Formula Scroll (press J).",
        dialUnlocked: "Sparks fly! Embers glow inside the hanging Brass Incense Censer!",
        dialSolved: "Luminous smoke curls onto the eaves, revealing the Crucible Formula & unlocking the Roof Chamber!",
        pickupLens: "Collected UV Jade Lens — toggle alchemy vision with L!",
        pickupWeights: "Collected 3 Alchemy Elixir Vials (Cinnabar, Quicksilver, Verdigris).",
        scaleSolved: "Golden Jade Transmutation complete! The vermilion pagoda doors part wide!",
        vaultSolved: "The Cinnabar Reliquary opens — behold the Immortal Dragon Jade!"
      },
      completion: {
        title: "The Immortal Dragon Jade — Ngọc Rồng Bất Tử",
        date: "Thăng Long · 1742 — Grand Alchemist's Seal",
        quote: "\"Stone becomes flame, flame becomes smoke, and smoke reveals the jade heart within. All three vaults of the Curator's Anthology stand open.\"",
        nextChapter: null
      },
      hints: [
        [
          "On the front pagoda facade sits a 3×3 carved Jade Tile Seal with one empty slot.",
          "Click any jade tile adjacent to the empty slot to slide it until tiles I–VIII read left-to-right, top-to-bottom (empty at bottom-right).",
          "Zoom to the Front Tiles and click in order: tile V (5) → tile III (3) → tile II (2) → tile V (5) → tile VI (6)."
        ],
        [
          "The carved lotus drawer beneath the jade tiles slid open!",
          "Click the Flint Striker and Formula Scroll inside the open drawer.",
          "Zoom to the Front Tiles and click the Flint Striker inside the open drawer."
        ],
        [
          "Orbit to the Right Eave to find the hanging Brass Incense Censer.",
          "Select the Flint Striker in your inventory bar, then click the hanging brass censer bowl to ignite the embers.",
          "Zoom to the Right Censer, select Flint Striker in the bottom bar, and click the brass censer bowl."
        ],
        [
          "The embers are glowing! Now align the 3 brass smoke vent rings on the censer pillar so the incense smoke rises cleanly.",
          "Click each of the 3 brass vent rings until all three golden lotus notches align at the top.",
          "Zoom to the Right Censer and click each vent ring until its golden notch points straight up (0°)."
        ],
        [
          "The Pagoda Roof Chamber has unlocked! Orbit upward to inspect it.",
          "Collect the UV Jade Lens and the 3 Alchemy Elixir Vials from the roof chamber.",
          "Zoom to the Top Chamber and click the emerald UV Jade Lens and the 3 glowing Elixir Vials."
        ],
        [
          "On the Left Veranda sits the bubbling Bronze Alchemy Crucible. Check the smoke formula or UV Jade Lens (L) for pour order.",
          "Pour the 3 Elixir Vials into the crucible in exact transmutation order: Cinnabar → Quicksilver → Verdigris.",
          "Zoom to the Left Crucible: select and pour Cinnabar (Red), then Quicksilver (Silver), then Verdigris (Jade) into the bowl."
        ],
        [
          "The vermilion pagoda doors have parted! Inside sits the Cinnabar Reliquary with 3 Tri-Lock Wheels.",
          "Activate the UV Jade Lens (L) to reveal the 3 Guardian signs (I → III).",
          "Zoom to the Interior Reliquary and set the 3 Cinnabar Wheels Left to Right to: ❖ ĐAN · ✧ PHƯỢNG · 🐉 LONG."
        ],
        [
          "The Immortal Dragon Jade Relic awaits inside the open pagoda reliquary.",
          "Click the glowing Dragon Jade Relic to complete the Anthology!",
          "Click the luminous emerald Dragon Jade Relic."
        ]
      ]
    }
  };

  window.CabinetChapters = {
    ORDER: CHAPTER_ORDER,
    DATA: CHAPTERS,
    get(id) { return CHAPTERS[id] || CHAPTERS.ch1; }
  };
})();
