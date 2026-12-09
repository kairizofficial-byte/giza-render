// The Giza cast as lit flat cards in the 3D world: canvas pool, yaw billboards shaded by cardShade(),
// soft multiply contact blobs, unlit effect cards on NOINK layer.
// stage(id, t, cam) places Pharaoh Khufu, quarry workers, sledge haulers, water pourer, ramp crew,
// confused architect (mystery), builders, chamber guard, and modern visitors.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, INK, SKINS, fxBurst, fxSplash, fxPuff, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts } from "./toon";
import { SHOTS, gizaAt } from "./story";
import { QUARRY_AT, SLEDGE_PATH_Z } from "./giza";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216;
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = rt ? Math.min(rt.width, rt.height) / 1080 : Math.min(r.domElement.width, r.domElement.height) / 1080; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false;
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    }
    else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; fwd: THREE.Vector3; sun?: THREE.Vector3 };
export type Stage = { places: Place[]; fx: FxPlace[] };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : d < 45 ? [240, 400, 0.4] : [150, 250, 0.25];

// ---------------- Ancient Egyptian & Modern Outfits ----------------
const WORKER = (v: number): Outfit => ({
  jacket: ["#d9a466", "#c98f52", "#e3ba82", "#b87c44"][v % 4],
  pants: "#f2ead8", // white linen shendyt
  boots: "#8a5a34",
  hat: "hair",
  hair: "#221a16",
  skin: SKINS[(v + 1) % 4],
  ...(v % 4 === 2 ? { moustache: "#221a16" } : {}),
});
const WORKERS = Array.from({ length: 10 }, (_, v) => WORKER(v));
const OVERSEER: Outfit = {
  jacket: "#f5efe2",
  pants: "#e8dfc8",
  boots: "#6a4228",
  hat: "beanie",
  cap: "#2f6a9a",
  sash: "#d4a843",
  skin: SKINS[2],
  build: "stout",
};
const KHUFU: Outfit = {
  jacket: "#f5efe2",
  pants: "#e8d6a8",
  boots: "#b5852a",
  hat: "crown",
  sash: "#f2c445",
  buttons: "#f2c445",
  moustache: "#221a16",
  skin: SKINS[2],
  build: "stout",
};
const TOURIST = Array.from({ length: 6 }, (_, v): Outfit => ({
  jacket: ["#e85d75", "#3fb0c9", "#f2c14e", "#6bbf59", "#8e6ad8", "#f08a2c"][v],
  pants: "#3b5b9a",
  boots: "#f4f1ea",
  hat: v % 2 === 0 ? "cap" : "hair",
  cap: ["#2f6fb5", "#e2453c", "#f2c14e"][v % 3],
  hair: "#4a3020",
  skin: SKINS[v % 4],
}));

const lidAt = (t: number, i: number) => {
  const per = 2.6 + hh(i, 3) * 2.4;
  const u = (t + hh(i, 7) * per) % per;
  return u < 0.14 ? Math.sin((u / 0.14) * Math.PI) : 0;
};
const cue = <T>(t: number, cs: [number, T][]): T => {
  let out = cs[0][1];
  for (const [tc, v] of cs) if (t >= tc) out = v;
  return out;
};

type CastMeta = { i: number; o: Outfit; okey: string };
const person = (cam: CamInfo, m: CastMeta, x: number, y: number, z: number,
  view: "front" | "left" | "right", fo: FrontOpts, so?: SideOpts, scale = 1, roll = 0): Place => {
  const d = Math.hypot(cam.pos.x - x, cam.pos.y - y, cam.pos.z - z);
  const [cw, ch, k] = tier(d);
  const key = view === "front"
    ? `${m.okey}|f|${m.i % 4}|${fo.mode}|${q(fo.phase ?? 0, 24)}|${fo.expr}|${q(fo.look ?? 0, 8)}|${q(Number(fo.blink ?? 0), 6)}|${fo.arms ?? ""}|${q(fo.wave ?? 0, 12)}|${JSON.stringify(fo.prop ?? "")}|${q(fo.tilt ?? 0, 12)}`
    : `${m.okey}|s|${m.i % 4}|${q(so?.stride ?? 0, 24)}|${so?.expr ?? "neutral"}|${q(Number(so?.blink ?? 0), 6)}`;
  return {
    key,
    draw: (p) => {
      if (view === "front") bodyFront(p, m.o, fo);
      else bodySide(p, m.o, so ?? { stride: 0 });
    },
    x, y, z, scale, mirror: view === "left", roll, size: [cw, ch, k],
  };
};

const blob = (fx: FxPlace[], x: number, y: number, z: number, sc = 1) => {
  fx.push({
    key: "blob|c", cw: 64, ch: 64, draw: (p) => fxContact(p, "#5c4328"),
    x, y: y + 0.02, z, w: 0.72 * sc, h: 0.36 * sc, flat: true, soft: true,
  });
};

const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number): "front" | "left" | "right" => {
  const rx = cam.right.x, rz = cam.right.z;
  const dot = dx * rx + dz * rz;
  if (Math.abs(dot) < 0.2) return "front";
  return dot > 0 ? "right" : "left";
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const places: Place[] = [];
  const fx: FxPlace[] = [];
  const s = SHOTS[id - 1];
  const g = gizaAt(id, t);

  if (s.crowd === "khufu") {
    const expr: Expr = id === 6 ? cue(t, [[15.4, "stern"], [16.8, "grin"]]) : cue(t, [[18.5, "nervous"], [21.5, "stern"]]);
    places.push(person(cam, { i: 0, o: KHUFU, okey: "khufu" }, 0, 0, 74, "front", {
      mode: "stand", expr, blink: lidAt(t, 0), arms: id === 6 ? "point" : "shrug", look: id === 7 ? -0.4 : 0.2,
    }, undefined, 1.15));
    blob(fx, 0, 0, 74, 1.15);
    // Two royal guards flanking
    for (const [idx, gx] of [[-2.1, -1], [2.1, 1]] as const) {
      places.push(person(cam, { i: idx + 10, o: WORKERS[Math.round(idx) + 3], okey: "guard" + idx }, gx, 0, 73.2, "front", {
        mode: "stand", expr: id === 7 ? "nervous" : "stern", blink: lidAt(t, idx + 10), arms: "hold",
      }));
      blob(fx, gx, 0, 73.2);
    }
  }

  if (s.crowd === "quarry") {
    const [qx, , qz] = QUARRY_AT;
    const spots: [number, number][] = [[qx + 3.2, qz - 3], [qx + 6.5, qz + 1.5], [qx + 9.5, qz - 2], [qx + 4.8, qz + 6.5]];
    spots.forEach(([wx, wz], idx) => {
      const ph = (t * 1.4 + idx * 0.27) % 1;
      places.push(person(cam, { i: idx, o: WORKERS[idx], okey: "qw" + idx }, wx, 0, wz, "front", {
        mode: "stand", expr: "stern", blink: lidAt(t, idx), prop: ["hammer", ph],
      }));
      blob(fx, wx, 0, wz);
      if (ph < 0.15) {
        fx.push({
          key: `burst|${Math.round(ph * 20)}`, cw: 120, ch: 120,
          draw: (p) => fxBurst(p, ph / 0.15, "#fff1b8", 6, 12, 48),
          x: wx + 0.4, y: 1.0, z: wz + 0.3, w: 0.9, h: 0.9, soft: true,
        });
      }
    });
  }

  if (s.crowd === "sledge" || s.crowd === "wet") {
    const sx = g.sledge.x, sz = g.sledge.z;
    // 6 haulers pulling ropes in front of sledge (+X)
    for (let k = 0; k < 6; k++) {
      const row = Math.floor(k / 2), side = k % 2 === 0 ? -0.75 : 0.75;
      const wx = sx + 4.2 + row * 2.4;
      const wz = sz + side;
      const stride = Math.sin(t * 5.2 + k * 0.6) * 0.8;
      const expr: Expr = s.crowd === "wet" && t > 36.8 ? "relief" : "stern";
      const v = viewOf(cam, wx, wz, 1, 0);
      places.push(person(cam, { i: k + 20, o: WORKERS[k], okey: "sl" + k }, wx, 0, wz, v,
        { mode: "stroll", phase: (t * 0.9 + k * 0.15) % 1, expr, blink: lidAt(t, k + 20), tilt: 0.16 },
        { stride, expr, blink: lidAt(t, k + 20) },
      ));
      blob(fx, wx, 0, wz);
    }
    // Water pourer in front of sledge in shot 10
    if (s.crowd === "wet") {
      const px = sx + 3.0, pz = sz - 1.55;
      places.push(person(cam, { i: 99, o: OVERSEER, okey: "pourer" }, px, 0, pz, "front", {
        mode: "stand", expr: t > 35.5 ? "grin" : "neutral", blink: lidAt(t, 99), arms: "hold", tilt: 0.12,
      }));
      blob(fx, px, 0, pz);
      if (t > 34.8 && t < 38.2) {
        const u = ((t - 34.8) * 1.4) % 1;
        fx.push({
          key: `splash|${Math.round(u * 15)}`, cw: 160, ch: 120,
          draw: (p) => fxSplash(p, u),
          x: sx + 3.2, y: 0.35, z: sz - 0.3, w: 1.2, h: 0.9, soft: true,
        });
      }
    }
  }

  if (s.crowd === "ramp") {
    const sx = g.sledge.x, sz = g.sledge.z;
    for (let k = 0; k < 4; k++) {
      const wx = sx + (k % 2 === 0 ? -0.9 : 0.9);
      const wz = sz - 4.2 - Math.floor(k / 2) * 2.4;
      const wy = 22 * ((115 - wz) / (115 - 46));
      places.push(person(cam, { i: k + 40, o: WORKERS[k + 2], okey: "rmp" + k }, wx, wy, wz, "front", {
        mode: "stroll", phase: (t * 1.1 + k * 0.2) % 1, expr: "stern", blink: lidAt(t, k + 40), tilt: 0.14,
      }));
      blob(fx, wx, wy, wz);
    }
  }

  if (s.crowd === "mystery") {
    places.push(person(cam, { i: 50, o: OVERSEER, okey: "arch" }, 35, 0, 84, "front", {
      mode: "stand", expr: "nervous", blink: lidAt(t, 50), arms: "shrug", look: 0.3,
    }, undefined, 1.1));
    blob(fx, 35, 0, 84, 1.1);
  }

  if (s.crowd === "build") {
    for (let k = 0; k < 6; k++) {
      const bx = -12 + k * 5, by = 22 + (k % 2) * 4.8, bz = 24 - (k % 2) * 3;
      places.push(person(cam, { i: k + 60, o: WORKERS[k], okey: "bld" + k }, bx, by, bz, "front", {
        mode: "stand", expr: "grin", blink: lidAt(t, k + 60), arms: k % 2 === 0 ? "up" : "hold",
      }));
      blob(fx, bx, by, bz);
    }
  }

  if (s.crowd === "chamber") {
    places.push(person(cam, { i: 70, o: KHUFU, okey: "khufuCh" }, 2.6, 14, 52, "front", {
      mode: "stand", expr: "neutral", blink: lidAt(t, 70), arms: "point", look: -0.5,
    }));
    blob(fx, 2.6, 14, 52);
  }

  if (s.crowd === "modern") {
    for (let k = 0; k < 4; k++) {
      const tx = -6 + k * 4.2, tz = 76 + (k % 2) * 3.5;
      places.push(person(cam, { i: k + 80, o: TOURIST[k], okey: "tr" + k }, tx, 0, tz, "front", {
        mode: "stand", expr: "grin", blink: lidAt(t, k + 80), arms: k === 1 ? "point" : undefined,
      }));
      blob(fx, tx, 0, tz);
    }
  }

  return { places, fx };
};
