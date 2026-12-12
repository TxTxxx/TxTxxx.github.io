import { demoClusters } from "./atlas-topics.js";

export function mulberry32(seed) {
  return () => {
    let value = seed += 0x6d2b79f5;
    value = Math.imul(value ^ value >>> 15, value | 1);
    value ^= value + Math.imul(value ^ value >>> 7, value | 61);
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  };
}

// Build the seeded example only when the visitor opens the demonstration.
export function createDemoField() {
  const random = mulberry32(20260827);
  const gaussian = () => {
    const u = Math.max(random(), 0.0001);
    const v = Math.max(random(), 0.0001);
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };

  const titleOpeners = [
    "Latent Action Priors", "Embodied Memory", "Cross-Embodiment Transfer", "Open-World Manipulation",
    "Predictive Robot Control", "Language-Grounded Planning", "Visual Foresight", "Scalable Robot Learning",
    "Adaptive Action Chunking", "Compositional Skill Learning", "Long-Horizon Control", "Generative Policy Learning"
  ];
  const titleClosers = [
    "for Generalist Robots", "with Multimodal World Models", "through Self-Supervised Interaction",
    "under Distribution Shift", "from Heterogeneous Demonstrations", "with Closed-Loop Reasoning",
    "across Robot Morphologies", "in Unstructured Environments", "via Hierarchical Representation Learning"
  ];
  const clusterLandmarks = {
    vla: ["RT-2", "OpenVLA", "π0", "Octo", "RT-X"],
    world: ["DreamerV3", "Genie 2", "V-JEPA", "GAIA-1", "World Models"],
    action: ["Diffusion Policy", "ACT", "RDT-1B", "Gato", "VIMA"],
    reasoning: ["SayCan", "PaLM-E", "Inner Monologue", "ReAct", "VLM-Eval"],
    data: ["Open X-Embodiment", "DROID", "BridgeData V2", "RoboNet", "RH20T"],
    evaluation: ["LIBERO", "CALVIN", "SIMPLER", "ManiSkill", "RoboSuite"]
  };
  // Mirrors an explicit `atlas_label` in an Obsidian note. No value means no label on the map.
  const clusterAtlasLabels = {
    vla: ["RT2", "OpenVLA", "π0"],
    world: ["Dreamer", "Genie"],
    action: ["Diffusion", "ACT"],
    reasoning: ["SayCan", "PaLME"],
    data: ["OXE", "DROID"],
    evaluation: ["LIBERO", "CALVIN"]
  };
  const clusterCounts = [34, 32, 31, 31, 30, 38];
  const demoNodes = [];

  demoClusters.forEach((cluster, clusterIndex) => {
    for (let index = 0; index < clusterCounts[clusterIndex]; index += 1) {
      const radialScale = index === 0 ? 0.2 : 1;
      const secondaryCluster = index === 2 || index === 17 ? demoClusters[(clusterIndex + 1) % demoClusters.length] : null;
      const center = secondaryCluster
        ? cluster.center.map((value, axis) => value * 0.68 + secondaryCluster.center[axis] * 0.32)
        : cluster.center;
      const x = center[0] + gaussian() * 2.55 * radialScale;
      const y = center[1] + gaussian() * 2.05 * radialScale;
      const z = center[2] + gaussian() * 1.5 * radialScale;
      const displayName = clusterLandmarks[cluster.id]?.[index];
      const title = displayName
        ? displayName
        : `${titleOpeners[(index + clusterIndex * 3) % titleOpeners.length]} ${titleClosers[(index * 2 + clusterIndex) % titleClosers.length]}`;

      demoNodes.push({
        id: `demo-${cluster.id}-${index}`,
        title,
        atlasLabel: clusterAtlasLabels[cluster.id]?.[index] || "",
        cardHtml: title === "OpenVLA"
          ? '<figure><img src="/images/openvla-overview.png" alt="OpenVLA architecture overview" loading="lazy" decoding="async"><figcaption>OpenVLA · architecture overview</figcaption></figure>'
          : "",
        cardImageCount: title === "OpenVLA" ? 1 : 0,
        hasEssay: index === 1 && ["vla", "world", "reasoning"].includes(cluster.id),
        cluster: cluster.id,
        clusterLabel: cluster.label,
        fields: secondaryCluster ? [cluster.id, secondaryCluster.id] : [cluster.id],
        fieldLabels: secondaryCluster ? [cluster.label, secondaryCluster.label] : [cluster.label],
        secondaryColor: secondaryCluster?.color || "",
        color: cluster.color,
        x,
        y,
        z,
        size: index === 0 ? 0.82 : 0.26 + random() * 0.36,
        year: 2021 + Math.floor(random() * 6),
        kind: "context",
        demo: true,
        fieldMode: "demo",
        phase: random() * Math.PI * 2
      });
    }
  });

  const previewReadTitles = [
    "Reading Signal / Embodied Transfer",
    "Reading Signal / Closed-Loop Reasoning",
    "Reading Signal / Open-World Control",
    "Reading Signal / Scalable Interaction Data"
  ];
  const previewClusterIds = ["vla", "reasoning", "vla", "data"];
  const previewReadSignals = previewReadTitles.map((title, index) => {
    const cluster = demoClusters.find((item) => item.id === previewClusterIds[index]) ?? demoClusters[0];
    const angle = (index / previewReadTitles.length) * Math.PI * 2;
    return {
      id: `preview-read-${index}`,
      title,
      atlasLabel: "",
      hasEssay: index === 0 || index === 2,
      cluster: cluster.id,
      clusterLabel: cluster.label,
      fields: [cluster.id],
      fieldLabels: [cluster.label],
      color: "#dffaff",
      accent: cluster.color,
      x: cluster.center[0] + Math.cos(angle) * 1.15,
      y: cluster.center[1] + Math.sin(angle) * 1.15,
      z: cluster.center[2] + 1.1,
      size: 1.02 + index * 0.035,
      year: 2026,
      kind: "preview",
      demo: true,
      fieldMode: "demo",
      phase: index * 1.7
    };
  });

  const demoFieldNodes = [...demoNodes, ...previewReadSignals];
  const demoEdges = [];

  demoClusters.forEach((cluster) => {
    const members = demoFieldNodes.filter((node) => Array.isArray(node.fields) ? node.fields.includes(cluster.id) : node.cluster === cluster.id);
    const anchor = members.find((node) => String(node.id).endsWith("-0")) ?? members[0];
    members.forEach((node, index) => {
      if (node.id === anchor.id) return;
      if (index < 12 || random() > 0.62) demoEdges.push({ source: String(anchor.id), target: String(node.id), kind: "field", fieldMode: "demo" });
      if (index > 1) demoEdges.push({ source: String(members[index - 1].id), target: String(node.id), kind: "citation", fieldMode: "demo" });
      if (index > 5 && random() > 0.55) {
        const target = members[Math.floor(random() * index)];
        demoEdges.push({ source: String(node.id), target: String(target.id), kind: "citation", fieldMode: "demo" });
      }
    });
  });

  for (let index = 0; index < demoClusters.length; index += 1) {
    const current = `demo-${demoClusters[index].id}-0`;
    const next = `demo-${demoClusters[(index + 1) % demoClusters.length].id}-0`;
    demoEdges.push({ source: current, target: next, kind: "cross-field", fieldMode: "demo" });
  }

  previewReadSignals.forEach((node, index) => {
    demoEdges.push({ source: node.id, target: `demo-${node.cluster}-0`, kind: "preview", fieldMode: "demo" });
    const nearby = demoNodes.filter((candidate) => candidate.cluster === node.cluster)[3 + index * 2];
    if (nearby) demoEdges.push({ source: node.id, target: String(nearby.id), kind: "preview", fieldMode: "demo" });
  });
  return { nodes: demoFieldNodes, edges: demoEdges };
}
