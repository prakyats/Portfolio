import * as THREE from "three";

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
