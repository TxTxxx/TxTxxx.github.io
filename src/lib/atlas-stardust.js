import * as THREE from "three";
import { galaxyPosition } from "./atlas-galaxies.js";

// The dust traces the same tilted arms as the papers. It is scenery and
// stays out of the set of objects used for picking papers and drawing edges.
export function createStardust(field) {
  let seed = [...field.cluster.id].reduce((hash, char) => Math.imul(hash, 31) + char.charCodeAt(0), 17);
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const bell = () => random() + random() + random() - 1.5;
  const positions = [];
  const appearance = [];
  const add = (point, diameter, opacity, warmth, haze = 0) => {
    positions.push(point.x, point.y, point.z);
    appearance.push(diameter, opacity, warmth, haze);
  };
  const count = Math.min(4600, Math.round(380 * Math.sqrt(field.members.length)));
  for (let i = 0; i < count; i++) {
    const radius = 0.025 + random() ** 0.8 * 1.1;
    const arm = i % field.armCount;
    const angle = bell() * (0.34 + 0.48 * (1 - radius));
    const point = galaxyPosition(field, radius, arm, angle, bell() * field.radius * 0.047);
    const warmth = THREE.MathUtils.clamp(0.90 - radius * 1.22 + bell() * 0.30, 0, 1);
    add(point, 0.017 + random() ** 3 * 0.088, 0.18 + random() * 0.52, warmth);
    if (random() < 0.14) {
      add(point, field.radius * (0.10 + random() * 0.20), 0.027 + random() * 0.033, warmth, 1);
    }
  }
  // A broad central bulge and diffuse disc fill the space between the arms.
  // Keep the bulge softer and larger than the cores of selectable stars.
  for (let i = 0; i < count / 2; i++) {
    const radius = random() ** 1.75 * 0.96;
    const point = galaxyPosition(field, radius, 0, random() * Math.PI * 2, bell() * field.radius * 0.09);
    const warmth = Math.max(0, 1 - radius * 2.1);
    add(point, 0.014 + random() * 0.056, 0.19 + random() * 0.35, warmth);
    if (random() < 0.12) {
      add(point, field.radius * (0.10 + random() * 0.28), (0.023 + random() * 0.045) * (1 - radius * 0.7), warmth, 1);
    }
  }
  // Loosely scattered grains give orbital movement a foreground and a background.
  for (let i = 0; i < Math.min(440, count / 3); i++) {
    const point = field.center.clone();
    point.x += bell() * field.radius * 3.5;
    point.y += bell() * field.radius * 2.4;
    point.z += bell() * field.radius * 1.4;
    add(point, 0.018 + random() * 0.047, 0.16 + random() * 0.30, random() * 0.45);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("appearance", new THREE.Float32BufferAttribute(appearance, 4));
  const material = new THREE.ShaderMaterial({
    uniforms: {
      cool: { value: new THREE.Color() },
      warm: { value: new THREE.Color() },
      pixelHeight: { value: 1 },
      intensity: { value: 1 }
    },
    vertexShader: `
      attribute vec4 appearance;
      uniform float pixelHeight;
      varying vec3 grain;
      void main() {
        vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * viewPosition;
        gl_PointSize = clamp(appearance.x * projectionMatrix[1][1] * pixelHeight / max(1.0, -2.0 * viewPosition.z), 1.4, 128.0);
        grain = appearance.yzw;
      }
    `,
    fragmentShader: `
      uniform vec3 cool, warm;
      uniform float intensity;
      varying vec3 grain;
      void main() {
        vec2 xy = gl_PointCoord * 2.0 - 1.0;
        float r2 = dot(xy, xy);
        if (r2 > 1.0) discard;
        float falloff = (1.0 - smoothstep(0.05, 1.0, r2)) * exp(-3.2 * r2 * grain.z);
        gl_FragColor = vec4(mix(cool, warm, grain.y), falloff * grain.x * intensity);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false
  });
  const dust = new THREE.Points(geometry, material);
  dust.renderOrder = -2;
  return dust;
}
