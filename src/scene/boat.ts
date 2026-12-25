import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { glowing, matte } from "./materials";
import { lerp, riverHeading, riverX, smoothstep } from "./math";
import { addMesh, profile } from "./mesh";

/** An outer and inner skin, swept along the length and pinched at both ends. */
function hullGeometry() {
  const ALONG = 28;
  const AROUND = 10;
  const positions: number[] = [];
  const indices: number[] = [];
  for (const skin of [1, 0.88]) {
    for (let i = 0; i <= ALONG; i++) {
      for (let j = 0; j <= AROUND; j++) {
        const t = (i / ALONG) * 2 - 1;
        const angle = (Math.PI * j) / AROUND;
        const width = 0.82 * Math.pow(1 - Math.pow(Math.abs(t), 2.6), 0.7) * skin;
        const rim = 0.55 + 0.75 * Math.pow(Math.abs(t), 3);
        const depth = Math.pow(Math.sin(angle), 0.6) * (rim + 0.28) * skin * (1 - 0.35 * Math.pow(Math.abs(t), 4));
        positions.push(Math.cos(angle) * width, rim - depth, t * 2.9 * (skin < 1 ? 0.96 : 1));
      }
    }
  }
  const perSkin = (ALONG + 1) * (AROUND + 1);
  for (let s = 0; s < 2; s++)
    for (let i = 0; i < ALONG; i++)
      for (let j = 0; j < AROUND; j++) {
        const a = s * perSkin + i * (AROUND + 1) + j;
        const b = a + AROUND + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function createBoat(scene: THREE.Scene) {
  const boat = new THREE.Group();
  scene.add(boat);
  const wood = matte("#4a3426", 0.75, THREE.DoubleSide);
  const dark = matte("#1e2126", 0.9);

  addMesh(boat, hullGeometry(), wood);
  for (const z of [-1.1, 0.9]) addMesh(boat, new RoundedBoxGeometry(1.35, 0.07, 0.34, 2, 0.02), wood, { at: [0, 0.42, z] });

  const cloak = new THREE.LatheGeometry(profile([[0.46, 0], [0.44, 0.2], [0.33, 0.6], [0.25, 0.88], [0.12, 1.02], [0, 1.05]]), 24);
  addMesh(boat, cloak, matte("#7d3a2c", 0.95), { at: [0, 0.44, 0.9] }).scale.z = 0.8;
  addMesh(boat, new THREE.SphereGeometry(0.17, 20, 16), dark, { at: [0, 1.6, 0.88] });

  const oar = new THREE.Group();
  oar.position.set(0.62, 0.86, 0.45);
  boat.add(oar);
  addMesh(oar, new THREE.CylinderGeometry(0.026, 0.032, 3, 8), wood, { at: [0, -0.35, 0] });
  addMesh(oar, new RoundedBoxGeometry(0.05, 0.7, 0.24, 2, 0.02), wood, { at: [0, -1.95, 0] });

  addMesh(boat, new THREE.CylinderGeometry(0.028, 0.04, 2.1, 8), wood, { at: [0, 1.7, -2.25] }).rotation.x = -0.16;
  addMesh(boat, new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), wood, { at: [0, 2.72, -2.6] }).rotation.x = Math.PI / 2;
  addMesh(boat, new THREE.ConeGeometry(0.2, 0.16, 8), dark, { at: [0, 2.56, -2.82] });
  addMesh(boat, new THREE.CylinderGeometry(0.15, 0.13, 0.05, 8), dark, { at: [0, 2.12, -2.82] });
  const flame = glowing("#ffb25e", 5);
  addMesh(boat, new THREE.CylinderGeometry(0.115, 0.1, 0.32, 10), flame, { at: [0, 2.31, -2.82], shadow: false });
  const lantern = new THREE.PointLight("#ff9d4d", 60, 34, 1.7);
  lantern.position.set(0, 2.2, -2.9);
  boat.add(lantern);

  return {
    position: boat.position,
    update(distance: number, progress: number, time: number) {
      const z = distance - 1.2 * Math.sin(time * 0.1);
      boat.position.set(riverX(z), Math.sin(time * 0.9) * 0.05 - 0.02, z);
      boat.rotation.set(Math.sin(time * 0.7) * 0.018, riverHeading(z), Math.sin(time * 0.8 + 1) * 0.03);
      const stroke = time * 1.05;
      oar.rotation.set(Math.sin(stroke) * 0.42, 0, 0.62 - Math.max(0, Math.cos(stroke)) * 0.24);
      const flicker = 1 + 0.1 * Math.sin(time * 9) * Math.sin(time * 5.3);
      lantern.intensity = lerp(62, 14, smoothstep(3, 7, progress)) * flicker;
      flame.color.set("#ffb25e").multiplyScalar(5 * flicker);
    },
  };
}
