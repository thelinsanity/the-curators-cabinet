// The Curator's Cabinet — True AAA Asset Pipeline (Three.js 0.170 ESM + Poly Haven CC0 HDRI / PBR / glTF + Painted Art)
import * as THREE from "three";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { SSAOPass } from "three/addons/postprocessing/SSAOPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

// Expose THREE & addons globally for the modular game scripts
window.THREE = THREE;
window.THREE_ADDONS = {
  RGBELoader,
  GLTFLoader,
  EffectComposer,
  RenderPass,
  SSAOPass,
  UnrealBloomPass,
  OutputPass,
};

const PBR_SETS = ["rosewood", "walnut", "brass_metal", "jade_stone", "velvet", "plaster", "indigo_lacquer", "leather_blotter"];
const BAKED_GLBS = ["curator_study_shell", "cabinet_ch1_ornate_frame", "cabinet_ch2_crown_filigree", "cabinet_ch3_pagoda_eaves"];
const ART_LIST = {
  rainy_hanoi_window: "assets/art/rainy_hanoi_window.webp",
  vietnamese_scroll: "assets/art/vietnamese_scroll.webp",
  lotus_lacquer_inlay: "assets/art/lotus_lacquer_inlay.webp",
  apothecary_labels: "assets/art/apothecary_labels.webp",
};
const MODEL_LIST = [
  "desk_lamp_arm_01",
  "vintage_oil_lamp",
  "brass_candleholders",
  "magnifying_glass_01",
  "seadogs_compass",
  "vintage_pocket_watch",
  "chemistry_set",
  "wine_bottles_01",
  "antique_ceramic_vase_01",
  "brass_goblets",
  "wooden_bowl_01",
  "book_encyclopedia_set_01",
];

const texLoader = new THREE.TextureLoader();
const rgbeLoader = new RGBELoader();
const gltfLoader = new GLTFLoader();

const AAA = {
  hdriTexture: null,
  pbr: {},
  art: {},
  models: {},
  bakedGlbs: {},
  lightmapStudy: null,
  stats: {
    hdriLoaded: false,
    pbrSetsLoaded: 0,
    artLoaded: 0,
    modelsLoaded: 0,
    failed: [],
  },

  getPBR(name, repeatX = 1, repeatY = 1) {
    const base = this.pbr[name];
    if (!base) return null;
    const cloneTex = (t, isColor) => {
      if (!t) return null;
      const c = t.clone();
      c.wrapS = THREE.RepeatWrapping;
      c.wrapT = THREE.RepeatWrapping;
      c.repeat.set(repeatX, repeatY);
      c.anisotropy = 8;
      if (isColor) c.colorSpace = THREE.SRGBColorSpace;
      c.needsUpdate = true;
      return c;
    };
    return {
      map: cloneTex(base.diff, true),
      normalMap: cloneTex(base.nor, false),
      roughnessMap: cloneTex(base.rough, false),
      aoMap: cloneTex(base.ao, false),
    };
  },

  getArt(name) {
    const t = this.art[name];
    if (!t) return null;
    const c = t.clone();
    c.colorSpace = THREE.SRGBColorSpace;
    c.anisotropy = 8;
    c.needsUpdate = true;
    return c;
  },

  /**
   * Clone a preloaded Poly Haven glTF model, normalize scale, ground min.y cleanly to y=0,
   * center X/Z to 0, enable shadows, and optionally upgrade glass or metalness.
   */
  getBakedGLB(id) {
    const proto = this.bakedGlbs[id];
    if (!proto) return null;
    return proto.clone(true);
  },

  placeModel(id, opts = {}) {
    const proto = this.models[id];
    if (!proto) return null;

    const root = new THREE.Group();
    root.name = "aaa_model_" + id;
    const clone = proto.clone(true);

    // Apply local orientation first so laying-flat props (e.g. magnifying glass) ground accurately!
    if (opts.localRotX) clone.rotation.x = opts.localRotX;
    if (opts.localRotY) clone.rotation.y = opts.localRotY;
    if (opts.localRotZ) clone.rotation.z = opts.localRotZ;
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    let scale = 1;
    if (opts.targetHeight && size.y > 1e-5) {
      scale = opts.targetHeight / size.y;
    } else if (opts.targetMaxDim) {
      const maxD = Math.max(size.x, size.y, size.z);
      if (maxD > 1e-5) scale = opts.targetMaxDim / maxD;
    } else if (opts.scale) {
      scale = opts.scale;
    }

    clone.scale.setScalar(scale);
    clone.position.set(
      -center.x * scale,
      -box.min.y * scale,
      -center.z * scale
    );

    const glassColors = opts.glassPalette || null;
    let meshIdx = 0;

    clone.traverse((node) => {
      if (!node.isMesh) return;
      node.castShadow = opts.castShadow !== false;
      node.receiveShadow = opts.receiveShadow !== false;

      // Clone material so per-instance tweaks don't leak across chapters
      if (node.material) {
        const mats = Array.isArray(node.material) ? node.material : [node.material];
        const newMats = mats.map((m) => {
          const matName = ((m.name || "") + " " + (node.name || "")).toLowerCase();
          const isOpaquePart = /handle|frame|rim|metal|wood|brass|ring|base|stand|cork|lid|dropper|label|clamp|burner|seal/.test(matName) && !/content|liquid|lens/.test(matName);
          const isGlassLike =
            !isOpaquePart && (
              opts.forceGlass ||
              /lens|bottle|flask|beaker|jar|vial|chimney|globe|liquid/.test(matName) ||
              (/glass/.test((m.name || "").toLowerCase())) ||
              (m.transparent && m.opacity < 0.92)
            );

          if (opts.glassOverride && isGlassLike) {
            const tint = glassColors
              ? glassColors[meshIdx % glassColors.length]
              : (opts.glassTint || 0x1e8f64);
            meshIdx++;
            if (opts.antiqueGlass) {
              const nm = ((node.name || "") + " " + (m.name || "")).toLowerCase();
              if (/cork|lid|dropper|label|clamp|stand|burner|seal/.test(nm) && !/content/.test(nm)) {
                const keep = m.clone();
                keep.envMapIntensity = 0.8;
                return keep;
              }
              const isLiquid = /content|wine|liquid/.test(nm);
              return new THREE.MeshPhysicalMaterial({
                color: new THREE.Color(tint).multiplyScalar(isLiquid ? 0.72 : 0.85),
                emissive: new THREE.Color(0x000000),
                emissiveIntensity: 0.0,
                attenuationColor: new THREE.Color(tint),
                attenuationDistance: isLiquid ? 0.14 : 0.28,
                transmission: 0.0,
                thickness: isLiquid ? 0.22 : 0.14,
                ior: 1.52,
                roughness: 0.09,
                metalness: 0.04,
                clearcoat: 0.85,
                clearcoatRoughness: 0.08,
                envMapIntensity: 1.35,
                transparent: true,
                opacity: 0.88,
              });
            }
            return new THREE.MeshPhysicalMaterial({
              color: new THREE.Color(tint),
              emissive: new THREE.Color(tint).multiplyScalar(0.14),
              ior: 1.52,
              roughness: 0.07,
              metalness: 0.08,
              clearcoat: 1.0,
              clearcoatRoughness: 0.04,
              reflectivity: 0.95,
              envMapIntensity: 1.55,
              transparent: true,
              opacity: opts.glassOpacity !== undefined ? opts.glassOpacity : 0.78,
            });
          }

          const cm = m.clone();
          if (opts.envMapIntensity !== undefined && "envMapIntensity" in cm) {
            cm.envMapIntensity = opts.envMapIntensity;
          } else if ("envMapIntensity" in cm) {
            cm.envMapIntensity = 1.25;
          }
          if (opts.tint && cm.color) {
            cm.color.multiply(new THREE.Color(opts.tint));
          }
          if (opts.emissiveBulb && /bulb|filament|lamp_glass|shade_inner|flame|wick/.test(matName)) {
            cm.emissive = new THREE.Color(0xffcf7a);
            cm.emissiveIntensity = 1.8;
          }
          return cm;
        });
        node.material = Array.isArray(node.material) ? newMats : newMats[0];
      }
    });

    root.add(clone);
    root.position.set(opts.x || 0, opts.y || 0, opts.z || 0);
    if (opts.rotY) root.rotation.y = opts.rotY;
    if (opts.rotX) root.rotation.x = opts.rotX;
    if (opts.rotZ) root.rotation.z = opts.rotZ;
    return root;
  },
};

window.AAA_ASSETS = AAA;

function setLoadingStatus(pct, text) {
  const fill = document.getElementById("aaa-load-fill");
  const msg = document.getElementById("aaa-load-msg");
  if (fill) fill.style.width = Math.min(100, Math.round(pct)) + "%";
  if (msg && text) msg.textContent = text;
}

function loadTextureSafe(url, isColor = false) {
  return new Promise((resolve) => {
    texLoader.load(
      url,
      (tex) => {
        if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        resolve(tex);
      },
      undefined,
      () => {
        AAA.stats.failed.push(url);
        resolve(null);
      }
    );
  });
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.async = false;
    s.onload = () => resolve();
    s.onerror = (e) => reject(new Error("Failed to load script " + src));
    document.body.appendChild(s);
  });
}

async function preloadAll() {
  const totalTasks = 2 + PBR_SETS.length + Object.keys(ART_LIST).length + MODEL_LIST.length + BAKED_GLBS.length;
  let done = 0;
  const tick = (label) => {
    done++;
    setLoadingStatus((done / totalTasks) * 90, label);
  };

  // 1. HDRI
  const hdriPromise = new Promise((resolve) => {
    rgbeLoader.load(
      "assets/hdri/brown_photostudio_02_1k.hdr",
      (tex) => {
        tex.mapping = THREE.EquirectangularReflectionMapping;
        // Clamp HDRI peak luminance to <= 3.0 so env reflections never produce nuclear hotspots
        try {
          const d = tex.image && tex.image.data;
          if (d) {
            const half = tex.type === THREE.HalfFloatType;
            const rd = (v) => (half ? THREE.DataUtils.fromHalfFloat(v) : v);
            const wr = (v) => (half ? THREE.DataUtils.toHalfFloat(v) : v);
            let clamped = 0;
            for (let i = 0; i < d.length; i += 4) {
              const r = rd(d[i]), g = rd(d[i + 1]), b = rd(d[i + 2]);
              const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
              if (lum > 3.0) {
                const k = 3.0 / lum;
                d[i] = wr(r * k); d[i + 1] = wr(g * k); d[i + 2] = wr(b * k);
                clamped++;
              }
            }
            tex.needsUpdate = true;
            AAA.stats.hdriClampedTexels = clamped;
          }
        } catch (e) { console.warn("HDRI clamp skipped", e); }
        AAA.hdriTexture = tex;
        AAA.stats.hdriLoaded = true;
        tick("Warm study HDRI loaded");
        resolve();
      },
      undefined,
      () => {
        AAA.stats.failed.push("assets/hdri/brown_photostudio_02_1k.hdr");
        tick("HDRI fallback");
        resolve();
      }
    );
  });

  // 2. PBR texture sets
  const pbrPromises = PBR_SETS.map(async (name) => {
    const [diff, nor, rough, ao] = await Promise.all([
      loadTextureSafe(`assets/textures/${name}/diff.webp`, true),
      loadTextureSafe(`assets/textures/${name}/nor.webp`, false),
      loadTextureSafe(`assets/textures/${name}/rough.webp`, false),
      loadTextureSafe(`assets/textures/${name}/ao.webp`, false),
    ]);
    AAA.pbr[name] = { diff, nor, rough, ao };
    if (diff) AAA.stats.pbrSetsLoaded++;
    tick(`Material: ${name}`);
  });

  // 3. Painted Vietnamese artworks
  const artPromises = Object.entries(ART_LIST).map(async ([k, url]) => {
    const tex = await loadTextureSafe(url, true);
    if (tex) {
      AAA.art[k] = tex;
      AAA.stats.artLoaded++;
    }
    tick(`Artwork: ${k}`);
  });

  // 4. Poly Haven CC0 glTF 3D models
  const modelPromises = MODEL_LIST.map((id) => new Promise((resolve) => {
    const url = `assets/models/${id}/${id}_1k.gltf`;
    gltfLoader.load(
      url,
      (gltf) => {
        AAA.models[id] = gltf.scene;
        AAA.stats.modelsLoaded++;
        tick(`Artifact: ${id}`);
        resolve();
      },
      undefined,
      () => {
        AAA.stats.failed.push(url);
        tick(`Skip: ${id}`);
        resolve();
      }
    );
  }));

  // 5. Blender Cycles 2K Study GI Lightmap + Sculpted Architectural GLBs
  const lmPromise = loadTextureSafe("assets/lightmaps/study_gi_2k.webp", true).then((tex) => {
    if (tex) {
      tex.flipY = false;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      AAA.lightmapStudy = tex;
    }
    tick("Cycles GI lightmap");
  });

  const bakedGlbPromises = BAKED_GLBS.map((id) => new Promise((resolve) => {
    const url = `assets/models/${id}.glb`;
    gltfLoader.load(
      url,
      (gltf) => {
        AAA.bakedGlbs[id] = gltf.scene;
        AAA.stats.modelsLoaded++;
        tick(`Architecture: ${id}`);
        resolve();
      },
      undefined,
      () => {
        AAA.stats.failed.push(url);
        tick(`Skip: ${id}`);
        resolve();
      }
    );
  }));

  await Promise.all([hdriPromise, lmPromise, ...pbrPromises, ...artPromises, ...modelPromises, ...bakedGlbPromises]);
  setLoadingStatus(95, "Assembling Curator's Study...");

  // Load classic game scripts in exact dependency order
  const scripts = [
    "js/cg-bridge.js",
    "js/chapters.js",
    "js/audio.js",
    "js/textures.js",
    "js/cabinet.js",
    "js/cabinet-ch23.js",
    "js/game.js",
  ];
  for (const sc of scripts) {
    await loadScript(sc);
  }

  setLoadingStatus(100, "Ready");
  const overlay = document.getElementById("aaa-loading");
  if (overlay) {
    overlay.classList.add("fade-out");
    setTimeout(() => overlay.remove(), 420);
  }
  return AAA;
}

window.AAA_READY = preloadAll();
