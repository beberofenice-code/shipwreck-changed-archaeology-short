// Master timeline for "The Shipwreck That Changed Archaeology" (Antikythera, 1900).
// Delivery spec: 720x1280 (9:16), 36.50s (1095 frames @ 30fps CFR), 90 spoken words.
// IMPORTANT: Keep ONLY `import type` here so scripts/export_timeline.mjs compiles standalone.
import type { LightMode } from "./lights";

export type WordTiming = { w: string; s: number; e: number; speaker?: string };
export const FPS = 30;
export const TOTAL = 1095; // 36.50 s @ 30fps CFR (voice ends at 36.06 s)
export type V3 = [number, number, number];

export type SetId =
  | "storm_boat"
  | "seabed_wreck"
  | "deck_haul"
  | "museum_storage"
  | "museum_lab"
  | "gear_mechanism"
  | "cosmos_reveal";

export type ShotAngle =
  | "through_windshield_quarter"
  | "low_wheel_bumper"
  | "dashboard_pov"
  | "interior_ots"
  | "high_angle"
  | "micro_prop_closeup";

export type ShotDef = {
  id: number;
  a: number;
  b: number;
  light: LightMode;
  set: SetId;
  angle: ShotAngle;
  wet_road?: boolean;
  hud?: { mode: "dashcam" | "bodycam" | "cctv"; mph?: number; label?: string; timestamp?: string };
  xfade?: number;
  sunAz?: number;
  sunEl?: number;
};

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => {
  const u = clamp01(x);
  return u * u * (3 - 2 * u);
};
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => {
  const x = clamp01(u);
  return x * x * x * (x * (6 * x - 15) + 10);
};

// 7 high-variety shots spanning all 4 named lighting presets and canonical angles
export const SHOTS: ShotDef[] = [
  // Shot 1 (0.00-5.27s): 1900 storm blows Greek sponge divers off course near Antikythera
  { id: 1, a: 0, b: 158, light: "rain_overcast", set: "storm_boat", angle: "through_windshield_quarter", sunAz: 62, sunEl: 30 },
  // Shot 2 (5.27-10.00s): 45m below lay a 2,000-year-old Roman shipwreck
  { id: 2, a: 158, b: 300, light: "night_warm_spill", set: "seabed_wreck", angle: "low_wheel_bumper", xfade: 6, sunAz: 24, sunEl: 58 },
  // Shot 3 (10.00-15.30s): Hauled up marble statues, bronze arms, and one ugly green rock
  { id: 3, a: 300, b: 459, light: "daylight_vivid", set: "deck_haul", angle: "high_angle", xfade: 6, sunAz: 128, sunEl: 46 },
  // Shot 4 (15.30-20.40s): Forgotten in an Athens museum for two years
  { id: 4, a: 459, b: 612, light: "dusk_purple_gold", set: "museum_storage", angle: "micro_prop_closeup", xfade: 6, sunAz: 18, sunEl: 12 },
  // Shot 5 (20.40-25.07s): Until it cracked open, revealing thirty precision bronze gears
  { id: 5, a: 612, b: 752, light: "night_warm_spill", set: "museum_lab", angle: "interior_ots", xfade: 4, sunAz: 45, sunEl: 32 },
  // Shot 6 (25.07-29.60s): Not a clock. Not a toy. It was the Antikythera Mechanism:
  {
    id: 6,
    a: 752,
    b: 888,
    light: "night_warm_spill",
    set: "gear_mechanism",
    angle: "dashboard_pov",
    hud: { mode: "cctv", label: "ARTIFACT  •  100 BC", timestamp: "ATHENS LAB  1902/05/" },
    sunAz: 35,
    sunEl: 24,
  },
  // Shot 7 (29.60-36.50s): Ancient analog computer predicting eclipses, planets, and the Olympics
  { id: 7, a: 888, b: TOTAL, light: "dusk_purple_gold", set: "cosmos_reveal", angle: "high_angle", xfade: 6, sunAz: 4, sunEl: 8 },
];

// Story key timings (2-3 frames ahead of voice/words.json; auto-exported to timeline.json)
export const F_HOOK = 6;        // "In nineteen hundred"
export const F_STORM = 43;      // "storm" (1.52s)
export const F_DIVE = 158;      // "Forty-five meters" (5.37s)
export const F_WRECK = 228;     // "two-thousand-year-old" (7.69s)
export const F_HAUL = 302;      // "They hauled up" (10.10s)
export const F_LUMP = 403;      // "ugly lump" (13.54s)
export const F_FORGOTTEN = 518; // "forgotten" (17.35s)
export const F_CRACK = 637;     // "cracked open" (21.34s)
export const F_TWIST = F_CRACK;
export const F_GEARS = 716;     // "bronze gears" (23.98s)
export const F_NOT_CLOCK = 755; // "Not a clock." (25.18s)
export const F_NOT_TOY = 785;   // "Not a toy." (26.18s)
export const F_MECH = 821;      // "Antikythera Mechanism" (27.45s)
export const F_COMPUTER = 902;  // "computer" (30.16s)
export const F_ECLIPSES = 934;  // "eclipses" (31.20s)
export const F_REVEAL = 1016;   // "thousand years ahead" (33.98s)

export type FlashEvent = { f: number; curve: number[]; color?: string };
export const FLASHES: FlashEvent[] = [
  { f: F_STORM, curve: [0.78, 0.45, 0.22, 0.08], color: "#d8ecff" }, // lightning flash in storm
  { f: F_CRACK, curve: [0.88, 0.56, 0.28, 0.10], color: "#ffe7a8" }, // rock cracks open -> golden bronze glint
  { f: F_MECH, curve: [0.65, 0.38, 0.16], color: "#ffd88a" },        // Antikythera Mechanism reveal pulse
];

export const flashAt = (f: number): { opacity: number; color: string } => {
  let opacity = 0;
  let color = "#ffffff";
  for (const fl of FLASHES) {
    const k = f - fl.f;
    if (k >= 0 && k < fl.curve.length && fl.curve[k] > opacity) {
      opacity = fl.curve[k];
      color = fl.color ?? "#ffffff";
    }
  }
  return { opacity, color };
};

export const shotAt = (f: number): ShotDef =>
  SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];

export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = s.xfade;
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) {
      return [
        { id: s.id - 1, alpha: 1 },
        { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) },
      ];
    }
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- camera engine ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type ShotCam = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => ShotCam };

const mixCam = (a: Cam, b: Cam, k: number): Cam => ({
  pos: [
    a.pos[0] + (b.pos[0] - a.pos[0]) * k,
    a.pos[1] + (b.pos[1] - a.pos[1]) * k,
    a.pos[2] + (b.pos[2] - a.pos[2]) * k,
  ],
  look: [
    a.look[0] + (b.look[0] - a.look[0]) * k,
    a.look[1] + (b.look[1] - a.look[1]) * k,
    a.look[2] + (b.look[2] - a.look[2]) * k,
  ],
  fov: a.fov + (b.fov - a.fov) * k,
  roll: a.roll + (b.roll - a.roll) * k,
});
const fullCam = (c: ShotCam): Cam => ({ fov: 42, roll: 0, ...c });
const runKeys = (keys: Key[], f: number): Cam => {
  let cur = fullCam(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? fullCam(k.s(f)) : mixCam(cur, fullCam(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};

/** Continuous creeping push-in so zero frames are static (>= 0.22 %/f) */
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 24) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) {
    for (let i = 0; i < Math.min(x, n); i++) {
      s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
    }
  }
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): ShotCam => ({
  pos: [
    look[0] + (pos[0] - look[0]) * k,
    look[1] + (pos[1] - look[1]) * k,
    look[2] + (pos[2] - look[2]) * k,
  ],
  look,
  ...rest,
});

const CAMS: Record<number, Key[]> = {
  // Shot 1: Through-wheelhouse-glass front-quarter shot on stormy Greek sponge boat
  1: [
    { f: 0, s: (f) => dolly([-2.85, 2.05, 5.10], [0.10, 1.55, -0.35], pushK(f, 0, 0.0022), { fov: 42, roll: -2.2 }) },
    { f: 78, dur: 28, s: (f) => dolly([-1.65, 1.88, 3.30], [0.05, 1.58, -0.35], pushK(f, 78, 0.0026, 0.0042, 20), { fov: 38, roll: 1.8 }) },
  ],
  // Shot 2: Low seabed angle gliding past amphorae & Roman hull ribs toward diver
  2: [
    { f: 158, s: (f) => dolly([-1.95, 0.85, 5.40], [0.30, 1.25, -1.60], pushK(f, 158, 0.0024), { fov: 46, roll: 1.4 }) },
    { f: 228, dur: 26, s: (f) => dolly([-0.55, 1.15, 3.65], [0.35, 1.35, -1.60], pushK(f, 228, 0.0028, 0.0045, 18), { fov: 42, roll: -1.1 }) },
  ],
  // Shot 3: High-angle sunlit deck haul gliding down toward statues & ugly green rock
  3: [
    { f: 300, s: (f) => dolly([3.60, 4.95, 5.30], [0.0, 1.05, -0.40], pushK(f, 300, 0.0022), { fov: 44, roll: 0.9 }) },
    { f: 396, dur: 26, s: (f) => dolly([0.85, 2.15, 2.35], [0.35, 0.98, 0.45], pushK(f, 396, 0.0028, 0.0048, 18), { fov: 36, roll: -0.8 }) },
  ],
  // Shot 4: Micro-prop close-up of 1902 Athens museum calendar & forgotten green rock
  4: [
    { f: 459, s: (f) => dolly([-0.15, 1.48, 1.18], [-0.15, 1.08, -1.35], pushK(f, 459, 0.0020), { fov: 44, roll: -0.9 }) },
    { f: 540, dur: 30, s: (f) => dolly([0.85, 1.68, 2.25], [-0.10, 1.08, -1.35], pushK(f, 540, 0.0022), { fov: 45, roll: 0.7 }) },
  ],
  // Shot 5: Interior OTS behind archaeologist as the rock cracks open revealing bronze gears
  5: [
    { f: 612, s: (f) => dolly([-1.12, 1.56, 1.45], [0.15, 0.98, -1.25], pushK(f, 612, 0.0020), { fov: 46, roll: -0.9 }) },
    { f: 638, dur: 26, s: (f) => dolly([-0.78, 1.44, 0.85], [0.18, 0.96, -1.25], pushK(f, 638, 0.0026, 0.0042, 18), { fov: 40, roll: 1.0 }) },
  ],
  // Shot 6: First-person macro POV into the spinning interlocking bronze Antikythera Mechanism
  6: [
    { f: 752, s: (f) => dolly([0.05, 1.12, 2.35], [0.0, 1.05, 0.0], pushK(f, 752, 0.0026), { fov: 44, roll: -1.4 }) },
    { f: 820, dur: 24, s: (f) => dolly([0.62, 1.28, 1.95], [0.0, 1.06, 0.0], pushK(f, 820, 0.0028, 0.0044, 16), { fov: 38, roll: 1.2 }) },
  ],
  // Shot 7: Sweeping twilight reveal from mechanism pedestal up to glowing eclipse, planets & Olympics
  7: [
    { f: 888, s: (f) => dolly([-0.85, 1.48, 4.95], [-0.30, 1.85, -0.40], pushK(f, 888, 0.0020), { fov: 48, roll: -0.9 }) },
    { f: 965, dur: 38, s: (f) => dolly([0.45, 2.15, 5.95], [-0.32, 1.92, -0.40], pushK(f, 965, 0.0024), { fov: 48, roll: 0.7 }) },
  ],
};

export const KICKS: [number, number][] = [
  [F_STORM, 0.22],
  [F_WRECK, 0.15],
  [F_CRACK, 0.24],
  [F_NOT_CLOCK, 0.14],
  [F_NOT_TOY, 0.16],
  [F_MECH, 0.18],
];

export const camAt = (id: number, f: number): Cam => {
  const c = runKeys(CAMS[id] ?? CAMS[1], f);
  let dx = 0, dy = 0, dr = 0;
  for (const [kf, amp] of KICKS) {
    const k = f - kf;
    if (k >= 0 && k < 7) {
      const s = (k % 2 ? -1 : 1) * amp * Math.exp(-k * 0.42);
      dx += s * 0.32;
      dy += s * 0.20;
      dr += s * 2.8;
    }
  }
  return {
    pos: [c.pos[0] + dx, c.pos[1] + dy, c.pos[2]],
    look: [c.look[0] + dx * 0.3, c.look[1] + dy * 0.3, c.look[2]],
    fov: c.fov,
    roll: c.roll + dr,
  };
};

export type Dof = { cInf: number; focus?: (f: number) => V3 };
export const dofAt = (f: number): Dof => {
  if (f < 158) return { cInf: 2.6, focus: () => [0.05, 1.55, -0.35] };
  if (f < 300) return { cInf: 2.8, focus: () => [0.35, 1.35, -1.60] };
  if (f < 459) return { cInf: 2.2, focus: () => [0.15, 1.05, 0.10] };
  if (f < 612) return { cInf: 3.4, focus: () => [-0.12, 0.98, -1.35] };
  if (f < 752) return { cInf: 2.8, focus: () => [0.22, 0.96, -1.25] };
  if (f < 888) return { cInf: 2.4, focus: () => [0.0, 1.06, 0.0] };
  return { cInf: 2.6, focus: () => [0.0, 1.95, -0.40] };
};
