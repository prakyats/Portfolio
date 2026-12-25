import * as THREE from "three";
import { createBoat } from "./boat";
import { createFinish } from "./finish";
import { keyframes, STILL_SHAPE, STILL_TIME } from "./keyframes";
import { createLandscape } from "./landscape";
import { atmosphere } from "./materials";
import { lerp, smoothstep } from "./math";
import { createMonuments } from "./monuments";

/** Largest number of pixels drawn per frame, so big high-density screens stay smooth. */
const MAX_PIXELS = 2_200_000;
const MIN_PIXEL_RATIO = 0.7;
/** Time a frame may take, leaving room within the 16.7 ms of a 60 Hz screen. */
const TARGET_MS = 11;
/** Slower than this at the lowest sharpness, and still images are the better experience. */
const TOO_SLOW_MS = 45;
/** How quickly the camera catches up with the scroll. Higher is more immediate. */
const FOLLOW = 9;

export interface JourneyOptions {
  container: HTMLElement;
  /** Where the visitor is on the journey, from 0 to the last stop. */
  getProgress: () => number;
  /** Skip the speed test and keep the scene running however slow it is. */
  alwaysOn?: boolean;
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
export function createJourney({ container, getProgress, alwaysOn = false, onReady, onGiveUp }: JourneyOptions): Journey {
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

  const landscape = createLandscape(scene, small ? 512 : 768);
  const boat = createBoat(scene);
  const monuments = createMonuments(scene);

  const finish = createFinish(renderer, small || window.devicePixelRatio > 1.4 ? 2 : 4);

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
    finish.setSize(renderer.domElement.width, renderer.domElement.height);
    camera.aspect = width / height;
  };
  const setSharpness = (ratio: number) => {
    pixelRatio = ratio;
    resize();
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

  /** Frames the view as `object-fit: cover` would frame the still image. */
  function moveCamera(progress: number, time: number, shift: number) {
    const portrait = width / height < 0.85;
    const still = portrait ? STILL_SHAPE.tall : STILL_SHAPE.wide;
    const stillAspect = still.width / still.height;
    const zoom = Math.max(1, width / height / stillAspect);
    const halfView = Math.tan(THREE.MathUtils.degToRad(portrait ? 29 : 21));
    camera.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(halfView / zoom));

    cameraPath.getPoint(progress / last, camera.position);
    lookPath.getPoint(progress / last, aim);
    camera.position.x += Math.sin(time * 0.23) * 0.25 + pointer.easedX * 1.1;
    camera.position.y += Math.sin(time * 0.31) * 0.09 - pointer.easedY * 0.5;
    camera.lookAt(aim);
    const sideways = portrait ? 0 : -shift * Math.max(width, height * stillAspect);
    const down = portrait ? 0.17 * (1 - smoothstep(6, 7, progress)) * height * zoom : 0;
    camera.setViewOffset(width, height, sideways, down, width, height);
    camera.updateProjectionMatrix();

    key.target.position.set(aim.x * 0.5, 0, lerp(camera.position.z, aim.z, 0.7));
    key.position.copy(key.target.position).addScaledVector(lightDirection, 130);
  }

  function draw(progress: number, time: number) {
    const { shift, boatDistance } = setMood(progress, time);
    boat.update(boatDistance, progress, time);
    atmosphere.uBoat.value.copy(boat.position);
    moveCamera(progress, time, shift);
    landscape.update(progress, time, camera);
    for (const monument of monuments) monument.update(progress, time, camera.position.z);
    finish.render(scene, camera, time);
  }

  /** Set once the scene should stop drawing by itself. */
  let halted = false;
  const nextFrame = () => new Promise(requestAnimationFrame);
  const onePixel = new Uint8Array(4);

  /** Draws a frame and waits until the graphics card has really finished it. */
  function timedDraw(progress: number) {
    const gl = renderer.getContext();
    const start = performance.now();
    draw(progress, STILL_TIME);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, onePixel);
    return performance.now() - start;
  }

  /**
   * Everything that could make the scene stutter happens here, while the still
   * image covers it: loading each stop onto the graphics card, then choosing a
   * sharpness this device can hold. Returns false if none is smooth enough.
   */
  async function warmUp() {
    await renderer.compileAsync(scene, camera);
    let slowest = { stop: 0, ms: 0 };
    for (let stop = 0; stop <= last; stop++) {
      if (halted) return false;
      timedDraw(stop); // the first draw includes loading
      const ms = timedDraw(stop);
      if (ms > slowest.ms) slowest = { stop, ms };
      await nextFrame();
    }
    if (alwaysOn) return true;
    for (let attempt = 0; attempt < 4; attempt++) {
      // The quickest of a few, so one busy moment does not blur the whole visit.
      let ms = Infinity;
      for (let i = 0; i < 4; i++) {
        if (halted) return false;
        ms = Math.min(ms, timedDraw(slowest.stop));
        await nextFrame();
      }
      if (ms <= TARGET_MS) return true;
      if (pixelRatio <= MIN_PIXEL_RATIO) return ms <= TOO_SLOW_MS;
      setSharpness(Math.max(MIN_PIXEL_RATIO, pixelRatio * Math.max(0.5, Math.sqrt(TARGET_MS / ms))));
    }
    return true;
  }

  let frame = 0;
  let previous = 0;
  let clock = STILL_TIME;
  let progress = 0;
  let averageMs = 16;
  let slowFor = 0;

  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    const elapsed = now - previous;
    previous = now;
    const dt = Math.min(0.05, elapsed / 1000);
    clock += dt;
    progress += (getProgress() - progress) * (1 - Math.exp(-dt * FOLLOW));
    pointer.easedX += (pointer.x - pointer.easedX) * (1 - Math.exp(-dt * 2));
    pointer.easedY += (pointer.y - pointer.easedY) * (1 - Math.exp(-dt * 2));

    // Only a lasting slowdown, such as a hot phone, changes the sharpness. Resizing
    // clears the canvas, so it comes before the draw and never shows.
    if (!alwaysOn && elapsed < 1000) {
      averageMs = averageMs * 0.95 + elapsed * 0.05;
      slowFor = averageMs > 26 ? slowFor + elapsed : 0;
      if (slowFor > 2500) {
        slowFor = 0;
        if (pixelRatio > MIN_PIXEL_RATIO) setSharpness(Math.max(MIN_PIXEL_RATIO, pixelRatio * 0.8));
        else if (averageMs > TOO_SLOW_MS * 2) return stop();
      }
    }
    draw(progress, clock);
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    onGiveUp();
  };

  const onContextLost = (event: Event) => {
    event.preventDefault();
    stop();
  };

  resize();
  const observer = new ResizeObserver(() => {
    if (container.clientWidth === width && container.clientHeight === height) return;
    resize();
    if (frame) draw(progress, clock);
  });
  observer.observe(container);
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  renderer.domElement.addEventListener("webglcontextlost", onContextLost);

  warmUp()
    .then((smooth) => {
      if (halted) return;
      if (!smooth) return onGiveUp();
      // Open on the still's own frame. The earlier draw lets the bus set off as it did there.
      progress = getProgress();
      draw(0, clock);
      draw(progress, clock - 3);
      draw(progress, clock);
      onReady();
      previous = performance.now();
      frame = requestAnimationFrame(loop);
    })
    .catch(() => {
      if (!halted) onGiveUp();
    });

  return {
    drawFrame(at, time) {
      halted = true;
      cancelAnimationFrame(frame);
      draw(at, time);
    },
    dispose() {
      halted = true;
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
      finish.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
