import { Euler, Vector3 } from "three";

export function galaxyPosition(field, radialFraction, arm, angularOffset = 0, height = 0) {
  const turn = -2.55 + 5.7 * radialFraction ** 0.78;
  const angle = arm * Math.PI * 2 / field.armCount + turn + angularOffset;
  const radius = field.radius * radialFraction;
  return new Vector3(radius * Math.cos(angle), radius * Math.sin(angle), height)
    .applyEuler(field.rotation).add(field.center);
}

export function galaxyFields(data) {
  return data.clusters.map((cluster, index) => {
    const members = data.nodes.filter(node => node.kind === "personal" && node.cluster === cluster.id);
    return {
      cluster, members,
      center: new Vector3(...cluster.center),
      radius: Math.max(2.3, Math.min(17, Math.sqrt(members.length) * 1.65)),
      armCount: members.length >= 80 || cluster.id === "action" ? 3 : 2,
      rotation: new Euler(0.96 - (index % 4) * 0.22, 0.18, 0.30 - index * 0.61, "ZXY")
    };
  }).filter(field => field.members.length);
}

// Compute the spiral once at build time for both the WebGL and static views.
export function layoutGalaxies(data) {
  const positions = new Map(data.nodes.map(node => [node.id, new Vector3(node.x, node.y, node.z)]));
  const paperFields = galaxyFields(data);
  for (const field of paperFields) {
    const arms = Array.from({ length: field.armCount }, () => []);
    for (const [i, node] of field.members.entries()) {
      const seed = [...node.id].reduce((hash, char) => Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0, 2166136261);
      const arm = (field.members.length <= field.armCount ? i : seed) % field.armCount;
      arms[arm].push({ node, seed });
    }
    arms.forEach((members, arm) => {
      members.sort((a, b) => a.seed - b.seed);
      members.forEach(({ node, seed }, rank) => {
        const jitter = ((seed >>> 8) & 255) / 255 - 0.5;
        const offset = ((seed >>> 16) & 255) / 255 - 0.5;
        const height = ((seed >>> 4) & 255) / 255 - 0.5;
        const radius = Math.pow((rank + 0.5 + jitter * 0.35) / members.length, 0.75);
        positions.set(node.id, galaxyPosition(field, radius, arm, offset * 0.45, height * field.radius * 0.19));
      });
    });
  }
  return { positions, paperFields };
}
