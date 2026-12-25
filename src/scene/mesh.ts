import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

type Position = [number, number, number];

interface MeshOptions {
  at?: Position;
  shadow?: boolean;
}

export function addMesh(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  { at, shadow = true }: MeshOptions = {},
) {
  const mesh = new THREE.Mesh(geometry, material);
  if (at) mesh.position.set(...at);
  mesh.castShadow = mesh.receiveShadow = shadow;
  parent.add(mesh);
  return mesh;
}

/** Replaces every mesh of one material, none of which may move, with a single mesh. */
export function mergeMeshes(scene: THREE.Scene, material: THREE.Material) {
  scene.updateMatrixWorld(true);
  const parts: THREE.Mesh[] = [];
  scene.traverse((object) => {
    if (object instanceof THREE.Mesh && !(object instanceof THREE.InstancedMesh) && object.material === material) parts.push(object);
  });
  const geometries = parts.map((part) => {
    const geometry = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone();
    geometry.deleteAttribute("uv");
    return geometry.applyMatrix4(part.matrixWorld);
  });
  addMesh(scene, mergeGeometries(geometries), material);
  for (const geometry of geometries) geometry.dispose();
  for (const part of parts) {
    part.geometry.dispose();
    part.removeFromParent();
  }
}

/** Turns [radius, height] pairs into a lathe profile. */
export const profile = (points: [number, number][]) => points.map(([r, y]) => new THREE.Vector2(r, y));

export function paintTexture(width: number, height: number, paint: (g: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d")!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
