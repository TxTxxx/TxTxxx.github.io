import * as THREE from "three";

// This chunk is requested only after the browser has opened a WebGL 2 context.
export {
  Box3, BufferGeometry, Color, Float32BufferAttribute, FogExp2, Group,
  LineBasicMaterial, LineSegments, MathUtils, Matrix4,
  NoToneMapping, NormalBlending, PerspectiveCamera,
  SRGBColorSpace, Scene, Spherical, Sprite, SpriteMaterial, Vector2, Vector3, WebGLRenderer
} from "three";
export { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
export { createStardust } from "./atlas-stardust.js";
export { galaxyFields } from "./atlas-galaxies.js";

export const makePaperStarTexture = (landmark = false) => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.translate(64, 64);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 64);
  for (const [at, alpha] of [[0, 1], [0.165, 1], [0.198, 0.96], [0.235, 0.34], [0.43, 0.10], [1, 0]]) {
    glow.addColorStop(at, `rgba(255,255,255,${alpha})`);
  }
  ctx.fillStyle = glow;
  ctx.fillRect(-64, -64, 128, 128);
  {
    ctx.scale(landmark ? 1 : .72, landmark ? 1 : .72);
    ctx.fillStyle = landmark ? "#fff" : "rgba(255,255,255,0.85)";
    ctx.beginPath();
    ctx.moveTo(0, -60);
    for (const [x, y] of [[7, -8], [52, 0], [7, 8], [0, 60], [-7, 8], [-52, 0], [-7, -8]]) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
};
