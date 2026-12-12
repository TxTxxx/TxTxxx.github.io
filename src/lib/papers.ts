import type { CollectionEntry } from "astro:content";
import sanitizeHtml from "sanitize-html";
import summaries from "../data/paperSummaries.json";

export type RadarPaper = {
  title: string; short_title?: string; url: string; summary: string; tags: string[];
  publication?: string; code_url?: string; guide_url?: string; note?: string;
  reading_status?: "收藏" | "初读" | "在读" | "精读";
  date: string; editionId: string;
};
const plain = (html = "") => sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} })
  .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
export function paperKey(url: string, title = "") {
  const arxiv = url.match(/arxiv\.org\/(?:abs|pdf)\/([^?#]+)/i);
  if (arxiv) return `arxiv:${arxiv[1].replace(/\.pdf$/i, "").replace(/v\d+$/, "")}`;
  return title.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "") || url.replace(/[?#].*$/, "").replace(/\/$/, "");
}
// Adapt historical Markdown without rewriting the archive. New editions use frontmatter entries.
export function editionPapers(edition: CollectionEntry<"paperRadar">): RadarPaper[] {
  const context = { date: edition.data.date.toISOString().slice(0, 10), editionId: edition.id };
  if (edition.data.papers) return edition.data.papers.map(paper => ({ ...paper, ...context }));
  return [...(edition.body || "").matchAll(/<section class="paper-brief[^\"]*">([\s\S]*?)<\/section>/g)].flatMap(match => {
    const html = match[1];
    const heading = html.match(/<h3>\s*<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/);
    if (!heading) return [];
    const url = heading[1];
    const title = plain(heading[2]).replace(/\s*↗$/, "");
    const take = plain(html.match(/class="editorial-take">([\s\S]*?)<\/p>/)?.[1]);
    const firstSentence = take.match(/^.*?[。！？](?:[”’])?/)?.[0] || take;
    const brief = summaries[url as keyof typeof summaries];
    return [{ ...context, title, url, short_title: brief?.short_title,
      publication: brief?.publication,
      summary: brief?.summary || (firstSentence.length > 170 ? `${firstSentence.slice(0, 167)}…` : firstSentence),
      tags: plain(html.match(/class="paper-kicker">([\s\S]*?)<\/div>/)?.[1]).split(/\s*·\s*/).filter(Boolean).slice(0, 2),
      guide_url: html.match(/class="deep-dive-link">\s*<a href="([^"]+)"/)?.[1],
      code_url: html.match(/href="(https:\/\/github\.com\/[^\"]+)"/)?.[1]
    }];
  });
}
export function collectPapers(editions: CollectionEntry<"paperRadar">[]) {
  const seen = new Map<string, RadarPaper>();
  const titles = new Map<string, RadarPaper>();
  for (const edition of editions) for (const paper of editionPapers(edition)) {
    const key = paperKey(paper.url, paper.title);
    const titleKey = paperKey("", paper.title);
    const existing = seen.get(key) || titles.get(titleKey);
    if (existing) {
      existing.guide_url ||= paper.guide_url;
      existing.note ||= paper.note;
      existing.reading_status ||= paper.reading_status;
      continue;
    }
    seen.set(key, paper); titles.set(titleKey, paper);
  }
  return [...seen.values()];
}
