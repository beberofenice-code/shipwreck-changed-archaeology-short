// Modular 3D set builders for "The Shipwreck That Changed Archaeology" (Antikythera, 1900).
// 7 custom stylized-realism 3D sets paired with Hybrid 2.5D inverted-hull HeroRig25D characters,
// procedural Canvas2D PBR textures, toothed interlocking bronze gears, and readable diegetic props.
import * as THREE from "three";
import { NOINK } from "./ink";
import { HeroRig25D } from "./rig25d";
import {
  addPainterlyTrees,
  addWetLightStreak,
  buildDeskFlipCalendar,
  buildRainStreaks,
  buildStylizedClouds,
  RainHandle,
} from "./env_props";
import type { SetId } from "./story";

// ---------------- Procedural Canvas2D Texture Helpers ----------------

function makeWoodTex(base = "#5d3b22", grain = "#3c2312", plankCount = 8): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = base;
  g.fillRect(0, 0, 512, 512);
  const ph = 512 / plankCount;
  for (let i = 0; i < plankCount; i++) {
    const y = i * ph;
    g.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.06)";
    g.fillRect(0, y, 512, ph);
    g.strokeStyle = grain;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(512, y);
    g.stroke();
    g.lineWidth = 1.2;
    g.strokeStyle = "rgba(28,14,6,0.25)";
    for (let k = 0; k < 5; k++) {
      const gy = y + 8 + (k * (ph - 16)) / 5;
      g.beginPath();
      g.moveTo(0, gy);
      g.bezierCurveTo(170, gy + ((i + k) % 2 ? 4 : -4), 340, gy + ((i + k) % 2 ? -3 : 3), 512, gy);
      g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeSeaTex(dark = "#102338", crest = "#5d84a6", stormy = true): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = dark;
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 60; i++) {
    const y = (i * 512) / 60;
    const gr = g.createLinearGradient(0, y, 0, y + 18);
    gr.addColorStop(0, "rgba(0,0,0,0)");
    gr.addColorStop(0.5, stormy ? "rgba(180,210,235,0.22)" : "rgba(145,230,255,0.28)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr;
    g.fillRect(0, y, 512, 18);
  }
  g.strokeStyle = crest;
  g.lineWidth = stormy ? 2.4 : 1.6;
  for (let i = 0; i < 42; i++) {
    const x = (i * 97) % 512;
    const y = (i * 53) % 512;
    g.beginPath();
    g.moveTo(x - 36, y);
    g.quadraticCurveTo(x, y - 6, x + 36, y);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

function makeSandTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#2b4252";
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 32; i++) {
    const y = i * 16;
    const gr = g.createLinearGradient(0, y, 0, y + 16);
    gr.addColorStop(0, "rgba(16,30,44,0.45)");
    gr.addColorStop(0.5, "rgba(110,160,185,0.22)");
    gr.addColorStop(1, "rgba(16,30,44,0.45)");
    g.fillStyle = gr;
    g.fillRect(0, y, 512, 16);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

function makeGlassStreakTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "rgba(85, 130, 175, 0.22)";
  g.fillRect(0, 0, 512, 256);
  g.save();
  g.translate(120, -40);
  g.rotate(0.48);
  g.fillStyle = "rgba(220, 240, 255, 0.44)";
  g.fillRect(0, 0, 44, 420);
  g.fillStyle = "rgba(220, 240, 255, 0.22)";
  g.fillRect(62, 0, 18, 420);
  g.fillRect(210, 0, 32, 420);
  g.restore();
  // Rain beads on glass
  for (let i = 0; i < 120; i++) {
    const x = (i * 83 + 17) % 512;
    const y = (i * 59 + 11) % 256;
    g.fillStyle = "rgba(230,245,255,0.45)";
    g.beginPath();
    g.ellipse(x, y, 2.2, 4.5, 0.15, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCrateLabelTex(line1: string, line2: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#e8dcc4";
  g.fillRect(0, 0, 512, 256);
  g.strokeStyle = "#2b211a";
  g.lineWidth = 10;
  g.strokeRect(14, 14, 484, 228);
  g.fillStyle = "#1c1816";
  g.font = "900 54px 'DejaVu Sans', Arial, sans-serif";
  g.textAlign = "center";
  g.fillText(line1, 256, 118);
  g.fillStyle = "#9c2824";
  g.font = "800 38px 'DejaVu Sans', Arial, sans-serif";
  g.fillText(line2, 256, 186);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeAntikytheraDialTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1024;
  const g = c.getContext("2d")!;
  // Corroded bronze & patina background
  const bg = g.createRadialGradient(512, 512, 60, 512, 512, 512);
  bg.addColorStop(0, "#755930");
  bg.addColorStop(0.55, "#4f4b32");
  bg.addColorStop(0.85, "#2f4d40");
  bg.addColorStop(1, "#1e322a");
  g.fillStyle = bg;
  g.fillRect(0, 0, 1024, 1024);

  // Concentric engraved brass rings
  const rings = [470, 415, 345, 270, 190, 108];
  for (const r of rings) {
    g.strokeStyle = "#f2c66d";
    g.lineWidth = r === 470 || r === 345 ? 8 : 4;
    g.beginPath();
    g.arc(512, 512, r, 0, Math.PI * 2);
    g.stroke();
  }

  // Degree tick marks
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const r0 = i % 6 === 0 ? 415 : 440;
    g.strokeStyle = i % 6 === 0 ? "#ffe39c" : "#c9a252";
    g.lineWidth = i % 6 === 0 ? 5 : 2.5;
    g.beginPath();
    g.moveTo(512 + Math.cos(a) * r0, 512 + Math.sin(a) * r0);
    g.lineTo(512 + Math.cos(a) * 470, 512 + Math.sin(a) * 470);
    g.stroke();
  }

  // Greek astronomical inscriptions around the zodiac ring
  const labels = ["ΚΡΙΟΣ", "ΤΑΥΡΟΣ", "ΔΙΔΥΜΟΙ", "ΚΑΡΚΙΝΟΣ", "ΛΕΩΝ", "ΠΑΡΘΕΝΟΣ", "ΖΥΓΟΣ", "ΣΚΟΡΠΙΟΣ", "ΤΟΞΟΤΗΣ", "ΑΙΓΟΚΕΡΩΣ", "ΥΔΡΟΧΟΟΣ", "ΙΧΘΥΕΣ"];
  g.fillStyle = "#ffe8a6";
  g.font = "900 26px 'DejaVu Serif', Georgia, serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  labels.forEach((lbl, idx) => {
    const a = (idx / 12) * Math.PI * 2 - Math.PI / 2;
    g.save();
    g.translate(512 + Math.cos(a) * 380, 512 + Math.sin(a) * 380);
    g.rotate(a + Math.PI / 2);
    g.fillText(lbl, 0, 0);
    g.restore();
  });

  // Inner calendar spiral inscription
  g.fillStyle = "#f7d588";
  g.font = "800 32px 'DejaVu Serif', Georgia, serif";
  g.fillText("ΗΛΙΟΣ • ΣΕΛΗΝΗ", 512, 295);
  g.fillText("ΟΛΥΜΠΙΑ  100 BC", 512, 735);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ---------------- Precision Toothed Bronze Gear Builder ----------------

function makeBronzeGear(opts: {
  radius: number;
  teeth: number;
  thickness: number;
  color?: string;
  emissive?: string;
  emissiveIntensity?: number;
  spokes?: number;
}): THREE.Group {
  const {
    radius,
    teeth,
    thickness,
    color = "#d49b42",
    emissive = "#8c5210",
    emissiveIntensity = 0.25,
    spokes = 4,
  } = opts;
  const grp = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color,
    metalness: 0.82,
    roughness: 0.28,
    emissive,
    emissiveIntensity,
  });

  // Outer toothed rim
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.86, radius * 0.14, 10, Math.max(24, teeth * 2)), mat);
  rim.scale.set(1, 1, thickness / (radius * 0.28));
  rim.castShadow = true;
  grp.add(rim);

  // Inner hub
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.24, radius * 0.24, thickness * 1.35, 18), mat);
  hub.rotation.x = Math.PI / 2;
  grp.add(hub);

  // Spokes
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    const sp = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.13, radius * 1.65, thickness * 0.72), mat);
    sp.rotation.z = a;
    grp.add(sp);
  }

  // Gear teeth around perimeter
  const toothW = (Math.PI * 2 * radius) / (teeth * 2.2);
  const toothH = Math.max(0.035, radius * 0.16);
  const toothGeo = new THREE.BoxGeometry(toothW, toothH, thickness * 0.92);
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const t = new THREE.Mesh(toothGeo, mat);
    t.position.set(Math.cos(a) * (radius + toothH * 0.28), Math.sin(a) * (radius + toothH * 0.28), 0);
    t.rotation.z = a - Math.PI / 2;
    grp.add(t);
  }
  return grp;
}

// ---------------- Shared Prop Builders ----------------

function buildAmphora(color = "#9c5d3f"): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.78 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), mat);
  body.scale.set(0.85, 1.55, 0.85);
  body.position.y = 0.42;
  body.castShadow = true;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.26, 12), mat);
  neck.position.y = 0.82;
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.025, 8, 14), mat);
  lip.rotation.x = Math.PI / 2;
  lip.position.y = 0.94;
  for (const s of [-1, 1]) {
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 6, 12, Math.PI), mat);
    h.position.set(s * 0.11, 0.72, 0);
    h.rotation.z = s * -Math.PI * 0.5;
    g.add(h);
  }
  g.add(body, neck, lip);
  return g;
}

function buildGreenRockLump(scale = 1.0): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: "#3f6b56",
    roughness: 0.88,
    metalness: 0.14,
  });
  const main = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 1), mat);
  main.scale.set(1.22, 0.72, 0.95);
  main.castShadow = true;
  main.receiveShadow = true;
  const bump1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), mat);
  bump1.position.set(0.14, 0.05, 0.06);
  const bump2 = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.13, 0),
    new THREE.MeshStandardMaterial({ color: "#567d64", roughness: 0.92 })
  );
  bump2.position.set(-0.12, -0.02, -0.06);
  // Subtle bronze fleck peeking out
  const fleck = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.04, 0.05),
    new THREE.MeshStandardMaterial({ color: "#b8873c", metalness: 0.75, roughness: 0.35 })
  );
  fleck.position.set(0.05, 0.14, 0.12);
  fleck.rotation.set(0.3, 0.5, 0.2);
  g.add(main, bump1, bump2, fleck);
  g.scale.setScalar(scale);
  return g;
}

function buildMarbleBust(scale = 1.0): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: "#ebe6dc", roughness: 0.55 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.20, 0.14, 14), mat);
  base.position.y = 0.07;
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.22), mat);
  chest.position.y = 0.32;
  chest.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), mat);
  head.scale.set(0.88, 1.12, 0.94);
  head.position.y = 0.64;
  head.castShadow = true;
  g.add(base, chest, head);
  g.scale.setScalar(scale);
  return g;
}

// ---------------- Exported BuiltSets Type ----------------

export type BuiltSets = {
  groups: Record<SetId, THREE.Group>;
  dyn: {
    // Shot 1: storm_boat
    stormBoat: THREE.Group;
    stormWheel: THREE.Group;
    captain: HeroRig25D;
    rain: RainHandle;
    // Shot 2: seabed_wreck
    diver: HeroRig25D;
    bubbles: THREE.InstancedMesh;
    bubbleSeeds: { x: number; y: number; z: number; spd: number; s: number }[];
    // Shot 3: deck_haul
    deckBoat: THREE.Group;
    deckDiver1: HeroRig25D;
    deckDiver2: HeroRig25D;
    // Shot 4: museum_storage
    curator: HeroRig25D;
    // Shot 5: museum_lab
    archaeologist: HeroRig25D;
    rockLeft: THREE.Group;
    rockRight: THREE.Group;
    labInnerGears: THREE.Group;
    // Shot 6: gear_mechanism
    mechRoot: THREE.Group;
    mechGears: { mesh: THREE.Object3D; speed: number }[];
    mechHand1: THREE.Object3D;
    mechHand2: THREE.Object3D;
    // Shot 7: cosmos_reveal
    cosmosGears: { mesh: THREE.Object3D; speed: number }[];
    cosmosRings: THREE.Group;
    planetsGrp: THREE.Group;
    cosmosHero: HeroRig25D;
  };
};

// ---------------- Main Builder ----------------

export function buildAllSets(root: THREE.Object3D): BuiltSets {
  const groups = {} as Record<SetId, THREE.Group>;
  const woodTex = makeWoodTex("#6a4226", "#3d2211", 8);
  const darkWoodTex = makeWoodTex("#3f2818", "#24140a", 6);
  const deckWoodTex = makeWoodTex("#8a5f38", "#54361c", 10);

  // =========================================================================
  // 1) STORM_BOAT (Shot 1: rain_overcast — Greek sponge-diving boat in 1900 storm)
  // =========================================================================
  const gStorm = new THREE.Group();
  root.add(gStorm);
  groups.storm_boat = gStorm;

  const stormSea = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 240),
    new THREE.MeshStandardMaterial({
      map: makeSeaTex("#12263b", "#6e92b5", true),
      roughness: 0.24,
      metalness: 0.15,
    })
  );
  stormSea.rotation.x = -Math.PI / 2;
  stormSea.position.y = -0.05;
  stormSea.receiveShadow = true;
  stormSea.layers.set(NOINK);
  gStorm.add(stormSea);

  // Antikythera island rocky cliff in stormy distance
  const islandMat = new THREE.MeshStandardMaterial({ color: "#2b3745", roughness: 0.92 });
  const cliff1 = new THREE.Mesh(new THREE.ConeGeometry(16, 18, 7), islandMat);
  cliff1.position.set(14, 7.5, -42);
  const cliff2 = new THREE.Mesh(new THREE.ConeGeometry(22, 13, 8), islandMat);
  cliff2.position.set(-18, 5.2, -52);
  gStorm.add(cliff1, cliff2);
  gStorm.add(buildStylizedClouds("rain_overcast", [[-18, 18, -58, 4.4], [18, 21, -64, 4.8], [0, 24, -76, 5.4]]));

  // Greek wooden kaiki boat group (pitches/rolls in animateProps)
  const stormBoat = new THREE.Group();
  gStorm.add(stormBoat);

  const hullMat = new THREE.MeshStandardMaterial({ color: "#1d4e89", roughness: 0.36, metalness: 0.12 });
  const trimMat = new THREE.MeshStandardMaterial({ color: "#e8ecef", roughness: 0.45 });
  const deckMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.72 });

  const hullBody = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.25, 7.6), hullMat);
  hullBody.position.set(0, 0.38, 0.2);
  hullBody.castShadow = true;
  hullBody.receiveShadow = true;
  const hullStripe = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.22, 7.66), trimMat);
  hullStripe.position.set(0, 0.82, 0.2);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.65, 2.6, 4), hullMat);
  bow.rotation.set(Math.PI / 2, Math.PI / 4, 0);
  bow.position.set(0, 0.42, 5.25);
  const deckSurf = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.12, 7.4), deckMat);
  deckSurf.position.set(0, 1.02, 0.2);
  deckSurf.receiveShadow = true;
  stormBoat.add(hullBody, hullStripe, bow, deckSurf);

  // Wheelhouse cabin (open front window with reflective glass so captain pops cleanly!)
  const cabMat = new THREE.MeshStandardMaterial({ color: "#d6d9de", roughness: 0.52 });
  const cabBack = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.95, 0.16), cabMat);
  cabBack.position.set(0, 2.02, -1.55);
  const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.16, 2.35), new THREE.MeshStandardMaterial({ color: "#2c3d52", roughness: 0.45 }));
  cabRoof.position.set(0, 3.02, -0.52);
  cabRoof.castShadow = true;
  const cabLowerFront = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.85, 0.16), cabMat);
  cabLowerFront.position.set(0, 1.46, 0.55);
  const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 0.16), cabMat);
  pillarL.position.set(-1.08, 2.42, 0.55);
  const pillarR = pillarL.clone();
  pillarR.position.x = 1.08;
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.95, 2.1), cabMat);
  sideL.position.set(-1.08, 2.02, -0.5);
  const sideR = sideL.clone();
  sideR.position.x = 1.08;
  stormBoat.add(cabBack, cabRoof, cabLowerFront, pillarL, pillarR, sideL, sideR);

  // Semi-transparent reflective wheelhouse glass (renderOrder=6, NOINK)
  const glassMat = new THREE.MeshBasicMaterial({
    map: makeGlassStreakTex(),
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.04, 1.08), glassMat);
  frontGlass.position.set(0, 2.42, 0.62);
  frontGlass.renderOrder = 6;
  frontGlass.layers.set(NOINK);
  stormBoat.add(frontGlass);

  // Wooden ship's wheel
  const stormWheel = new THREE.Group();
  stormWheel.position.set(0.05, 1.68, 0.25);
  const wheelMat = new THREE.MeshStandardMaterial({ color: "#7a4924", roughness: 0.45 });
  const wRim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.036, 8, 20), wheelMat);
  stormWheel.add(wRim);
  for (let i = 0; i < 8; i++) {
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.92, 6), wheelMat);
    sp.rotation.z = (i * Math.PI) / 4;
    stormWheel.add(sp);
  }
  stormBoat.add(stormWheel);

  // Warm glowing brass bow/cabin lantern (HDR emissive bloom)
  const lanternBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 12, 10),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(5.2, 3.0, 0.95), toneMapped: false })
  );
  lanternBulb.position.set(0.85, 2.72, 0.72);
  lanternBulb.layers.set(NOINK);
  const lanternLight = new THREE.PointLight("#ffad42", 4.5, 9, 1.6);
  lanternLight.position.set(0.85, 2.65, 0.85);
  stormBoat.add(lanternBulb, lanternLight);

  // Mast + wet light reflection on storm sea
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 5.2, 10), deckMat);
  mast.position.set(0, 3.5, 2.05);
  stormBoat.add(mast);
  addWetLightStreak(gStorm, { x: 0.85, z: 3.4, width: 1.4, length: 5.5, color: "#ffb44c", intensity: 2.2, seed: 7 });

  // Captain inside wheelhouse (HeroRig25D, yellow oilskin rain jacket + cap)
  const captain = new HeroRig25D(stormBoat, {
    outfit: "#eab308",
    collar: "#1e293b",
    hat: "cap",
    hatColor: "#1e3a5f",
    belt: "#1c1917",
    scale: 0.86,
    outlineScale: 1.25,
  });

  // Diagonal rain strictly in front of/outside the cabin
  const rain = buildRainStreaks({ count: 950, center: [0, 4.2, 7.2], spanX: 16, spanY: 10, spanZ: 10, tiltRad: 0.28, opacity: 0.65 });
  gStorm.add(rain.mesh);

  // =========================================================================
  // 2) SEABED_WRECK (Shot 2: night_warm_spill — 45m underwater Roman shipwreck)
  // =========================================================================
  const gSea = new THREE.Group();
  root.add(gSea);
  groups.seabed_wreck = gSea;

  const seabed = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 180),
    new THREE.MeshStandardMaterial({ map: makeSandTex(), roughness: 0.92 })
  );
  seabed.rotation.x = -Math.PI / 2;
  seabed.receiveShadow = true;
  seabed.layers.set(NOINK);
  gSea.add(seabed);

  // Ancient Roman wooden shipwreck hull ribs & keel half-buried in sand
  const wreckMat = new THREE.MeshStandardMaterial({ map: darkWoodTex, color: "#5c4a38", roughness: 0.88 });
  const keel = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 11.5), wreckMat);
  keel.position.set(1.1, 0.22, -3.2);
  keel.rotation.y = 0.28;
  keel.castShadow = true;
  gSea.add(keel);

  for (let i = 0; i < 9; i++) {
    const z = -6.8 + i * 1.12;
    const ribL = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.14, 7, 14, Math.PI * 0.55), wreckMat);
    ribL.position.set(0.6 + i * 0.18, 0.15, z);
    ribL.rotation.set(0, 0.28, 0.35);
    ribL.castShadow = true;
    const ribR = ribL.clone();
    ribR.rotation.set(0, Math.PI + 0.28, 0.45);
    ribR.position.x += 1.4;
    gSea.add(ribL, ribR);
  }

  // Scattered Roman terracotta amphorae + half-buried marble column + green rock on seabed
  const ampCoords: [number, number, number, number][] = [
    [-1.4, 0.18, 1.8, 1.15],
    [-0.6, 0.15, 1.1, -0.95],
    [1.6, 0.20, 0.4, 0.72],
    [-2.1, 0.18, -1.2, 1.35],
    [2.3, 0.18, -2.1, -1.2],
  ];
  for (const [ax, ay, az, rot] of ampCoords) {
    const a = buildAmphora("#8a543c");
    a.position.set(ax, ay, az);
    a.rotation.z = rot;
    a.rotation.y = rot * 1.5;
    gSea.add(a);
  }
  const colDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 1.6, 16),
    new THREE.MeshStandardMaterial({ color: "#b6c2c4", roughness: 0.78 })
  );
  colDrum.position.set(1.9, 0.36, -0.9);
  colDrum.rotation.set(0.2, 0.5, 1.35);
  colDrum.castShadow = true;
  gSea.add(colDrum);

  // Volumetric cyan sunlight shafts from far above
  const rayMat = new THREE.MeshBasicMaterial({
    color: "#3aa8d8",
    transparent: true,
    opacity: 0.13,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 4; i++) {
    const ray = new THREE.Mesh(new THREE.ConeGeometry(2.6, 18, 12, 1, true), rayMat);
    ray.position.set(-2.2 + i * 2.1, 8.2, -3.5 - i * 1.4);
    ray.rotation.z = -0.18;
    ray.layers.set(NOINK);
    gSea.add(ray);
  }

  // Rising underwater bubbles (InstancedMesh)
  const bCount = 90;
  const bubbles = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.055, 8, 6),
    new THREE.MeshBasicMaterial({ color: "#bceeff", transparent: true, opacity: 0.65, depthWrite: false }),
    bCount
  );
  bubbles.layers.set(NOINK);
  const bubbleSeeds = Array.from({ length: bCount }, (_, i) => ({
    x: ((i * 37) % 100) / 100 * 6.5 - 3.2,
    y: ((i * 73) % 100) / 100 * 5.0,
    z: ((i * 53) % 100) / 100 * 6.5 - 3.8,
    spd: 0.018 + (i % 5) * 0.007,
    s: 0.45 + (i % 4) * 0.28,
  }));
  gSea.add(bubbles);

  // Sponge Diver in canvas suit + glowing warm golden dive lamp
  const diver = new HeroRig25D(gSea, {
    outfit: "#b8a98a",
    collar: "#c28c38",
    belt: "#4a331c",
    buckleColor: "#e6b44c",
    hat: "beanie",
    hatColor: "#b88232",
    scale: 0.92,
    outlineScale: 1.25,
  });
  const diveLamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 12, 10),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(5.8, 3.8, 1.4), toneMapped: false })
  );
  diveLamp.position.set(0.68, 1.62, -1.12);
  diveLamp.layers.set(NOINK);
  const diveLight = new THREE.PointLight("#ffbe5c", 6.5, 11, 1.4);
  diveLight.position.set(0.75, 1.65, -1.05);
  gSea.add(diveLamp, diveLight);

  // =========================================================================
  // 3) DECK_HAUL (Shot 3: daylight_vivid — Sunlit boat deck with statues & green rock)
  // =========================================================================
  const gDeck = new THREE.Group();
  root.add(gDeck);
  groups.deck_haul = gDeck;

  const daySea = new THREE.Mesh(
    new THREE.PlaneGeometry(260, 260),
    new THREE.MeshStandardMaterial({ map: makeSeaTex("#126ea8", "#a8e6ff", false), roughness: 0.28 })
  );
  daySea.rotation.x = -Math.PI / 2;
  daySea.position.y = -0.35;
  daySea.layers.set(NOINK);
  gDeck.add(daySea);

  // Sunlit Greek island backdrop with painterly trees & stylized cumulus clouds
  const dayIsland = new THREE.Mesh(
    new THREE.ConeGeometry(24, 15, 9),
    new THREE.MeshStandardMaterial({ color: "#b6a483", roughness: 0.90 })
  );
  dayIsland.position.set(-16, 5.5, -42);
  gDeck.add(dayIsland);
  addPainterlyTrees(gDeck, [[-11, -30, 1.8], [-17, -34, 2.2], [-7, -33, 1.5]], "daylight_vivid");
  gDeck.add(buildStylizedClouds("daylight_vivid", [[-18, 20, -68, 3.8], [16, 25, -82, 4.4], [0, 30, -96, 4.8]]));

  // Boat deck platform
  const deckBoat = new THREE.Group();
  gDeck.add(deckBoat);
  const dFloor = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.35, 8.2),
    new THREE.MeshStandardMaterial({ map: deckWoodTex, roughness: 0.72 })
  );
  dFloor.position.set(0, 0.15, 0);
  dFloor.receiveShadow = true;
  const railL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.72, 8.2), new THREE.MeshStandardMaterial({ color: "#e8ecef", roughness: 0.45 }));
  railL.position.set(-2.22, 0.58, 0);
  railL.castShadow = true;
  const railR = railL.clone();
  railR.position.x = 2.22;
  deckBoat.add(dFloor, railL, railR);

  // Hauled marble statue torso + gleaming bronze arm + crate with ugly green rock
  const statue = buildMarbleBust(1.55);
  statue.position.set(-0.75, 0.32, -0.75);
  statue.rotation.y = 0.42;
  deckBoat.add(statue);

  const bronzeArmMat = new THREE.MeshStandardMaterial({ color: "#b87a38", metalness: 0.78, roughness: 0.30 });
  const bArm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 0.95, 12), bronzeArmMat);
  bArm.position.set(0.85, 0.65, -0.95);
  bArm.rotation.set(0.3, 0.2, -0.55);
  bArm.castShadow = true;
  deckBoat.add(bArm);

  const haulCrate = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.65, 0.95),
    new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.80 })
  );
  haulCrate.position.set(0.38, 0.65, 0.48);
  haulCrate.rotation.y = -0.18;
  haulCrate.castShadow = true;
  haulCrate.receiveShadow = true;
  deckBoat.add(haulCrate);

  const deckRock = buildGreenRockLump(1.35);
  deckRock.position.set(0.38, 1.12, 0.48);
  deckBoat.add(deckRock);

  // Two Greek divers on deck
  const deckDiver1 = new HeroRig25D(deckBoat, {
    outfit: "#1d6fe8",
    collar: "#ffffff",
    hat: "cap",
    hatColor: "#142d55",
    belt: "#241e1c",
    scale: 0.92,
    outlineScale: 1.25,
  });
  const deckDiver2 = new HeroRig25D(deckBoat, {
    outfit: "#d94b38",
    collar: "#f5efe6",
    hairStyle: "spiky",
    hairColor: "#231a18",
    belt: "#241e1c",
    scale: 0.90,
    outlineScale: 1.25,
  });

  // =========================================================================
  // 4) MUSEUM_STORAGE (Shot 4: dusk_purple_gold — 1902 Athens museum crate + calendar)
  // =========================================================================
  const gStore = new THREE.Group();
  root.add(gStore);
  groups.museum_storage = gStore;

  const mFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshStandardMaterial({ color: "#756556", roughness: 0.68 })
  );
  mFloor.rotation.x = -Math.PI / 2;
  mFloor.receiveShadow = true;
  const mBackWall = new THREE.Mesh(
    new THREE.BoxGeometry(14, 5.5, 0.35),
    new THREE.MeshStandardMaterial({ color: "#a88f74", roughness: 0.86 })
  );
  mBackWall.position.set(0, 2.75, -4.6);
  gStore.add(mFloor, mBackWall);

  // Background museum shelf with classical marble busts (bokeh depth!)
  const shelf = new THREE.Mesh(
    new THREE.BoxGeometry(6.5, 0.14, 0.75),
    new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.72 })
  );
  shelf.position.set(0, 1.65, -4.1);
  gStore.add(shelf);
  for (let i = -2; i <= 2; i++) {
    const b = buildMarbleBust(0.85);
    b.position.set(i * 1.15, 1.72, -4.05);
    b.rotation.y = i * 0.2;
    gStore.add(b);
  }

  // Foreground museum workbench
  const bench = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.86, 1.35),
    new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.68 })
  );
  bench.position.set(0, 0.43, -1.35);
  bench.castShadow = true;
  bench.receiveShadow = true;
  gStore.add(bench);

  // Readable diegetic 1902 Athens museum flip-calendar
  const cal1902 = buildDeskFlipCalendar({ month: "MAY", day: "17", weekday: "1902", note: "ATHENS MUSEUM" });
  cal1902.position.set(-0.62, 0.86, -1.22);
  cal1902.rotation.y = 0.34;
  cal1902.scale.setScalar(1.22);
  gStore.add(cal1902);

  // Open archival storage crate with stenciled label & forgotten green rock
  const crateBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.36, 0.78),
    new THREE.MeshStandardMaterial({ map: deckWoodTex, roughness: 0.82 })
  );
  crateBox.position.set(0.24, 1.04, -1.35);
  crateBox.rotation.y = -0.14;
  crateBox.castShadow = true;
  const crateLbl = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 0.32),
    new THREE.MeshStandardMaterial({ map: makeCrateLabelTex("WRECK BOX #4", "UNSORTED"), roughness: 0.6 })
  );
  crateLbl.position.set(0.24, 1.04, -0.95);
  crateLbl.rotation.y = -0.14;
  const storeRock = buildGreenRockLump(1.18);
  storeRock.position.set(0.24, 1.30, -1.35);
  gStore.add(crateBox, crateLbl, storeRock);

  // Indifferent museum curator walking past in background
  const curator = new HeroRig25D(gStore, {
    outfit: "#243b55",
    suit: true,
    tie: "#8c2d2d",
    glasses: true,
    hairStyle: "parted",
    hairColor: "#4a433e",
    handProp: { side: "R", kind: "clipboard" },
    scale: 0.95,
    outlineScale: 1.2,
  });

  // =========================================================================
  // 5) MUSEUM_LAB (Shot 5: night_warm_spill — Rock cracks open revealing bronze gears!)
  // =========================================================================
  const gLab = new THREE.Group();
  root.add(gLab);
  groups.museum_lab = gLab;

  const labFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 36),
    new THREE.MeshStandardMaterial({ color: "#1d1a22", roughness: 0.7 })
  );
  labFloor.rotation.x = -Math.PI / 2;
  labFloor.receiveShadow = true;
  const labWall = new THREE.Mesh(
    new THREE.BoxGeometry(12, 5.0, 0.3),
    new THREE.MeshStandardMaterial({ color: "#28222e", roughness: 0.85 })
  );
  labWall.position.set(0, 2.5, -3.4);
  const labDesk = new THREE.Mesh(
    new THREE.BoxGeometry(3.0, 0.84, 1.45),
    new THREE.MeshStandardMaterial({ map: darkWoodTex, roughness: 0.52 })
  );
  labDesk.position.set(0.15, 0.42, -1.25);
  labDesk.castShadow = true;
  labDesk.receiveShadow = true;
  gLab.add(labFloor, labWall, labDesk);

  // Hanging warm amber desk lamp above the cracking rock (HDR emissive)
  const lampShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 0.24, 16),
    new THREE.MeshStandardMaterial({ color: "#1f5e42", roughness: 0.32, metalness: 0.35 })
  );
  lampShade.position.set(0.22, 2.25, -1.25);
  const lampBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 12, 10),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(5.6, 3.2, 1.0), toneMapped: false })
  );
  lampBulb.position.set(0.22, 2.10, -1.25);
  lampBulb.layers.set(NOINK);
  gLab.add(lampShade, lampBulb);

  // Splitting green rock halves + inner glowing bronze gears
  const rockLeft = new THREE.Group();
  rockLeft.position.set(0.22, 1.02, -1.25);
  const rockHalfMat = new THREE.MeshStandardMaterial({ color: "#3d6954", roughness: 0.88 });
  const rlMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 1), rockHalfMat);
  rlMesh.scale.set(0.75, 0.85, 1.0);
  rlMesh.position.x = -0.10;
  rlMesh.castShadow = true;
  rockLeft.add(rlMesh);

  const rockRight = new THREE.Group();
  rockRight.position.set(0.22, 1.02, -1.25);
  const rrMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 1), rockHalfMat);
  rrMesh.scale.set(0.75, 0.85, 1.0);
  rrMesh.position.x = 0.10;
  rrMesh.castShadow = true;
  rockRight.add(rrMesh);
  gLab.add(rockLeft, rockRight);

  const labInnerGears = new THREE.Group();
  labInnerGears.position.set(0.22, 1.02, -1.25);
  const lg1 = makeBronzeGear({ radius: 0.16, teeth: 18, thickness: 0.04, color: "#f2be5c", emissive: "#d97a16", emissiveIntensity: 0.75 });
  const lg2 = makeBronzeGear({ radius: 0.11, teeth: 12, thickness: 0.04, color: "#ffd87a", emissive: "#d97a16", emissiveIntensity: 0.85 });
  lg2.position.set(0.16, 0.11, 0.04);
  const lg3 = makeBronzeGear({ radius: 0.09, teeth: 10, thickness: 0.04, color: "#e6a844", emissive: "#b8620c", emissiveIntensity: 0.7 });
  lg3.position.set(-0.14, 0.08, 0.05);
  labInnerGears.add(lg1, lg2, lg3);
  gLab.add(labInnerGears);

  // Archaeologist leaning over desk (framed interior_ots)
  const archaeologist = new HeroRig25D(gLab, {
    outfit: "#5c4632",
    suit: true,
    tie: "#b8292f",
    glasses: true,
    hairStyle: "swept",
    hairColor: "#2e241f",
    scale: 0.94,
    outlineScale: 1.25,
  });

  // =========================================================================
  // 6) GEAR_MECHANISM (Shot 6: night_warm_spill + HUD — Hero Antikythera Mechanism)
  // =========================================================================
  const gMech = new THREE.Group();
  root.add(gMech);
  groups.gear_mechanism = gMech;

  const mechBg = new THREE.Mesh(
    new THREE.PlaneGeometry(32, 32),
    new THREE.MeshStandardMaterial({ color: "#0c1322", roughness: 0.9 })
  );
  mechBg.position.set(0, 1.5, -4.5);
  mechBg.layers.set(NOINK);
  gMech.add(mechBg);

  const mechRoot = new THREE.Group();
  mechRoot.position.set(0, 1.06, 0);
  gMech.add(mechRoot);

  // Engraved Greek zodiac/calendar dial plate behind the precision gear train
  const dialPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(1.12, 1.15, 0.10, 48),
    new THREE.MeshStandardMaterial({
      map: makeAntikytheraDialTex(),
      metalness: 0.62,
      roughness: 0.36,
    })
  );
  dialPlate.rotation.x = Math.PI / 2;
  dialPlate.position.z = -0.22;
  mechRoot.add(dialPlate);

  // Outer brass bezel frame
  const bezel = new THREE.Mesh(
    new THREE.TorusGeometry(1.16, 0.065, 12, 48),
    new THREE.MeshStandardMaterial({ color: "#c99640", metalness: 0.85, roughness: 0.25 })
  );
  bezel.position.z = -0.15;
  mechRoot.add(bezel);

  // 10 interlocking precision bronze gears in multi-layered epicyclic train
  const gearSpecs: { x: number; y: number; z: number; r: number; teeth: number; spd: number; col: string }[] = [
    { x: 0.0, y: 0.0, z: 0.02, r: 0.44, teeth: 28, spd: 0.014, col: "#e6b04e" },
    { x: 0.56, y: 0.34, z: 0.05, r: 0.24, teeth: 16, spd: -0.024, col: "#f2c668" },
    { x: -0.54, y: 0.32, z: 0.05, r: 0.26, teeth: 18, spd: -0.022, col: "#d4973c" },
    { x: -0.44, y: -0.46, z: 0.06, r: 0.22, teeth: 15, spd: -0.026, col: "#e8b454" },
    { x: 0.48, y: -0.42, z: 0.06, r: 0.20, teeth: 14, spd: -0.028, col: "#cfa046" },
    { x: 0.0, y: 0.66, z: 0.09, r: 0.18, teeth: 12, spd: 0.034, col: "#ffd678" },
    { x: 0.0, y: -0.68, z: 0.09, r: 0.19, teeth: 13, spd: 0.031, col: "#f0bc58" },
    { x: 0.72, y: -0.04, z: 0.10, r: 0.15, teeth: 10, spd: 0.038, col: "#ffe08a" },
    { x: -0.74, y: -0.08, z: 0.10, r: 0.16, teeth: 11, spd: 0.035, col: "#dfa644" },
    { x: 0.0, y: 0.0, z: 0.16, r: 0.22, teeth: 16, spd: -0.026, col: "#ffe494" },
  ];
  const mechGears: { mesh: THREE.Object3D; speed: number }[] = [];
  for (const gs of gearSpecs) {
    const gr = makeBronzeGear({
      radius: gs.r,
      teeth: gs.teeth,
      thickness: 0.055,
      color: gs.col,
      emissive: "#a86412",
      emissiveIntensity: 0.42,
      spokes: gs.r > 0.3 ? 5 : 4,
    });
    gr.position.set(gs.x, gs.y, gs.z);
    mechRoot.add(gr);
    mechGears.push({ mesh: gr, speed: gs.spd });
  }

  // Rotating HDR golden astronomical pointer hands
  const handMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 2.0, 0.75), toneMapped: false });
  const mechHand1 = new THREE.Group();
  mechHand1.position.z = 0.23;
  const h1Bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.96, 0.025), handMat);
  h1Bar.position.y = 0.42;
  const h1Sun = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), handMat);
  h1Sun.position.y = 0.88;
  mechHand1.add(h1Bar, h1Sun);

  const mechHand2 = new THREE.Group();
  mechHand2.position.z = 0.27;
  const h2Bar = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.72, 0.02), handMat);
  h2Bar.position.y = 0.30;
  mechHand2.add(h2Bar);
  mechRoot.add(mechHand1, mechHand2);

  // Warm key spot light on mechanism
  const mechLight = new THREE.PointLight("#ffbd59", 5.5, 10, 1.5);
  mechLight.position.set(1.2, 2.2, 2.4);
  gMech.add(mechLight);

  // =========================================================================
  // 7) COSMOS_REVEAL (Shot 7: dusk_purple_gold — Mechanism projecting eclipse & planets!)
  // =========================================================================
  const gCos = new THREE.Group();
  root.add(gCos);
  groups.cosmos_reveal = gCos;

  const terrace = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 180),
    new THREE.MeshStandardMaterial({ color: "#3d3554", roughness: 0.78 })
  );
  terrace.rotation.x = -Math.PI / 2;
  terrace.receiveShadow = true;
  terrace.layers.set(NOINK);
  gCos.add(terrace);

  gCos.add(buildStylizedClouds("dusk_purple_gold", [[-20, 16, -68, 4.2], [22, 19, -76, 4.6], [0, 26, -92, 5.2]]));

  // Classical Greek marble colonnade silhouettes in twilight background
  const colMat = new THREE.MeshStandardMaterial({ color: "#c9bba8", roughness: 0.72 });
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 4.8, 12), colMat);
    col.position.set(i * 2.2, 2.4, -7.8);
    col.castShadow = true;
    gCos.add(col);
  }
  const architrave = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.55, 0.85), colMat);
  architrave.position.set(0, 5.0, -7.8);
  gCos.add(architrave);

  // Marble pedestal holding the spinning Antikythera Mechanism
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.68, 1.18, 16), colMat);
  ped.position.set(0, 0.59, -0.4);
  ped.castShadow = true;
  ped.receiveShadow = true;
  gCos.add(ped);

  const cosmosGears: { mesh: THREE.Object3D; speed: number }[] = [];
  const cg1 = makeBronzeGear({ radius: 0.42, teeth: 24, thickness: 0.06, color: "#f5c45e", emissive: "#d97a16", emissiveIntensity: 0.85 });
  cg1.position.set(0, 1.24, -0.4);
  cg1.rotation.x = Math.PI / 2;
  const cg2 = makeBronzeGear({ radius: 0.26, teeth: 16, thickness: 0.05, color: "#ffd878", emissive: "#e0841a", emissiveIntensity: 0.9 });
  cg2.position.set(0.44, 1.28, -0.4);
  cg2.rotation.x = Math.PI / 2;
  gCos.add(cg1, cg2);
  cosmosGears.push({ mesh: cg1, speed: 0.025 }, { mesh: cg2, speed: -0.042 });

  // Holographic golden astronomical armillary rings, solar eclipse & orbiting planets above pedestal!
  const cosmosRings = new THREE.Group();
  cosmosRings.position.set(0, 2.75, -0.4);
  const holoGold = new THREE.MeshBasicMaterial({
    color: new THREE.Color(2.6, 1.85, 0.65),
    transparent: true,
    opacity: 0.88,
    toneMapped: false,
  });
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.028, 10, 64), holoGold);
  r1.rotation.x = Math.PI * 0.42;
  const r2 = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.022, 10, 48), holoGold);
  r2.rotation.set(Math.PI * 0.35, 0.5, 0.4);
  const r3 = new THREE.Mesh(new THREE.TorusGeometry(1.82, 0.018, 8, 64), holoGold);
  r3.rotation.set(Math.PI * 0.48, -0.35, 0.15);
  cosmosRings.add(r1, r2, r3);

  // Solar Eclipse centerpiece (glowing HDR corona ring + dark moon disc)
  const corona = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.065, 14, 48),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(4.5, 2.6, 0.75), toneMapped: false })
  );
  const moonDisc = new THREE.Mesh(
    new THREE.SphereGeometry(0.39, 20, 16),
    new THREE.MeshBasicMaterial({ color: "#141024" })
  );
  cosmosRings.add(corona, moonDisc);

  // Orbiting luminous planets
  const planetsGrp = new THREE.Group();
  cosmosRings.add(planetsGrp);
  const pSpecs: { r: number; ang: number; sz: number; col: [number, number, number] }[] = [
    { r: 1.05, ang: 0.4, sz: 0.12, col: [3.2, 2.2, 1.0] },
    { r: 1.45, ang: 2.2, sz: 0.16, col: [1.4, 2.6, 3.8] },
    { r: 1.45, ang: 4.1, sz: 0.13, col: [3.8, 1.5, 1.1] },
    { r: 1.82, ang: 5.4, sz: 0.18, col: [3.5, 2.8, 1.5] },
  ];
  for (const ps of pSpecs) {
    const pl = new THREE.Mesh(
      new THREE.SphereGeometry(ps.sz, 14, 12),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(...ps.col), toneMapped: false })
    );
    pl.position.set(Math.cos(ps.ang) * ps.r, Math.sin(ps.ang) * 0.38, Math.sin(ps.ang) * ps.r);
    pl.layers.set(NOINK);
    planetsGrp.add(pl);
  }
  cosmosRings.traverse((o) => o.layers.set(NOINK));
  gCos.add(cosmosRings);

  // Archaeologist gazing up in pure awe beside pedestal
  const cosmosHero = new HeroRig25D(gCos, {
    outfit: "#5c4632",
    suit: true,
    tie: "#b8292f",
    glasses: true,
    hairStyle: "swept",
    hairColor: "#2e241f",
    scale: 0.94,
    outlineScale: 1.25,
  });

  return {
    groups,
    dyn: {
      stormBoat,
      stormWheel,
      captain,
      rain,
      diver,
      bubbles,
      bubbleSeeds,
      deckBoat,
      deckDiver1,
      deckDiver2,
      curator,
      archaeologist,
      rockLeft,
      rockRight,
      labInnerGears,
      mechRoot,
      mechGears,
      mechHand1,
      mechHand2,
      cosmosGears,
      cosmosRings,
      planetsGrp,
      cosmosHero,
    },
  };
}
