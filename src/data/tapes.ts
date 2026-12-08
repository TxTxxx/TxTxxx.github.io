import { createHash } from "node:crypto";
import type { CollectionEntry } from "astro:content";
import { blogCategoryLabels } from "../lib/blog-categories.ts";

type Post = CollectionEntry<"blog">;

type SpecialSlug = "atlas" | "radar";
export type VolumeKind = "article" | SpecialSlug;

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
  { folio: "10", post: "blog/2026-06-20-icra-wbcd-logistics-packing-journal", slug: "wbcd", spine: "WBCD", cover: "WBCD", title: "WBCD 现场手记", label: "ICRA / COMPETITION JOURNAL", stock: "#ee582e", ink: "#231f1a" },
  { folio: "11", href: "/atlas/", kind: "atlas", category: "论文地图", slug: "atlas", spine: "ATLAS", cover: "Atlas", title: "Atlas 论文星图", label: "READING MAP / RESEARCH ATLAS", stock: "#252c40", ink: "#f0d8a3" },
  { folio: "12", href: "/papers/", kind: "radar", category: "论文选辑", slug: "radar", spine: "PAPER RADAR", cover: "Paper Radar", title: "Paper Radar 论文收录", label: "PAPER RADAR / EDITIONS", stock: "#dacfb6", ink: "#742f20" },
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
