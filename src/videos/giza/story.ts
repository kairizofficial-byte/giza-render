// Timeline of Piramida Agung Giza (9:16 vertical, 60 fps): 19 cinematic shots timed to the new natural
// Indonesian voice-over (93.97 s -> TOTAL = 5641 frames). Includes smootherstep glides, cuts on big reframes,
// pushK on every hold, roll on emphasis beats, impact kicks, and clean ramp/chamber cameras with zero clipping.
import { GizaPose, QUARRY_AT, SLEDGE_PATH_Z } from "./giza";

export const FPS = 60;
export const TOTAL = 5641; // 94.02 s (voice 93.97 s + 0.05 s tail)
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---------------- Giza world state ----------------
export const gizaAt = (id: number, t: number): GizaPose => {
  const sledgeMove = id === 9 ? smooth((t - 29.8) / 4.2) : id === 10 ? smooth((t - 34.0) / 6.2) : 0;
  const sledgeX = id === 9 ? -70 + sledgeMove * 24 : id === 10 ? -46 + sledgeMove * 26 : 28;
  const wet = id === 10 ? smooth((t - 35.0) / 1.8) : 0;

  if (id === 12) {
    // Sledge climbs solid ramp from z=110 (y=1.6) to z=58 (y=18.2)
    const u = smooth((t - 43.2) / 5.2);
    const z = 110 - u * 52;
    const y = 22 * ((115 - z) / (115 - 46));
    return {
      buildFrac: 0.58,
      casing: false,
      interior: false,
      ramp: true,
      sledge: { x: 28, y, z, yaw: Math.PI / 2, visible: true, wet: 0 },
      modern: false,
    };
  }
  if (id === 13) {
    const z = 76;
    const y = 22 * ((115 - z) / (115 - 46));
    return {
      buildFrac: 0.58,
      casing: false,
      interior: false,
      ramp: true,
      sledge: { x: 28, y, z, yaw: Math.PI / 2, visible: true, wet: 0 },
      modern: false,
    };
  }
  if (id === 14) {
    const u = smooth((t - 56.2) / 7.5);
    return {
      buildFrac: 0.5 + 0.5 * u,
      casing: false,
      interior: false,
      ramp: false,
      sledge: { x: 0, y: 0, z: 0, yaw: 0, visible: false, wet: 0 },
      modern: false,
    };
  }
  if (id === 15 || id === 16) {
    return {
      buildFrac: 1.0,
      casing: false,
      interior: true,
      ramp: false,
      sledge: { x: 0, y: 0, z: 0, yaw: 0, visible: false, wet: 0 },
      modern: false,
    };
  }
  if (id === 17) {
    return {
      buildFrac: 1.0,
      casing: true,
      interior: false,
      ramp: false,
      sledge: { x: 0, y: 0, z: 0, yaw: 0, visible: false, wet: 0 },
      modern: false,
    };
  }
  if (id >= 18) {
    return {
      buildFrac: 1.0,
      casing: false,
      interior: false,
      ramp: false,
      sledge: { x: 0, y: 0, z: 0, yaw: 0, visible: false, wet: 0 },
      modern: true,
    };
  }
  return {
    buildFrac: id <= 7 ? 1.0 : id === 8 ? 0.35 : 0.45,
    casing: id <= 7,
    interior: false,
    ramp: id === 11,
    sledge: {
      x: sledgeX,
      y: 0,
      z: SLEDGE_PATH_Z,
      yaw: 0,
      visible: id === 9 || id === 10 || id === 11,
      wet,
    },
    modern: false,
  };
};

// ---------------- shots (60 fps, synced to 32 RMS segments) ----------------
export type Light = "day" | "golden";
export type Crowd = "none" | "khufu" | "quarry" | "sledge" | "wet" | "ramp" | "mystery" | "build" | "chamber" | "modern";
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; tau: (t: number) => number };
const T0 = (t: number) => t;

export const SHOTS: ShotDef[] = [
  { id: 1,  a: 0,    b: 168,   light: "golden", crowd: "none",    tau: T0 }, // 0.0-2.8s Hook
  { id: 2,  a: 168,  b: 390,   light: "golden", crowd: "none",    tau: T0 }, // 2.8-6.5s 4500 tahun lalu + flash
  { id: 3,  a: 390,  b: 570,   light: "day",    crowd: "none",    tau: T0 }, // 6.5-9.5s gurun Mesir
  { id: 4,  a: 570,  b: 780,   light: "day",    crowd: "none",    tau: T0 }, // 9.5-13.0s 146 meter!
  { id: 5,  a: 780,  b: 924,   light: "day",    crowd: "none",    tau: T0 }, // 13.0-15.4s Piramida Agung Giza
  { id: 6,  a: 924,  b: 1110,  light: "day",    crowd: "khufu",   tau: T0 }, // 15.4-18.5s Firaun Khufu
  { id: 7,  a: 1110, b: 1500,  light: "day",    crowd: "khufu",   tau: T0 }, // 18.5-25.0s tanpa mesin modern
  { id: 8,  a: 1500, b: 1800,  light: "day",    crowd: "quarry",  tau: T0 }, // 25.0-30.0s tambang batu
  { id: 9,  a: 1800, b: 2040,  light: "day",    crowd: "sledge",  tau: T0 }, // 30.0-34.0s kereta luncur kayu
  { id: 10, a: 2040, b: 2400,  light: "day",    crowd: "wet",     tau: T0 }, // 34.0-40.0s pasir dibasahi
  { id: 11, a: 2400, b: 2592,  light: "day",    crowd: "sledge",  tau: T0 }, // 40.0-43.2s perjalanan belum selesai
  { id: 12, a: 2592, b: 2910,  light: "day",    crowd: "ramp",    tau: T0 }, // 43.2-48.5s sistem tanjakan, tali
  { id: 13, a: 2910, b: 3360,  light: "day",    crowd: "mystery", tau: T0 }, // 48.5-56.0s misteri hingga sekarang
  { id: 14, a: 3360, b: 3882,  light: "golden", crowd: "build",   tau: T0 }, // 56.0-64.7s 10 hingga 20 tahun
  { id: 15, a: 3882, b: 4200,  light: "golden", crowd: "chamber", tau: T0 }, // 64.7-70.0s bukan sekadar tumpukan batu
  { id: 16, a: 4200, b: 4380,  light: "golden", crowd: "chamber", tau: T0 }, // 70.0-73.0s makam Raja Khufu
  { id: 17, a: 4380, b: 4722,  light: "day",    crowd: "none",    tau: T0 }, // 73.0-78.7s batu kapur putih berkilau
  { id: 18, a: 4722, b: 5064,  light: "day",    crowd: "modern",  tau: T0 }, // 78.7-84.4s ribuan tahun berlalu
  { id: 19, a: 5064, b: TOTAL, light: "golden", crowd: "modern",  tau: T0 }, // 84.4-94.02s mahakarya sebesar ini
];

export const XFADE: Record<number, number> = { 3: 20, 6: 20, 8: 20, 9: 20, 12: 20, 14: 20, 15: 24, 17: 20, 18: 24 };
export const FLASH_AT = 192;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mixC = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3,
  look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k,
  roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 44, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mixC(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 48)));
  }
  return cur;
};
const T = (f: number) => f / FPS;

const KICKS: [number, number][] = [
  [10.2, 0.25], // 146 meter!
  [26.4, 0.20], // quarry strike
  [28.5, 0.20], // quarry strike 2
  [35.4, 0.16], // water pour
  [45.5, 0.18], // ramp haul
  [58.5, 0.22], // block set
  [75.8, 0.20], // white limestone reveal
];
const kickAt = (f: number) => {
  let s = 0;
  for (const [tk, amp] of KICKS) {
    const df = f - Math.round(tk * FPS);
    if (df >= 0 && df < 14) s += amp * (1 - df / 14) * (df % 2 ? -1 : 1);
  }
  return s;
};
const dolly = (pos: V3, look: V3, k: number, opt?: Partial<Cam>): Shot => ({
  pos: pos.map((v, i) => v + (look[i] - v) * k) as V3, look, ...opt,
});
const pushK = (f: number, f0: number, rate: number, punch = 0, span = 60) => {
  const df = Math.max(0, f - f0);
  return df * rate + punch * smooth(df / span);
};

const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: (f) => dolly([45, 5, 118], [0, 26, 0], pushK(f, 0, 0.0009), { fov: 46, roll: -0.025 }) },
    { f: 84, dur: 70, s: (f) => dolly([38, 6.5, 108], [0, 32, 0], pushK(f, 84, 0.0010), { fov: 44, roll: 0.025 }) },
  ],
  2: [
    { f: 168, s: (f) => dolly([-56, 3.0, 80], [0, 28, 0], pushK(f, 168, 0.0009), { fov: 50, roll: 0.03 }) },
    { f: 210, cut: true, s: (f) => dolly([-48, 3.5, 72], [0, 26, 0], pushK(f, 210, 0.0011), { fov: 48, roll: -0.02 }) },
  ],
  3: [
    { f: 390, s: (f) => dolly([115, 58, 130], [0, 18, 0], pushK(f, 390, 0.0010), { fov: 56 }) },
  ],
  4: [
    { f: 570, s: (f) => dolly([0, 3.5, 92], [0, 44, 0], pushK(f, 570, 0.0016, 0.04, 48), { fov: 52, roll: 0.035 }) },
  ],
  5: [
    { f: 780, s: (f) => dolly([74, 22, 102], [0, 22, 0], pushK(f, 780, 0.0010), { fov: 48, roll: -0.02 }) },
  ],
  6: [
    { f: 924, s: (f) => dolly([3.2, 2.1, 80.5], [0, 1.4, 74], pushK(f, 924, 0.0012), { fov: 40, roll: 0.025 }) },
  ],
  7: [
    { f: 1110, s: (f) => dolly([-2.8, 1.8, 79], [0, 1.3, 74], pushK(f, 1110, 0.0010), { fov: 42 }) },
    { f: 1290, dur: 80, s: (f) => dolly([-14, 4.5, 86], [0, 26, 0], pushK(f, 1290, 0.0012), { fov: 52, roll: -0.03 }) },
  ],
  8: [
    { f: 1500, s: (f) => dolly([QUARRY_AT[0] + 15, 3.6, QUARRY_AT[2] + 12], [QUARRY_AT[0] + 4, 1.5, QUARRY_AT[2] - 2], pushK(f, 1500, 0.0010), { fov: 44 }) },
    { f: 1650, cut: true, s: (f) => dolly([QUARRY_AT[0] + 9, 1.6, QUARRY_AT[2] + 6.5], [QUARRY_AT[0] + 5, 1.1, QUARRY_AT[2] + 1], pushK(f, 1650, 0.0013), { fov: 38, roll: 0.03 }) },
  ],
  9: [
    {
      f: 1800,
      s: (f) => {
        const g = gizaAt(9, T(f)).sledge;
        return dolly([g.x + 5.5, 3.0, g.z + 15.5], [g.x + 4.5, 1.2, g.z], pushK(f, 1800, 0.0009), { fov: 48 });
      },
    },
  ],
  10: [
    {
      f: 2040,
      s: (f) => {
        const g = gizaAt(10, T(f)).sledge;
        return dolly([g.x + 3.8, 2.2, g.z + 11.0], [g.x + 2.8, 1.0, g.z], pushK(f, 2040, 0.0010), { fov: 46, roll: -0.025 });
      },
    },
    {
      f: 2220,
      dur: 60,
      s: (f) => {
        const g = gizaAt(10, T(f)).sledge;
        return dolly([g.x + 6.5, 3.0, g.z + 14.0], [g.x + 3.0, 1.2, g.z], pushK(f, 2220, 0.0011), { fov: 48, roll: 0.02 });
      },
    },
  ],
  11: [
    { f: 2400, s: (f) => dolly([38, 3.5, 126], [20, 18, 30], pushK(f, 2400, 0.0011), { fov: 50 }) },
  ],
  12: [
    // Camera stays strictly outside & above the right side of the ramp (+X = 46..52)
    {
      f: 2592,
      s: (f) => {
        const g = gizaAt(12, T(f)).sledge;
        return dolly([48, g.y + 5.5, g.z + 14], [28, g.y + 1.5, g.z - 2], pushK(f, 2592, 0.0009), { fov: 48 });
      },
    },
  ],
  13: [
    // Overseer shrugging on the desert floor beside the ramp (x=36, z=84), looking toward ramp
    { f: 2910, s: (f) => dolly([44, 2.5, 94], [34, 2.2, 82], pushK(f, 2910, 0.0010), { fov: 46, roll: 0.025 }) },
  ],
  14: [
    { f: 3360, s: (f) => dolly([74, 24, 96], [0, 26, 0], pushK(f, 3360, 0.0012), { fov: 50, roll: -0.025 }) },
  ],
  15: [
    // Approach cutaway King's Chamber at [0, 14, 52]
    { f: 3882, s: (f) => dolly([14, 18, 76], [0, 16, 52], pushK(f, 3882, 0.0014), { fov: 46 }) },
  ],
  16: [
    // Cleanly in front of chamber (z=65 -> z=52), never clipping sarcophagus
    { f: 4200, s: (f) => dolly([2.4, 16.4, 64.5], [0, 15.6, 52], pushK(f, 4200, 0.0010), { fov: 44, roll: 0.02 }) },
  ],
  17: [
    { f: 4380, s: (f) => dolly([-62, 10, 104], [0, 30, 0], pushK(f, 4380, 0.0012), { fov: 50, roll: -0.03 }) },
  ],
  18: [
    { f: 4722, s: (f) => dolly([22, 2.2, 98], [0, 22, 0], pushK(f, 4722, 0.0010), { fov: 52 }) },
  ],
  19: [
    { f: 5064, s: (f) => dolly([42, 6, 102], [0, 24, 0], pushK(f, 5064, -0.0009), { fov: 50, roll: 0.02 }) },
    { f: 5340, dur: 120, s: (f) => dolly([66, 18, 138], [0, 22, 0], pushK(f, 5340, -0.0008), { fov: 54, roll: 0 }) },
  ],
};

export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id] ?? CAMS[1], f);
  const k = kickAt(f);
  return k ? { ...c, pos: [c.pos[0] + k * 0.25, c.pos[1] + k * 0.45, c.pos[2]], roll: c.roll + k * 0.02 } : c;
};

// ---------------- DOF ----------------
export type Dof = { blur: number; focus: (id: number, f: number) => V3 };
const gFocus = (id: number, f: number): V3 => camAt(id, f).look;
const DOF: Record<number, Dof> = {
  1: { blur: 4, focus: () => [0, 28, 0] },
  2: { blur: 4, focus: () => [0, 26, 0] },
  3: { blur: 0, focus: () => [0, 20, 0] },
  4: { blur: 4, focus: () => [0, 32, 0] },
  5: { blur: 0, focus: () => [0, 24, 0] },
  6: { blur: 13, focus: () => [0, 1.5, 74] },
  7: { blur: 10, focus: gFocus },
  8: { blur: 11, focus: gFocus },
  9: { blur: 10, focus: gFocus },
  10: { blur: 13, focus: gFocus },
  11: { blur: 6, focus: () => [20, 12, 60] },
  12: { blur: 8, focus: gFocus },
  13: { blur: 12, focus: () => [34, 2.2, 82] },
  14: { blur: 4, focus: () => [0, 28, 0] },
  15: { blur: 8, focus: () => [0, 16, 52] },
  16: { blur: 10, focus: () => [0, 15.6, 52] },
  17: { blur: 4, focus: () => [0, 30, 0] },
  18: { blur: 8, focus: () => [0, 2, 76] },
  19: { blur: 0, focus: () => [0, 22, 0] },
};
export const dofAt = (f: number) => {
  const s = shotAt(f), d = DOF[s.id];
  return { cInf: d.blur, focus: (fr: number) => d.focus(s.id, fr) };
};
