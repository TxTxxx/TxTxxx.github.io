export const demoClusters = [
  { id: "vla", label: "VLA", mapLabel: "VLA", color: "#426f80", center: [-10, 4, 0] },
  { id: "world", label: "World Models", mapLabel: "WORLD", color: "#796595", center: [-4, -7, -2] },
  { id: "action", label: "Robot Control", mapLabel: "ACTION", color: "#9a7344", center: [7, -6, 1] },
  { id: "reasoning", label: "Reasoning & Planning", mapLabel: "REASONING", color: "#a06b7b", center: [11, 4, -2] },
  { id: "data", label: "Datasets", mapLabel: "DATA", color: "#527e69", center: [1, 9, -1] },
  { id: "evaluation", label: "Evaluation", mapLabel: "EVAL", color: "#af6a51", center: [-13, -5, -3] }
];

export const clusters = [
  ...demoClusters,
  { id: "generative", label: "Generative Models", mapLabel: "GEN", color: "#966874", center: [11, 15, 1] },
  { id: "rl", label: "Reinforcement Learning", mapLabel: "RL", color: "#69834e", center: [0, -17, 2] },
  { id: "foundations", label: "Foundations", mapLabel: "BASICS", color: "#9b7744", center: [5, 2, -2] },
  { id: "uncategorized", label: "Uncategorized", mapLabel: "UNCAT.", color: "#687b92", center: [-14, 11, 3] },
  { id: "vision", label: "Vision & Representation", mapLabel: "VISION", color: "#366d75", center: [-14, -16, 2] },
  { id: "agents", label: "Agent Systems", mapLabel: "AGENTS", color: "#69588f", center: [19, -4, -1] }
];

const aliases = {
  vla: ["vla", "vision-language-action", "vision-language-action-models", "视觉语言动作"],
  world: ["world", "world-model", "world-models", "dynamics-models", "世界模型"],
  action: ["action", "robot-control", "robot-learning", "imitation-learning", "diffusion-policy", "action-models", "机器人控制", "模仿学习"],
  reasoning: ["reasoning", "reasoning-planning", "planning", "reasoning-and-planning", "推理", "规划"],
  data: ["data", "dataset", "datasets", "robot-data", "数据集"],
  evaluation: ["evaluation", "benchmark", "benchmarks", "评测"],
  generative: ["generative-models", "generative-modeling", "diffusion-models", "生成模型", "扩散模型"],
  rl: ["reinforcement-learning", "model-based-rl", "model-free-rl", "model-based-reinforcement-learning", "rl", "强化学习", "基于模型的强化学习"],
  foundations: ["basic", "basics", "foundations", "基础", "基础研究"],
  vision: ["visual-perception", "representation-learning", "视觉感知", "表征学习", "视觉感知与表征"],
  agents: ["agent-systems", "智能体系统"]
};
const byTopic = new Map(Object.entries(aliases).flatMap(([id, topics]) => topics.map(topic => [topic, id])));
const clusterLabels = new Map(clusters.map(cluster => [cluster.id, cluster.label]));
const normalizeTopic = topic => topic.trim().toLowerCase().replace(/[\s_]+/g, "-");

// Paper details can be more specific than the cluster that contains them.
const specificLabels = new Map([
  [["model-based-rl", "model-based-reinforcement-learning", "基于模型的强化学习"], "Model-Based RL"],
  [["model-free-rl"], "Model-Free RL"],
  [["representation-learning", "表征学习"], "Representation Learning"],
  [["visual-perception", "视觉感知"], "Visual Perception"],
  [["imitation-learning", "模仿学习"], "Imitation Learning"],
  [["diffusion-models", "扩散模型"], "Diffusion Models"]
].flatMap(([terms, label]) => terms.map(term => [term, label])));

export function topicLabelsFor(topics = []) {
  const labels = topics.map(topic => {
    const key = normalizeTopic(topic);
    return specificLabels.get(key) ?? clusterLabels.get(byTopic.get(key))
      ?? (/^[\x20-\x7e]+$/.test(topic) ? topic.trim() : clusterLabels.get("uncategorized"));
  }).filter(Boolean);
  return labels.length ? [...new Set(labels)] : [clusterLabels.get("uncategorized")];
}

export function clustersForTopics(topics = []) {
  const ids = topics.map(topic => byTopic.get(normalizeTopic(topic))).filter(Boolean);
  return ids.length ? [...new Set(ids)] : ["uncategorized"];
}
