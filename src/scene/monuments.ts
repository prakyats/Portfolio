import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { CHART, roadAt, TOWER, VAULT } from "./keyframes";
import { glowing, matte, stoneMaterial } from "./materials";
import { clamp, createRandom, lerp, riverX, smoothstep } from "./math";
import { addMesh, mergeMeshes, paintTexture, profile } from "./mesh";

const random = createRandom(4201);

export interface Monument {
  /** `progress` is the position on the journey; stop 1 is MaxOff, 2 the vault, and so on. */
  update(progress: number, time: number, cameraZ: number): void;
}

const pointLight = (scene: THREE.Scene, color: string, range: number, at: [number, number, number]) => {
  const light = new THREE.PointLight(color, 0, range, 1.5);
  light.position.set(...at);
  scene.add(light);
  return light;
};

/** MaxOff: one floor for each of its 17 feature modules. The lights come on as you arrive. */
function createTower(scene: THREE.Scene, stone: THREE.Material): Monument {
  const FLOORS = 17;
  const windows = paintTexture(512, 32, (g) => {
    g.fillStyle = "#120d08";
    g.fillRect(0, 0, 512, 32);
    for (let i = 0; i < 32; i++) {
      const v = random();
      g.fillStyle = v < 0.2 ? "#2b1d10" : `rgb(255,${Math.floor(190 + v * 40)},${Math.floor(110 + v * 70)})`;
      g.fillRect(i * 16 + 2, 3, 12, 26);
    }
  });
  const lights = Array.from({ length: FLOORS }, (_, i) => {
    const floor = new THREE.Group();
    const width = 13 - i * 0.22 - (i > 11 ? 1.6 : 0);
    floor.position.set(TOWER.x, 0.4 + i * 2.62, TOWER.z);
    floor.rotation.y = 0.35 + i * 0.045;
    scene.add(floor);
    addMesh(floor, new RoundedBoxGeometry(width, 1.42, width, 2, 0.12), stone, { at: [0, 0.7, 0] });
    const glass = glowing("#ffffff", 1, { map: windows });
    addMesh(floor, new THREE.BoxGeometry(width * 0.86, 1.22, width * 0.86), glass, { at: [0, 2, 0], shadow: false });
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]])
      addMesh(floor, new THREE.BoxGeometry(0.7, 1.3, 0.7), stone, { at: [x * width * 0.43, 2, z * width * 0.43] });
    return glass;
  });
  addMesh(scene, new RoundedBoxGeometry(19, 2.2, 19, 2, 0.2), stone, { at: [TOWER.x, -0.2, TOWER.z] }).rotation.y = 0.35;
  const spill = pointLight(scene, "#ffb060", 60, [TOWER.x - 9, 9, TOWER.z + 9]);

  return {
    update(progress) {
      const lit = smoothstep(0.35, 1.05, progress) * FLOORS * 1.06;
      lights.forEach((glass, i) => glass.color.setScalar(0.05 + 1.75 * smoothstep(i, i + 1.2, lit)));
      spill.intensity = 260 * smoothstep(0.4, 1, progress) * (1 - smoothstep(1.8, 2.6, progress));
    },
  };
}

/** A small illustrated photograph: a horizon, a sun and a few friends. */
function photograph(index: number) {
  const palettes = [["#f7b267", "#e4572e", "#3b2c3f"], ["#8fc1d4", "#f2e3bc", "#2f6f73"], ["#f3c6a5", "#c8553d", "#45313a"], ["#2c3e5c", "#e39774", "#111c2c"], ["#bcd8c1", "#f1dca7", "#3d6b4f"]];
  const [top, bottom, ink] = palettes[index % palettes.length];
  const texture = paintTexture(256, 300, (g) => {
    g.fillStyle = "#f6efe2";
    g.fillRect(0, 0, 256, 300);
    g.beginPath();
    g.rect(16, 16, 224, 216);
    g.clip();
    const sky = g.createLinearGradient(0, 16, 0, 200);
    sky.addColorStop(0, top);
    sky.addColorStop(1, bottom);
    g.fillStyle = sky;
    g.fillRect(0, 0, 256, 240);
    g.fillStyle = "#fff6dd";
    g.beginPath();
    g.arc(70 + index * 25, 92, 19, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = ink;
    g.globalAlpha = 0.55;
    g.beginPath();
    g.moveTo(0, 170);
    for (let x = 0; x <= 256; x += 8) g.lineTo(x, 160 - 26 * Math.sin(x * 0.02 + index * 2) - 9 * Math.sin(x * 0.06 + index));
    g.lineTo(256, 240);
    g.lineTo(0, 240);
    g.fill();
    g.globalAlpha = 1;
    g.fillRect(0, 206, 256, 40);
    const friends = 3 + (index % 3);
    for (let i = 0; i < friends; i++) {
      const x = 128 + (i - (friends - 1) / 2) * 30;
      const height = 40 + ((i * 7 + index * 5) % 14);
      g.beginPath();
      g.arc(x, 210 - height, 8.5, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.ellipse(x, 214, 11, height - 10, 0, Math.PI, 0);
      g.fill();
    }
  });
  texture.anisotropy = 4;
  return texture;
}

/** Group Memory Vault: a ring you sail through, hung with photographs. */
function createVault(scene: THREE.Scene, stone: THREE.Material): Monument {
  const inner = 11.6;
  const outer = 16;
  const depth = 2.6;
  const bevel = 0.3;
  const ring = new THREE.LatheGeometry(
    profile([[inner, -depth], [outer - bevel, -depth], [outer, -depth + bevel], [outer, depth - bevel], [outer - bevel, depth], [inner + bevel, depth], [inner, depth - bevel], [inner, -depth]]),
    128,
  );
  ring.rotateX(Math.PI / 2);
  addMesh(scene, ring, stone, { at: [VAULT.x, VAULT.y, VAULT.z] });
  addMesh(scene, new THREE.TorusGeometry(inner - 0.02, 0.07, 8, 128), glowing("#ffc27a", 3), { at: [VAULT.x, VAULT.y, VAULT.z + 1.4], shadow: false });

  const print = new THREE.PlaneGeometry(2.5, 2.93);
  const wire = matte("#c9c2b4", 0.6);
  const hanging = [[0.32, 7.6], [0.72, 8.6], [1.12, 7.1], [1.57, 8.4], [2.02, 7.1], [2.42, 8.6], [2.82, 7.6]];
  const photos = hanging.map(([angle, reach], i) => {
    const x = Math.cos(angle) * reach;
    const y = VAULT.y + Math.sin(angle) * reach * 0.92;
    const anchor = VAULT.y + Math.sqrt(inner * inner - x * x);
    const wireLength = Math.max(0.1, anchor - y - 1.4);
    const group = new THREE.Group();
    group.position.set(VAULT.x + x, anchor, VAULT.z + (i % 2 ? 0.9 : -0.9));
    scene.add(group);
    addMesh(group, new THREE.CylinderGeometry(0.018, 0.018, wireLength, 5), wire, { at: [0, -wireLength / 2, 0], shadow: false });
    const paper = glowing("#ffffff", 1, { map: photograph(i), side: THREE.DoubleSide });
    addMesh(group, print, paper, { at: [0, y - anchor, 0], shadow: false });
    return { group, paper };
  });
  const spill = pointLight(scene, "#ffb977", 50, [VAULT.x, 9, VAULT.z + 4]);

  return {
    update(progress, time) {
      const awake = smoothstep(1.3, 1.95, progress);
      photos.forEach(({ group, paper }, i) => {
        group.rotation.set(0, Math.sin(time * 0.4 + i) * 0.16, Math.sin(time * 0.5 + i * 2) * 0.025);
        paper.color.setScalar(0.22 + 0.62 * awake);
      });
      spill.intensity = 230 * awake * (1 - smoothstep(2.9, 3.4, progress));
    },
  };
}

/** LeadLink: a pipeline of gates that light one after another. */
function createGates(scene: THREE.Scene, stone: THREE.Material): Monument {
  const gates = Array.from({ length: 8 }, (_, i) => {
    const z = -172 - i * 8.5;
    const height = 11 + i * 1.5;
    const half = 6.6 + i * 0.35;
    const gate = new THREE.Group();
    gate.position.set(riverX(z), 0, z);
    scene.add(gate);
    const strip = glowing("#ffffff");
    for (const side of [-1, 1]) {
      addMesh(gate, new RoundedBoxGeometry(2.1, height + 4, 2.6, 2, 0.14), stone, { at: [side * (half + 1), height / 2 - 2, 0] });
      addMesh(gate, new THREE.BoxGeometry(0.07, height - 0.6, 0.16), strip, { at: [side * (half - 0.06), height / 2, 0], shadow: false });
    }
    addMesh(gate, new RoundedBoxGeometry(half * 2 + 5.6, 2, 3, 2, 0.16), stone, { at: [0, height + 0.9, 0] });
    addMesh(gate, new THREE.BoxGeometry(half * 2 - 0.1, 0.07, 0.16), strip, { at: [0, height - 0.16, 0], shadow: false });
    return strip;
  });
  const spill = pointLight(scene, "#ffb468", 36, [0, 7, -172]);

  return {
    update(progress, _time, cameraZ) {
      gates.forEach((strip, i) => {
        const on = smoothstep(2.45 + i * 0.09, 2.6 + i * 0.09, progress);
        strip.color.set("#ffb765").multiplyScalar(0.12 + 3 * on);
      });
      spill.intensity = 130 * smoothstep(2.4, 3, progress) * (1 - smoothstep(3.9, 4.2, progress));
      spill.position.set(riverX(cameraZ - 24), 7, cameraZ - 24);
    },
  };
}

function createBus(scene: THREE.Scene) {
  const bus = new THREE.Group();
  scene.add(bus);
  addMesh(bus, new RoundedBoxGeometry(6.4, 2.5, 2.3, 4, 0.3), matte("#b5432b", 0.45), { at: [0, 1.75, 0] });
  addMesh(bus, new RoundedBoxGeometry(5.9, 0.16, 1.9, 2, 0.06), matte("#e9e0d0", 0.5), { at: [0, 3.05, 0] });
  const glass = glowing("#ffe0ae", 2.4);
  for (let i = 0; i < 5; i++) addMesh(bus, new THREE.BoxGeometry(0.92, 0.92, 2.36), glass, { at: [-2.3 + i * 1.12, 2.15, 0], shadow: false });
  addMesh(bus, new THREE.BoxGeometry(0.1, 1.05, 1.9), glass, { at: [3.18, 2.1, 0], shadow: false });
  const tyre = matte("#15181c", 0.9);
  for (const x of [-2, 2])
    for (const z of [-1, 1]) addMesh(bus, new THREE.CylinderGeometry(0.5, 0.5, 0.35, 18).rotateX(Math.PI / 2), tyre, { at: [x, 0.55, z] });
  const lamp = glowing("#fff1cf", 7);
  for (const z of [-0.75, 0.75]) addMesh(bus, new THREE.SphereGeometry(0.17, 10, 8), lamp, { at: [3.2, 1.1, z], shadow: false });
  const beam = new THREE.PointLight("#ffd9a0", 90, 26, 1.7);
  beam.position.set(5, 2, 1);
  bus.add(beam);
  return bus;
}

/** Where the viaduct's piers stand, and how wide they are at the water. */
export const PIERS = [-70, -38, -6, 26, 58];
export const PIER_RADIUS = 2.3;

/** Safar Saathi: a road across the valley, and a bus that is always on its way. */
function createViaduct(scene: THREE.Scene, stone: THREE.Material): Monument {
  const SEGMENTS = 46;
  const deck = new THREE.InstancedMesh(new RoundedBoxGeometry(3.75, 1.1, 6, 2, 0.1), stone, SEGMENTS);
  const parapet = new THREE.InstancedMesh(new THREE.BoxGeometry(3.75, 0.7, 0.3), stone, SEGMENTS * 2);
  const place = new THREE.Object3D();
  for (let i = 0; i < SEGMENTS; i++) {
    const x = (i - SEGMENTS / 2 + 0.5) * 3.6;
    const here = roadAt(x);
    const ahead = roadAt(x + 1);
    place.rotation.set(0, -Math.atan2(ahead.z - here.z, 1), Math.atan2(ahead.y - here.y, 1));
    place.position.copy(here);
    place.updateMatrix();
    deck.setMatrixAt(i, place.matrix);
    [-2.8, 2.8].forEach((side, s) => {
      place.position.set(here.x, here.y + 0.85, here.z + side);
      place.updateMatrix();
      parapet.setMatrixAt(i * 2 + s, place.matrix);
    });
  }
  for (const mesh of [deck, parapet]) {
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    scene.add(mesh);
  }
  for (const x of PIERS) {
    const { y, z } = roadAt(x);
    addMesh(scene, new THREE.CylinderGeometry(1.25, PIER_RADIUS, y + 6, 4, 1).rotateY(Math.PI / 4), stone, { at: [x, (y - 6.6) / 2, z] });
    addMesh(scene, new RoundedBoxGeometry(5, 1.3, 5.4, 2, 0.15), stone, { at: [x, y - 1, z] });
  }
  const post = matte("#2a3036");
  const bulb = glowing("#ffc88a", 4);
  for (let x = -66; x <= 78; x += 12) {
    const { y, z } = roadAt(x);
    addMesh(scene, new THREE.CylinderGeometry(0.05, 0.07, 3, 6), post, { at: [x, y + 2, z - 2.8], shadow: false });
    addMesh(scene, new THREE.SphereGeometry(0.17, 10, 8), bulb, { at: [x, y + 3.5, z - 2.8], shadow: false });
  }

  const bus = createBus(scene);
  let arrivedAt: number | null = null;
  return {
    update(progress, time) {
      // The crossing starts as you approach, so the bus is always there to be seen.
      if (progress < 3.2 || progress > 5) arrivedAt = null;
      else arrivedAt ??= time;
      const travelled = (time - (arrivedAt ?? 0)) * 6;
      const x = ((travelled + 34) % 112) - 56;
      const here = roadAt(x);
      const ahead = roadAt(x + 1);
      bus.position.set(here.x, here.y + 0.52, here.z + 0.9);
      bus.rotation.y = -Math.atan2(ahead.z - here.z, 1);
    },
  };
}

const CHART_TURN = -0.25;
export const COLUMN_RADIUS = 1.3;

/** Money Mentor's columns, in the chart's own space. */
const chartGrid = Array.from({ length: 15 * 9 }, (_, n) => {
  const i = Math.floor(n / 9) - 7;
  const j = (n % 9) - 4;
  return { i, j, x: i * 2.36 + (j % 2 ? 1.18 : 0), z: j * 2.04 };
});

/** The same columns, as positions in the valley. */
export const chartFootprint = () =>
  chartGrid.map(({ x, z }) => new THREE.Vector3(x, 0, z).applyEuler(new THREE.Euler(0, CHART_TURN, 0)).add(new THREE.Vector3(CHART.x, 0, CHART.z)));

/** Money Mentor: stone columns that climb like a chart, with the trend line in light. */
function createChart(scene: THREE.Scene, stone: THREE.Material): Monument {
  const chart = new THREE.Group();
  chart.position.set(CHART.x, 0, CHART.z);
  chart.rotation.y = CHART_TURN;
  scene.add(chart);

  const columns = chartGrid.map(({ i, j, x, z }) => {
    const t = (i + 7) / 14;
    const falloff = 1 - Math.pow(Math.abs(j) / 5.2, 2);
    const height = 1.2 + falloff * (2 + 15 * Math.pow(t, 1.6) + 2.6 * Math.sin(i * 1.4)) * (0.82 + 0.3 * random());
    return { x, z, height: Math.max(0.6, j === 0 ? height * 1.12 : height), onTrend: j === 0 };
  });
  const pillars = new THREE.InstancedMesh(new THREE.CylinderGeometry(COLUMN_RADIUS, COLUMN_RADIUS, 1, 6), stone, columns.length);
  const caps = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.31, 1.31, 0.16, 6), glowing("#ffb45e", 2.2), 15);
  const place = new THREE.Object3D();
  let cap = 0;
  columns.forEach(({ x, z, height, onTrend }, i) => {
    place.position.set(x, height / 2 - 2, z);
    place.scale.set(1, height + 4, 1);
    place.updateMatrix();
    pillars.setMatrixAt(i, place.matrix);
    if (onTrend) {
      place.position.y = height + 0.1;
      place.scale.setScalar(1);
      place.updateMatrix();
      caps.setMatrixAt(cap++, place.matrix);
    }
  });
  pillars.castShadow = pillars.receiveShadow = true;
  pillars.frustumCulled = caps.frustumCulled = false;
  chart.add(pillars, caps);

  return {
    update(progress) {
      chart.scale.y = lerp(0.12, 1, smoothstep(4.25, 5, clamp(progress, 0, 7)));
    },
  };
}

export function createMonuments(scene: THREE.Scene): Monument[] {
  const stone = stoneMaterial();
  const monuments = [createTower, createVault, createGates, createViaduct, createChart].map((create) => create(scene, stone));
  mergeMeshes(scene, stone);
  return monuments;
}
