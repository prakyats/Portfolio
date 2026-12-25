import * as THREE from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { atmosphere, glowing, landMaterial, skyMaterial, waterShader } from "./materials";
import { createRandom, lerp, smoothstep } from "./math";
import { addMesh } from "./mesh";

const random = createRandom(11);

/** Smooth value noise in two dimensions, for the shape of the hills. */
const noise2 = (() => {
  const values = Array.from({ length: 512 }, random);
  const at = (x: number, y: number) => values[(((x * 73 + y * 151) % 512) + 512) % 512];
  const ease = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => {
    const i = Math.floor(x);
    const j = Math.floor(y);
    const u = ease(x - i);
    const v = ease(y - j);
    return lerp(lerp(at(i, j), at(i + 1, j), u), lerp(at(i, j + 1), at(i + 1, j + 1), u), v);
  };
})();

function ridge(x: number, y: number) {
  let sum = 0;
  let weight = 1;
  let scale = 1;
  for (let octave = 0; octave < 5; octave++) {
    const crease = 1 - Math.abs(noise2(x * scale + octave * 9.7, y * scale + octave * 4.3) * 2 - 1);
    sum += crease * crease * weight;
    weight *= 0.5;
    scale *= 2.05;
  }
  return sum / 1.94;
}

function createHills(scene: THREE.Scene) {
  const geometry = new THREE.PlaneGeometry(520, 620, 150, 180);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, 0, -190);
  const points = geometry.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i);
    const z = points.getZ(i);
    const fromRiver = Math.abs(x);
    const rise = smoothstep(34, 170, fromRiver + 9 * Math.sin(z * 0.021));
    const beforeSea = smoothstep(-395, -315, z);
    const r = ridge(x * 0.013 + 5, z * 0.013);
    points.setY(i, -7 + rise * (16 + 112 * Math.pow(r, 1.7)) * beforeSea + smoothstep(26, 44, fromRiver) * 7.5 * r * beforeSea);
  }
  geometry.computeVertexNormals();
  addMesh(scene, geometry, landMaterial()).castShadow = false;
}

function createWater(scene: THREE.Scene, resolution: number) {
  const water = new Reflector(new THREE.PlaneGeometry(2400, 2400), {
    textureWidth: resolution,
    textureHeight: resolution,
    clipBias: 0.003,
    multisample: 0,
    shader: waterShader,
  });
  Object.assign((water.material as THREE.ShaderMaterial).uniforms, atmosphere);
  const reflect = water.onBeforeRender;
  water.onBeforeRender = (...args) => {
    // The camera is shifted sideways to leave room for text. Left and right swap in the
    // mirrored view, so the shift must too, or one side of the water has nothing to reflect.
    const projection = args[2].projectionMatrix.elements;
    projection[8] *= -1;
    atmosphere.uDetail.value = 0;
    reflect.apply(water, args);
    atmosphere.uDetail.value = 1;
    projection[8] *= -1;
  };
  water.rotation.x = -Math.PI / 2;
  water.position.z = -200;
  scene.add(water);
  return water;
}

/** Soft banks of mist. They live on layer 1 so the water does not reflect them. */
function createMist(scene: THREE.Scene) {
  const texture = new THREE.CanvasTexture(
    (() => {
      const canvas = document.createElement("canvas");
      canvas.width = 256;
      canvas.height = 128;
      const g = canvas.getContext("2d")!;
      for (let i = 0; i < 46; i++) {
        const x = 60 + random() * 136;
        const y = 52 + random() * 28;
        const r = 16 + random() * 36;
        const puff = g.createRadialGradient(x, y, 0, x, y, r);
        puff.addColorStop(0, "rgba(255,255,255,.13)");
        puff.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = puff;
        g.fillRect(0, 0, 256, 128);
      }
      return canvas;
    })(),
  );
  const banks = Array.from({ length: 26 }, (_, i) => {
    const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false });
    const sprite = new THREE.Sprite(material);
    const width = 34 + random() * 44;
    const x = (random() - 0.5) * 110;
    sprite.scale.set(width, width * 0.3, 1);
    sprite.position.set(x, 2.5 + random() * 5, -45 - i * 13);
    sprite.layers.set(1);
    scene.add(sprite);
    return { sprite, material, x, phase: random() * 6 };
  });
  return (time: number, cameraZ: number) => {
    for (const { sprite, material, x, phase } of banks) {
      sprite.position.x = x + Math.sin(time * 0.05 + phase) * 9;
      material.color.copy(atmosphere.uHaze.value).lerp(atmosphere.uSunColor.value, 0.25 * atmosphere.uGlow.value);
      material.opacity = 0.42 * smoothstep(5, 24, cameraZ - sprite.position.z);
    }
  };
}

function createBirds(scene: THREE.Scene) {
  const wing = new THREE.BufferGeometry();
  wing.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, -0.22, 0, 0, 0.28, 1.5, 0, 0.1], 3));
  const material = glowing("#2b2f3a", 1, { side: THREE.DoubleSide });
  const flock = Array.from({ length: 15 }, (_, i) => {
    const bird = new THREE.Group();
    const right = addMesh(bird, wing, material, { shadow: false });
    const left = addMesh(bird, wing, material, { shadow: false });
    left.scale.x = -1;
    scene.add(bird);
    return { bird, left, right, phase: random() * 6, offset: (i % 2 ? 1 : -1) * Math.ceil(i / 2) };
  });
  return (time: number, progress: number) => {
    for (const { bird, left, right, phase, offset } of flock) {
      bird.visible = progress > 5;
      bird.position.set(20 - Math.abs(offset) * 2.3 + Math.sin(time * 0.1) * 7, 34 + offset * 0.9 + Math.sin(time * 0.6 + phase) * 0.5, -540 + offset * 2.4);
      const flap = Math.sin(time * 5 + phase) * 0.5 + 0.12;
      right.rotation.z = flap;
      left.rotation.z = -flap;
    }
  };
}

export function createLandscape(scene: THREE.Scene, reflectionSize: number) {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 48, 32), skyMaterial());
  sky.frustumCulled = false;
  sky.renderOrder = 1; // after everything solid, so hidden sky is never shaded
  scene.add(sky);
  createHills(scene);
  const water = createWater(scene, reflectionSize);
  const updateMist = createMist(scene);
  const updateBirds = createBirds(scene);

  return {
    update(progress: number, time: number, camera: THREE.Camera) {
      sky.position.copy(camera.position);
      updateMist(time, camera.position.z);
      updateBirds(time, progress);
    },
    dispose: () => water.dispose(),
  };
}
