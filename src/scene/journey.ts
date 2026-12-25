import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { createBoat } from "./boat";
import { keyframes } from "./keyframes";
import { createLandscape } from "./landscape";
import { atmosphere, filmShader } from "./materials";
import { lerp, smoothstep } from "./math";
import { createMonuments } from "./monuments";

/** Largest number of pixels drawn per frame, so big high-density screens stay smooth. */
const MAX_PIXELS = 2_800_000;
const MIN_PIXEL_RATIO = 0.75;
/** Slower than this at the lowest sharpness, and still images are the better experience. */
const TOO_SLOW_MS = 90;

export interface JourneyOptions {
  container: HTMLElement;
  /** Where the visitor is on the journey, from 0 to the last stop. */
  getProgress: () => number;
  onReady: () => void;
  /** Called when the scene cannot carry on: lost graphics context, or a device that is far too slow. */
  onGiveUp: () => void;
}

export interface Journey {
  /** Draws a single frame. Used to render the still images. */
  drawFrame(progress: number, time: number): void;
  dispose(): void;
}

/** One valley, one boat, one night turning into morning. Throws if WebGL is unavailable. */
export function createJourney({ container, getProgress, onReady, onGiveUp }: JourneyOptions): Journey {
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;

  const renderer = new THREE.WebGLRenderer({ powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  container.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.3, 1600);
  camera.layers.enable(1);

  const ambient = new THREE.HemisphereLight("#8fb0cf", "#1c2732", 1.2);
  const key = new THREE.DirectionalLight("#bcd4f0", 2);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(small ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -30, near: 1, far: 260 });
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.12;
  scene.add(ambient, key, key.target);

  const landscape = createLandscape(scene, small ? 512 : 1024);
  const boat = createBoat(scene);
  const monuments = createMonuments(scene);

  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: small ? 2 : 4 });
  const composer = new EffectComposer(renderer, target);
  const film = new ShaderPass(filmShader);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(4, 4), 0.42, 0.7, 0.92));
  composer.addPass(new OutputPass());
  composer.addPass(film);

  const cameraPath = new THREE.CatmullRomCurve3(keyframes.map((k) => k.camera), false, "centripetal");
  const lookPath = new THREE.CatmullRomCurve3(keyframes.map((k) => k.lookAt), false, "centripetal");
  const last = keyframes.length - 1;

  let width = 0;
  let height = 0;
  let pixelRatio = Math.min(window.devicePixelRatio, small ? 1.5 : 1.75);
  const resize = () => {
    width = container.clientWidth;
    height = container.clientHeight;
    if (!width || !height) return;
    pixelRatio = Math.min(pixelRatio, Math.sqrt(MAX_PIXELS / (width * height)));
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    composer.setPixelRatio(pixelRatio);
    composer.setSize(width, height);
    camera.aspect = width / height;
  };

  const pointer = { x: 0, y: 0, easedX: 0, easedY: 0 };
  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    pointer.x = event.clientX / window.innerWidth - 0.5;
    pointer.y = event.clientY / window.innerHeight - 0.5;
  };

  const aim = new THREE.Vector3();
  const lightDirection = new THREE.Vector3();
  const white = new THREE.Color("#ffffff");

  function setMood(progress: number, time: number) {
    const index = Math.min(last - 1, Math.floor(progress));
    const t = progress - index;
    const a = keyframes[index];
    const b = keyframes[index + 1];

    atmosphere.uTime.value = time;
    atmosphere.uZenith.value.lerpColors(a.zenith, b.zenith, t);
    atmosphere.uHaze.value.lerpColors(a.haze, b.haze, t);
    atmosphere.uSunColor.value.lerpColors(a.sunColor, b.sunColor, t);
    atmosphere.uSunDirection.value.lerpVectors(a.sunDirection, b.sunDirection, t).normalize();
    atmosphere.uDensity.value = lerp(a.hazeDensity, b.hazeDensity, t);
    atmosphere.uGlow.value = lerp(a.sunGlow, b.sunGlow, t);
    atmosphere.uStars.value = lerp(a.stars, b.stars, t);
    renderer.toneMappingExposure = lerp(a.exposure, b.exposure, t);

    key.color.lerpColors(a.lightColor, b.lightColor, t);
    key.intensity = lerp(a.lightIntensity, b.lightIntensity, t);
    lightDirection.lerpVectors(a.lightDirection, b.lightDirection, t).normalize();
    ambient.color.copy(atmosphere.uHaze.value).lerp(white, 0.25);

    return { shift: lerp(a.shift, b.shift, t), boatDistance: lerp(a.boat, b.boat, t) };
  }

  /** `reveal` runs from 1 to 0 as the opening shot settles. */
  function moveCamera(progress: number, time: number, shift: number, reveal: number) {
    const portrait = width / height < 0.85;
    camera.fov = portrait ? 58 : 42;
    cameraPath.getPoint(progress / last, camera.position);
    lookPath.getPoint(progress / last, aim);
    camera.position.x += Math.sin(time * 0.23) * 0.25 + pointer.easedX * 1.1;
    camera.position.y += Math.sin(time * 0.31) * 0.09 - pointer.easedY * 0.5 + reveal * 7;
    camera.position.z += reveal * 12;
    camera.lookAt(aim);
    if (portrait) camera.setViewOffset(width, height, 0, height * 0.17 * (1 - smoothstep(6, 7, progress)), width, height);
    else camera.setViewOffset(width, height, -shift * width, 0, width, height);
    camera.updateProjectionMatrix();

    key.target.position.set(aim.x * 0.5, 0, lerp(camera.position.z, aim.z, 0.7));
    key.position.copy(key.target.position).addScaledVector(lightDirection, 130);
  }

  function draw(progress: number, time: number, reveal = 0) {
    const { shift, boatDistance } = setMood(progress, time);
    boat.update(boatDistance, progress, time);
    atmosphere.uBoat.value.copy(boat.position);
    moveCamera(progress, time, shift, reveal);
    landscape.update(progress, time, camera);
    for (const monument of monuments) monument.update(progress, time, camera.position.z);
    film.uniforms.uSeed.value = time % 10;
    composer.render();
  }

  let frame = 0;
  let previous = 0;
  let clock = 8;
  let progress = getProgress();
  let opening = progress < 0.3 ? 1 : 0;
  let averageMs = 16;
  let measured = 0;

  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    const elapsed = now - previous;
    previous = now;
    const dt = Math.min(0.05, elapsed / 1000);
    clock += dt;
    progress += (getProgress() - progress) * (1 - Math.exp(-dt * 3.6));
    pointer.easedX += (pointer.x - pointer.easedX) * (1 - Math.exp(-dt * 2));
    pointer.easedY += (pointer.y - pointer.easedY) * (1 - Math.exp(-dt * 2));
    opening = Math.max(0, opening - dt / 3.6);
    draw(progress, clock, opening * opening * opening * (1 - smoothstep(0, 0.6, progress)));

    // Trade sharpness for smoothness on devices that cannot keep up.
    if (elapsed > 2000) return; // the tab was in the background
    measured += elapsed;
    if (measured < 800) return;
    averageMs = averageMs * 0.9 + elapsed * 0.1;
    if (averageMs <= 28) return;
    if (pixelRatio > MIN_PIXEL_RATIO) {
      pixelRatio = Math.max(MIN_PIXEL_RATIO, pixelRatio * 0.82);
      averageMs = 16;
      measured = 0;
      resize();
    } else if (averageMs > TOO_SLOW_MS) {
      cancelAnimationFrame(frame);
      onGiveUp();
    }
  };

  const onContextLost = (event: Event) => {
    event.preventDefault();
    cancelAnimationFrame(frame);
    onGiveUp();
  };

  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  renderer.domElement.addEventListener("webglcontextlost", onContextLost);

  let disposed = false;
  // Compile shaders off the main thread where the browser allows it, then begin.
  renderer.compileAsync(scene, camera).then(() => {
    if (disposed) return;
    previous = performance.now();
    draw(progress, clock, opening);
    onReady();
    frame = requestAnimationFrame(loop);
  }).catch(onGiveUp);

  return {
    drawFrame(at, time) {
      cancelAnimationFrame(frame);
      draw(at, time);
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh || object instanceof THREE.Sprite)) return;
        object.geometry.dispose();
        for (const material of [object.material].flat()) {
          if ("map" in material) (material.map as THREE.Texture | null)?.dispose();
          material.dispose();
        }
      });
      landscape.dispose();
      composer.dispose();
      target.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
