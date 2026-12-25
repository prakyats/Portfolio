import { Color, Vector3 } from "three";
import { riverX } from "./math";

type Triple = [number, number, number];

interface KeyframeInput {
  camera: Triple;
  lookAt: Triple;
  /** Boat's distance down the valley. */
  boat: number;
  /** Moves the subject sideways (fraction of the screen) to leave room for text. */
  shift: number;
  zenith: string;
  haze: string;
  sunColor: string;
  sunDirection: Triple;
  lightColor: string;
  lightDirection: Triple;
  lightIntensity: number;
  hazeDensity: number;
  sunGlow: number;
  stars: number;
  exposure: number;
}

export const TOWER = { x: 20, z: -74 };
export const VAULT = { x: riverX(-122), y: 6, z: -122 };
export const CHART = { x: 20, z: -350 };
const ROAD_Z = -283;

/** Centre line of the Safar Saathi viaduct. */
export const roadAt = (x: number) =>
  new Vector3(x, 17 + 1.6 * Math.cos(x * 0.03), ROAD_Z - 9 * Math.cos(x * 0.022));

/**
 * How the still images are framed and timed. The live scene opens on exactly
 * the same picture, so nothing jumps when it takes over.
 */
export const STILL_TIME = 12.4;
export const STILL_SHAPE = {
  wide: { width: 1920, height: 1080 },
  tall: { width: 900, height: 1800 },
};

/** One keyframe for each section of the home page, in the same order. */
const input: KeyframeInput[] = [
  // Prakyat Shetty: blue hour
  { camera: [-4.6, 2.5, 14], lookAt: [2, 10.5, -50], boat: -2, shift: 0.19, zenith: "#122339", haze: "#51708c", sunColor: "#d9a58c", sunDirection: [0.5, -0.05, -1], lightColor: "#c3dbf5", lightDirection: [-0.75, 0.55, 0.5], lightIntensity: 2.6, hazeDensity: 0.0052, sunGlow: 0.25, stars: 1, exposure: 1.12 },
  // MaxOff: the tower
  { camera: [-7, 2.6, -8], lookAt: [TOWER.x, 13.6, TOWER.z], boat: -27, shift: 0.19, zenith: "#142a46", haze: "#54728c", sunColor: "#dba78f", sunDirection: [0.5, -0.04, -1], lightColor: "#c3dbf5", lightDirection: [-0.75, 0.5, 0.6], lightIntensity: 2.8, hazeDensity: 0.0046, sunGlow: 0.3, stars: 1, exposure: 1.12 },
  // Group Memory Vault: the ring
  { camera: [-3, 2.6, -88], lookAt: [VAULT.x, 7.4, VAULT.z], boat: -103, shift: -0.22, zenith: "#1b3452", haze: "#6c8095", sunColor: "#eaa788", sunDirection: [0.45, -0.02, -1], lightColor: "#cfdcf0", lightDirection: [-0.6, 0.5, 0.6], lightIntensity: 2.5, hazeDensity: 0.0048, sunGlow: 0.5, stars: 0.7, exposure: 1.05 },
  // LeadLink: the gates
  { camera: [-3.2, 3, -148], lookAt: [riverX(-190), 8.6, -190], boat: -164, shift: 0.17, zenith: "#24466a", haze: "#8b8f9f", sunColor: "#f2a07e", sunDirection: [0.4, 0, -1], lightColor: "#ead6d2", lightDirection: [-0.4, 0.5, 0.5], lightIntensity: 2.4, hazeDensity: 0.005, sunGlow: 0.75, stars: 0.4, exposure: 1 },
  // Safar Saathi: the viaduct
  { camera: [-4, 2.8, -232], lookAt: [-1, 13, ROAD_Z], boat: -252, shift: -0.05, zenith: "#2a5580", haze: "#b2938f", sunColor: "#ff9a68", sunDirection: [-0.3, 0.03, -1], lightColor: "#ffc49e", lightDirection: [-0.7, 0.4, 0.3], lightIntensity: 3, hazeDensity: 0.0044, sunGlow: 0.95, stars: 0.1, exposure: 0.9 },
  // Money Mentor: the columns
  { camera: [-9, 2.8, -308], lookAt: [CHART.x - 1, 9, CHART.z], boat: -329, shift: 0.2, zenith: "#2c628f", haze: "#c9988a", sunColor: "#ff9f6c", sunDirection: [-0.35, 0.05, -1], lightColor: "#ffbd8c", lightDirection: [-0.8, 0.36, 0.3], lightIntensity: 3.7, hazeDensity: 0.004, sunGlow: 1, stars: 0, exposure: 0.84 },
  // Beyond the code: open water
  { camera: [-6, 8, -392], lookAt: [4, 6.4, -470], boat: -421, shift: 0.17, zenith: "#2d6a9a", haze: "#d49c88", sunColor: "#ff9d66", sunDirection: [0.09, 0.04, -1], lightColor: "#ffc48f", lightDirection: [0.4, 0.3, -0.7], lightIntensity: 3.4, hazeDensity: 0.003, sunGlow: 1.05, stars: 0, exposure: 0.78 },
  // Contact: sunrise
  { camera: [0, 1.9, -456], lookAt: [0.6, 7.4, -520], boat: -471, shift: 0, zenith: "#2f74a8", haze: "#e0a68a", sunColor: "#ffa86c", sunDirection: [0.015, 0.035, -1], lightColor: "#ffcf9c", lightDirection: [0.1, 0.3, -1], lightIntensity: 3.6, hazeDensity: 0.0026, sunGlow: 1.15, stars: 0, exposure: 0.76 },
];

export const keyframes = input.map((k) => ({
  ...k,
  camera: new Vector3(...k.camera),
  lookAt: new Vector3(...k.lookAt),
  zenith: new Color(k.zenith),
  haze: new Color(k.haze),
  sunColor: new Color(k.sunColor),
  sunDirection: new Vector3(...k.sunDirection).normalize(),
  lightColor: new Color(k.lightColor),
  lightDirection: new Vector3(...k.lightDirection).normalize(),
}));
