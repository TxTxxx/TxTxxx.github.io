import { createHash } from "node:crypto";
import type { CollectionEntry } from "astro:content";
import { blogCategoryLabels } from "../lib/blog-categories.ts";

type Post = CollectionEntry<"blog">;

export type VolumeKind = "article" | "series" | "atlas" | "radar" | "catalog";
type SpecialSlug = "openvla" | "atlas" | "radar" | "catalog";

export interface Volume {
  kind: VolumeKind;
  slug: string;
  folio: string;
  spine: string;
  cover: string;
  title: string;
  label: string;
  stock: string;
  ink: string;
  art: string;
  category: string;
  href: string;
  image?: string;
  coverFit?: "contain" | "cover";
  post?: string;
}

type Binding = Pick<Volume, "folio" | "slug" | "spine" | "cover" | "title" | "label" | "stock" | "ink">;
type Record = Binding & ({ post: string } | { href: string; category: string; kind: Exclude<VolumeKind, "article"> });

// An accession belongs to the book. Reordering the shelf does not change its imprint.
const editions: readonly Record[] = [
  { folio: "01", post: "blog/2026-03-01-writing-in-public", slug: "imprint", spine: "IMPRINT", cover: "Imprint", title: "写作与个人站", label: "PERSONAL NOTES / WRITING", stock: "#dacbb1", ink: "#472b2b" },
  { folio: "02", post: "blog/2026-03-08-notes-on-research-tools", slug: "tools", spine: "TOOLS", cover: "Tools", title: "研究工具的去留", label: "RESEARCH / INSTRUMENTS", stock: "#4b6062", ink: "#fff0ce" },
  { folio: "03", post: "blog/2026-03-15-vae-what-problem-does-it-solve", slug: "vae", spine: "LATENT SPACE", cover: "VAE", title: "VAE 与隐变量", label: "MODEL NOTES / LATENT SPACE", stock: "#a9a8c9", ink: "#242640" },
  { folio: "04", post: "blog/2026-04-19-ddpm-to-ddim-math-guide", slug: "ddim", spine: "DDIM", cover: "DDIM", title: "DDIM 确定性采样", label: "MODEL NOTES / SAMPLING", stock: "#b7654b", ink: "#21181c" },
  { folio: "05", post: "blog/2026-04-12-ddpm-math-guide", slug: "ddpm", spine: "DIFFUSION", cover: "DDPM", title: "DDPM 扩散模型笔记", label: "MODEL NOTES / DIFFUSION", stock: "#a5bda9", ink: "#162e36" },
  { folio: "06", post: "blog/2026-04-20-flow-matching-math-guide", slug: "flow", spine: "FLOW MATCHING", cover: "Flow", title: "Flow Matching 与向量场", label: "MODEL NOTES / VECTOR FIELDS", stock: "#e6ca91", ink: "#40322c" },
  { folio: "07", post: "blog/2026-03-29-lora-finetuning-principles-and-practice", slug: "lora", spine: "LoRA", cover: "LoRA", title: "LoRA 微调原理", label: "MODEL NOTES / LOW RANK", stock: "#e8bb3d", ink: "#342a1c" },
  { folio: "08", post: "blog/2026-03-22-openvla-repo-reading-guide", slug: "openvla-code", spine: "SOURCE CODE", cover: "Source", title: "OpenVLA 仓库阅读指南", label: "OPENVLA / SOURCE CODE", stock: "#a6bbb5", ink: "#1e3540" },
  { folio: "09", href: "/series/openvla/", kind: "series", category: "专题", slug: "openvla", spine: "OPENVLA", cover: "OpenVLA", title: "OpenVLA 专题", label: "CODE READING / OPENVLA", stock: "#234a95", ink: "#faf0ce" },
  { folio: "10", post: "blog/2026-06-20-icra-wbcd-logistics-packing-journal", slug: "wbcd", spine: "WBCD", cover: "WBCD", title: "WBCD 现场手记", label: "ICRA / COMPETITION JOURNAL", stock: "#ee582e", ink: "#231f1a" },
  { folio: "11", href: "/atlas/", kind: "atlas", category: "论文地图", slug: "atlas", spine: "ATLAS", cover: "Atlas", title: "Atlas 论文星图", label: "READING MAP / RESEARCH ATLAS", stock: "#252c40", ink: "#f0d8a3" },
  { folio: "12", href: "/papers/", kind: "radar", category: "论文选辑", slug: "radar", spine: "PAPER RADAR", cover: "Paper Radar", title: "Paper Radar 论文收录", label: "PAPER RADAR / EDITIONS", stock: "#dacfb6", ink: "#742f20" },
  { folio: "13", post: "blog/2026-04-22-visualize-rlds-libero-episode", slug: "libero", spine: "LIBERO", cover: "LIBERO", title: "可视化 LIBERO 数据集", label: "DATASET NOTES / LIBERO", stock: "#307360", ink: "#f7edcc" },
  { folio: "14", post: "blog/2026-04-11-openvla-oft-code-reading", slug: "oft", spine: "ACTION HEAD", cover: "OFT", title: "OpenVLA-OFT 代码解读", label: "OPENVLA / ACTION HEAD", stock: "#bdd2e1", ink: "#253642" },
  { folio: "15", post: "blog/2026-04-15-openvla-oft-libero-finetuning-reproduction", slug: "reproduction", spine: "REPRODUCTION", cover: "Replica", title: "在 LIBERO 上复现微调", label: "OPENVLA / REPRODUCTION", stock: "#704d5c", ink: "#f8ebd4" },
  { folio: "16", post: "blog/2026-04-20-steerable-policies-vs-openvla", slug: "steering", spine: "STEERING", cover: "Steering", title: "Steerable Policies 的控制接口", label: "ROBOTICS / CONTROL", stock: "#9fb19b", ink: "#253326" },
  { folio: "17", post: "blog/2026-04-05-deepspeed-vs-pytorch-ddp-engineering-tradeoffs", slug: "deepspeed", spine: "PARALLEL", cover: "Parallel", title: "DeepSpeed 与 PyTorch DDP", label: "ENGINEERING / PARALLELISM", stock: "#dbb19a", ink: "#3b251d" },
  { folio: "18", post: "blog/2026-05-12-loss-functions-from-maximum-likelihood", slug: "loss", spine: "LIKELIHOOD", cover: "Loss", title: "从最大似然到损失函数", label: "MODEL NOTES / LIKELIHOOD", stock: "#4c5a8b", ink: "#fff0ce" },
  { folio: "19", post: "blog/2026-05-20-claude-code-stable-network-guide", slug: "network", spine: "NETWORK", cover: "Network", title: "Claude Code 的网络配置", label: "ENGINEERING / NETWORKS", stock: "#e1c872", ink: "#273534" },
  { folio: "20", href: "/blog/", kind: "catalog", category: "文章目录", slug: "catalog", spine: "CATALOGUE", cover: "Index", title: "文章总目", label: "CATALOGUE / ARTICLE INDEX", stock: "#e9e4d4", ink: "#293f43" }
];

const designedPosts = new Map(editions.flatMap(item =>
  "post" in item ? [[item.post, item] as const] : []));

// For uncommissioned covers, the publication metadata sets the subject, title
// and illustration. The ID selects a repeatable binding without renumbering
// other books when an older post is added or a draft becomes public.
const automaticStocks = {
  "embodied-ai": [
    ["#a2b8ab", "#24372e"], ["#234858", "#f2e7c9"], ["#bbadcb", "#30293c"], ["#ceab89", "#452a24"]
  ],
  "tech-sharing": [
    ["#a6bdc8", "#213743"], ["#b09883", "#301e17"], ["#4e5874", "#f7e8cb"], ["#cec69c", "#313b25"]
  ],
  journal: [
    ["#be8c76", "#30201e"], ["#564451", "#f3dfc5"], ["#adc8b6", "#303d32"], ["#d9bc8e", "#34311f"]
  ]
} as const;
const subjects = { "embodied-ai": "ROBOT LEARNING", "tech-sharing": "TECHNICAL NOTES", journal: "JOURNAL" } as const;
const ornaments = ["contours", "interlace", "tessellation", "reeds"] as const;

export function getPostVolume(post: Post): Volume {
  const designed = designedPosts.get(post.id);
  const key = post.data.category ?? (post.id.startsWith("journal/") ? "journal" : "tech-sharing");
  const common = {
    kind: "article" as const, href: `/blog/${post.id}/`, post: post.id, category: blogCategoryLabels[key],
    image: post.data.cover_image, coverFit: post.data.cover_fit
  };
  if (designed) return { ...designed, ...common, art: designed.slug };

  const digest = createHash("sha256").update(post.id).digest();
  const [stock, ink] = automaticStocks[key][digest[0] % automaticStocks[key].length];
  const shortTitle = post.data.title.split(/[：:｜|]/)[0].trim() || post.data.title;
  const date = post.data.date.toISOString().slice(0, 10);
  const subject = post.data.tags?.find(tag => tag.trim())?.trim() ?? date;
  return {
    ...common, slug: `post-${post.id}`, folio: `F${digest.readUIntBE(0, 6).toString(36).toUpperCase().padStart(10, "0")}`,
    spine: shortTitle, cover: shortTitle, title: post.data.title, label: `${subjects[key]} / ${subject}`,
    stock, ink, art: post.data.cover_image ? "frontispiece" : ornaments[digest[1] % ornaments.length]
  };
}

export function getSpecialVolume(slug: SpecialSlug): Volume {
  const item = editions.find(edition => edition.slug === slug);
  if (!item || !("href" in item)) throw new Error(`Missing library edition: ${slug}`);
  return { ...item, art: item.slug };
}

export function getLibraryVolumes(posts: readonly Post[]): Volume[] {
  const published = new Map(posts.filter(post => !post.data.draft).map(post => [post.id, post]));
  const volumes: Volume[] = [];
  editions.forEach(item => {
    if ("href" in item) volumes.push({ ...item, art: item.slug });
    else if (published.has(item.post)) {
      volumes.push(getPostVolume(published.get(item.post)!));
      published.delete(item.post);
    }
  });
  const additions = [...published.values()].sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf() || a.id.localeCompare(b.id));
  volumes.push(...additions.map(getPostVolume));
  for (const field of ["folio", "slug"] as const) {
    const ids = new Set<string>();
    for (const volume of volumes) {
      if (ids.has(volume[field])) throw new Error(`Duplicate book ${field} "${volume[field]}" for ${volume.href}`);
      ids.add(volume[field]);
    }
  }
  return volumes;
}
