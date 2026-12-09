// Procedural Ancient Egypt & Great Pyramid of Giza set + animated props (quarry, wooden sledge + wet sand,
// hypothetical construction ramp, stepped core pyramid, gleaming white Tura limestone casing + golden apex,
// and Khufu's granite burial chamber cutaway). Built from geometry + Canvas2D textures (no external assets).
import * as THREE from "three";
import { Batch, boxGeo, quad, tri, V, lam, Kit } from "./build";
import { ctex, stoneHD } from "./paint";

export const PYR_AT: [number, number, number] = [0, 0, 0];
export const PYR_BASE = 92;   // 92 m base -> 58.5 m height (146.6 / 230.33 = 0.6365 ratio)
export const PYR_H = 58.5;
export const QUARRY_AT: [number, number, number] = [-120, 0, -45];
export const SLEDGE_PATH_Z = -70;

export type GizaPose = {
  /** 0..1 fraction of stepped core layers visible */
  buildFrac: number;
  /** show gleaming white Tura limestone casing + golden pyramidion */
  casing: boolean;
  /** show cutaway King's Chamber interior */
  interior: boolean;
  /** show hypothetical construction ramp */
  ramp: boolean;
  /** sledge world position [x, y, z] and yaw */
  sledge: { x: number; y: number; z: number; yaw: number; visible: boolean; wet: number };
  /** modern weathered era (removes top cap slightly) */
  modern: boolean;
};

const sandTex = () => ctex("sandHD", 512, 512, (g) => {
  g.fillStyle = "#e3be82";
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4000; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1 * 512;
    const y = (Math.sin(i * 78.233) * 43758.5453 % 1 + 1) % 1 * 512;
    g.fillStyle = i % 3 === 0 ? "rgba(186,142,84,0.22)" : "rgba(248,224,174,0.22)";
    g.fillRect(x, y, 3, 2);
  }
  // subtle wind ripples
  g.strokeStyle = "rgba(176,130,72,0.16)";
  g.lineWidth = 2;
  for (let y = 16; y < 512; y += 28) {
    g.beginPath();
    for (let x = 0; x <= 512; x += 32) {
      const yy = y + Math.sin(x * 0.03 + y) * 3;
      if (x === 0) g.moveTo(x, yy); else g.lineTo(x, yy);
    }
    g.stroke();
  }
});

const limestoneTex = () => stoneHD("gizaCoreHD", ["#d9b984", "#cfa970", "#e3c796", "#c49b62"], "#9c7848");
const whiteCasingTex = () => stoneHD("gizaWhiteHD", ["#f5efe2", "#ede5d4", "#faf6ec", "#e2d8c5"], "#cfc3ad");
const graniteTex = () => stoneHD("gizaGraniteHD", ["#b88368", "#a8745a", "#c79175", "#96644c"], "#6e4634");

const palmTree = (b: Batch, x: number, z: number, h: number, yaw: number) => {
  const trunk = lam("palmTrunk", () => ({ color: "#7a5234" }));
  const leaf = lam("palmLeaf", () => ({ color: "#4d8a3a", side: THREE.DoubleSide }));
  const m = new THREE.Matrix4().makeTranslation(x, 0, z).multiply(new THREE.Matrix4().makeRotationY(yaw));
  b.add(new THREE.CylinderGeometry(0.16, 0.28, h, 7).translate(0, h / 2, 0), trunk, m);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const lm = m.clone()
      .multiply(new THREE.Matrix4().makeTranslation(0, h, 0))
      .multiply(new THREE.Matrix4().makeRotationY(a))
      .multiply(new THREE.Matrix4().makeRotationX(0.55));
    b.add(new THREE.PlaneGeometry(0.55, 2.1).translate(0, 0, 1.05).rotateX(-Math.PI / 2), leaf, lm);
  }
};

export class GizaWorld {
  group = new THREE.Group();
  private tiers: THREE.Mesh[] = [];
  private casingGroup = new THREE.Group();
  private capMesh: THREE.Mesh;
  private modernCap: THREE.Mesh;
  private interiorGroup = new THREE.Group();
  private rampGroup = new THREE.Group();
  private sledgeGroup = new THREE.Group();
  private wetPatch: THREE.Mesh;

  constructor(_kit: Kit) {
    const R = this.group;
    const b = new Batch();
    const sand = lam("sandHD", () => ({ map: sandTex() }));
    const coreMat = lam("gizaCoreHD", () => ({ map: limestoneTex() }));
    const rockMat = lam("quarryRock", () => ({ color: "#cfa76e" }));
    const woodMat = lam("sledgeWood", () => ({ color: "#8c562c" }));
    const ropeMat = lam("ropeMat", () => ({ color: "#bfa06a" }));

    // ---- Desert plateau & distant dunes ----
    const gGeo = new THREE.PlaneGeometry(1400, 1400, 1, 1).rotateX(-Math.PI / 2);
    const uv = gGeo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 90, uv.getY(i) * 90);
    b.add(gGeo, sand);

    // Distant dunes / mesas around the plateau
    const duneCoords: [number, number, number, number, number][] = [
      [-180, -240, 140, 24, 90], [160, -260, 170, 28, 100], [260, -80, 110, 19, 130],
      [-260, 90, 130, 22, 140], [190, 190, 150, 20, 110], [-80, 240, 160, 18, 100],
    ];
    for (const [dx, dz, rw, rh, rd] of duneCoords) {
      const cone = new THREE.ConeGeometry(rw * 0.65, rh, 7).translate(dx, rh * 0.45, dz);
      cone.scale(1, 1, rd / rw);
      b.add(cone, sand);
    }

    // Palm oasis strip near distant canal (z = 210)
    for (let i = -5; i <= 5; i++) {
      palmTree(b, i * 26 + (i % 2) * 7, 195 + (i % 3) * 5, 6.5 + (i % 3) * 1.1, i * 0.9);
    }

    // ---- Limestone Quarry (QUARRY_AT: -120, 0, -45) ----
    const [qx, , qz] = QUARRY_AT;
    b.add(boxGeo(V(qx - 26, 0, qz - 22), V(qx - 10, 7.5, qz + 18), 3), rockMat);
    b.add(boxGeo(V(qx - 10, 0, qz - 22), V(qx - 2, 3.8, qz + 14), 2), rockMat);
    b.add(boxGeo(V(qx - 28, 0, qz - 28), V(qx + 12, 6.2, qz - 18), 3), rockMat);
    // Cut limestone blocks waiting in quarry
    for (const [bx, bz] of [[qx + 4, qz - 6], [qx + 8, qz - 3], [qx + 5, qz + 4], [qx + 11, qz + 6]]) {
      b.add(boxGeo(V(bx, 0, bz), V(bx + 2.4, 1.6, bz + 1.8), 1), coreMat);
    }

    b.build(R);

    // ---- Stepped Core Pyramid (12 tiers) ----
    const N_TIERS = 12;
    const pyrGroup = new THREE.Group();
    for (let i = 0; i < N_TIERS; i++) {
      const u0 = i / N_TIERS;
      const u1 = (i + 1) / N_TIERS;
      const w0 = PYR_BASE * (1 - u0 * 0.94);
      const w1 = PYR_BASE * (1 - u1 * 0.94);
      const h = PYR_H / N_TIERS;
      const y = i * h;
      const geo = new THREE.CylinderGeometry((w1 / 2) * Math.SQRT2, (w0 / 2) * Math.SQRT2, h, 4, 1);
      geo.rotateY(Math.PI / 4);
      geo.translate(0, y + h / 2, 0);
      const mesh = new THREE.Mesh(geo, coreMat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.tiers.push(mesh);
      pyrGroup.add(mesh);
    }
    R.add(pyrGroup);

    // ---- Modern slightly eroded apex ----
    const modGeo = new THREE.BoxGeometry(8.5, 2.2, 8.5).translate(0, PYR_H - 3.5, 0);
    this.modernCap = new THREE.Mesh(modGeo, coreMat);
    this.modernCap.castShadow = true;
    this.modernCap.receiveShadow = true;
    R.add(this.modernCap);

    // ---- White Tura Limestone Smooth Casing + Golden Pyramidion ----
    const whiteMat = lam("gizaWhiteHD", () => ({ map: whiteCasingTex(), side: THREE.DoubleSide }));
    const goldMat = lam("goldApex", () => ({ color: "#f2c649", emissive: "#b88218", emissiveIntensity: 0.45 }));
    const casingH = PYR_H * 0.91;
    const casingGeo = new THREE.ConeGeometry((PYR_BASE / 2) * Math.SQRT2 * 1.004, PYR_H * 1.005, 4, 1);
    casingGeo.rotateY(Math.PI / 4);
    casingGeo.translate(0, (PYR_H * 1.005) / 2, 0);
    const casingMesh = new THREE.Mesh(casingGeo, whiteMat);
    casingMesh.castShadow = true;
    casingMesh.receiveShadow = true;
    this.casingGroup.add(casingMesh);

    const capH = PYR_H - casingH;
    const capR = (PYR_BASE * (1 - 0.91)) / 2 * Math.SQRT2 * 1.02;
    const capGeo = new THREE.ConeGeometry(capR, capH + 0.5, 4, 1);
    capGeo.rotateY(Math.PI / 4);
    capGeo.translate(0, casingH + (capH + 0.5) / 2, 0);
    this.capMesh = new THREE.Mesh(capGeo, goldMat);
    this.casingGroup.add(this.capMesh);
    this.casingGroup.visible = false;
    R.add(this.casingGroup);

    // ---- Cutaway Interior King's Chamber (for shots 15-16) ----
    const granMat = lam("gizaGraniteHD", () => ({ map: graniteTex(), side: THREE.DoubleSide }));
    const sarcMat = lam("sarcophagus", () => ({ color: "#8c5c4a" }));
    const ib = new Batch();
    const cx = 0, cy = 14, cz = 52;
    ib.add(boxGeo(V(cx - 6, cy - 0.5, cz - 5), V(cx + 6, cy, cz + 5), 1), granMat);       // floor
    ib.add(boxGeo(V(cx - 6, cy, cz - 5), V(cx + 6, cy + 5.5, cz - 4.4), 1), granMat);    // back wall
    ib.add(boxGeo(V(cx - 6, cy, cz - 5), V(cx - 5.4, cy + 5.5, cz + 5), 1), granMat);    // left wall
    ib.add(boxGeo(V(cx + 5.4, cy, cz - 5), V(cx + 6, cy + 5.5, cz + 5), 1), granMat);    // right wall
    ib.add(boxGeo(V(cx - 6, cy + 5.5, cz - 5), V(cx + 6, cy + 6.3, cz + 5), 1), granMat); // ceiling
    ib.add(boxGeo(V(cx - 1.4, cy, cz - 0.8), V(cx + 1.4, cy + 1.15, cz + 0.8), 1), sarcMat);
    ib.build(this.interiorGroup);
    this.interiorGroup.visible = false;
    R.add(this.interiorGroup);

    // ---- Hypothetical Construction Ramp (shots 11-13, solid closed wedge outside base) ----
    const rb = new Batch();
    const rampMat = lam("rampEarth", () => ({ color: "#cfa368", side: THREE.DoubleSide }));
    const rampSide = lam("rampSide", () => ({ color: "#b5884d", side: THREE.DoubleSide }));
    // Sloped ramp rising from z = 115, y = 0 up to z = 46, y = 22
    const r0 = V(24, 0, 115), r1 = V(32, 0, 115), r2 = V(32, 22, 46), r3 = V(24, 22, 46);
    rb.add(quad(r0, r1, r2, r3), rampMat); // top slope
    rb.add(quad(r0, r3, V(24, 0, 46), r0), rampSide);
    rb.add(tri(r0, r3, V(24, 0, 46)), rampSide); // left side
    rb.add(tri(r1, V(32, 0, 46), r2), rampSide); // right side
    rb.add(boxGeo(V(24, 0, 44), V(32, 22, 46.2)), rampSide); // back vertical pier
    rb.build(this.rampGroup);
    this.rampGroup.visible = false;
    R.add(this.rampGroup);

    // ---- Wooden Sledge + Cut Block + Wet Sand Patch ----
    const sb = new Batch();
    // Two wooden runners
    sb.add(boxGeo(V(-2.2, 0.02, -0.95), V(2.2, 0.24, -0.65)), woodMat);
    sb.add(boxGeo(V(-2.2, 0.02, 0.65), V(2.2, 0.24, 0.95)), woodMat);
    // Crossbars
    for (const cx2 of [-1.4, 0, 1.4]) {
      sb.add(boxGeo(V(cx2 - 0.16, 0.24, -1.05), V(cx2 + 0.16, 0.4, 1.05)), woodMat);
    }
    // Limestone block on sledge
    sb.add(boxGeo(V(-1.35, 0.4, -0.85), V(1.35, 2.2, 0.85), 1), coreMat);
    // Ropes lashed around block + extending forward
    sb.add(boxGeo(V(-0.6, 0.38, -0.9), V(-0.48, 2.24, 0.9)), ropeMat);
    sb.add(boxGeo(V(0.48, 0.38, -0.9), V(0.6, 2.24, 0.9)), ropeMat);
    sb.add(boxGeo(V(1.35, 0.55, -0.55), V(12.0, 0.63, -0.47)), ropeMat);
    sb.add(boxGeo(V(1.35, 0.55, 0.47), V(12.0, 0.63, 0.55)), ropeMat);
    sb.build(this.sledgeGroup);
    // Wet sand patch in front of sledge (+X in sledge local space)
    const wetGeo = new THREE.PlaneGeometry(7.5, 2.6).rotateX(-Math.PI / 2).translate(5.5, 0.03, 0);
    this.wetPatch = new THREE.Mesh(wetGeo, lam("wetSand", () => ({ color: "#9c7240" })));
    this.wetPatch.receiveShadow = true;
    this.sledgeGroup.add(this.wetPatch);
    this.sledgeGroup.visible = false;
    R.add(this.sledgeGroup);
  }

  pose(p: GizaPose) {
    const nShow = Math.max(1, Math.round(p.buildFrac * this.tiers.length));
    for (let i = 0; i < this.tiers.length; i++) {
      this.tiers[i].visible = !p.casing && i < nShow;
    }
    this.casingGroup.visible = p.casing;
    this.modernCap.visible = !p.casing && !p.modern && p.buildFrac >= 0.99;
    this.interiorGroup.visible = p.interior;
    this.rampGroup.visible = p.ramp;
    this.sledgeGroup.visible = p.sledge.visible;
    if (p.sledge.visible) {
      this.sledgeGroup.position.set(p.sledge.x, p.sledge.y, p.sledge.z);
      this.sledgeGroup.rotation.set(0, p.sledge.yaw, 0);
      this.wetPatch.visible = p.sledge.wet > 0.05;
      this.wetPatch.scale.set(0.4 + 0.6 * p.sledge.wet, 1, 1);
    }
  }
}
