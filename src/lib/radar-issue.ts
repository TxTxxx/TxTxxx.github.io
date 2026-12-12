import { getEntry, type CollectionEntry } from "astro:content";
import { atlasPaperHref } from "./atlas-papers";
import { editionPapers, paperKey } from "./papers";
import { paperFigures } from "./paper-figures";

// Older issues carry the research notes directly in the issue HTML. Their
// summaries use the same shape as new entries, but keep the full notes too.
function savedNotes(html: string) {
  return html.replace(/<p class="deep-dive-link">[\s\S]*?<\/p>/g, "")
    .replace(/<div class="paper-kicker">[\s\S]*?<\/div>/g, "")
    .replace(/<h3>[\s\S]*?<\/h3>/g, "")
    .replace(/；导读约 \d+ 分钟/g, "").trim();
}

function linkedFigures(guide?: CollectionEntry<"paperDeepDives">) {
  if (!guide) return [];
  // Some publications only allow a link. Use their existing page references
  // verbatim, with no fabricated figure number or locally copied image.
  const pages = new Map<string, string>();
  for (const match of (guide.body || "").matchAll(/<a href="(https?:\/\/[^"]+#page=\d+)"[^>]*>([^<]+)<\/a>/gi)) {
    const label = match[2].match(/(?:Figure|Table|图|表)\s*\d+[a-z]?/i)?.[0];
    if (!label || pages.has(match[1])) continue;
    pages.set(match[1], label);
  }
  return Array.from(pages, ([href, label]) => ({href, label}));
}

export async function issueReadings(edition: CollectionEntry<"paperRadar">) {
  const legacy = [...(edition.rendered?.html || "").matchAll(/<section class="paper-brief[^"]*">([\s\S]*?)<\/section>/g)];
  return Promise.all(editionPapers(edition).map(async (paper, index) => {
    const slug = paper.guide_url?.match(/^\/papers\/deep-dive\/([a-z0-9-]+)\/?$/)?.[1];
    const entry = slug ? await getEntry("paperDeepDives", slug) : undefined;
    const preview = edition.data.draft && import.meta.env.PAPER_RADAR_PREVIEW === "1" && slug?.endsWith("-preview");
    const reference = entry && (!entry.data.draft || preview) ? entry : undefined;
    const figures = reference ? paperFigures(reference) : [];
    const parts = paper.short_title?.split(/\s+·\s+|[：:]/) || [];
    const prefix = parts[0] || paper.title.split(/[:：]/)[0];
    const label = prefix.length <= 26 ? prefix
      : paper.tags.find(tag => tag.length <= 22 && tag !== "VLA") || paper.tags[0] || prefix.slice(0, 22).trimEnd() + "…";
    const headline = parts.slice(1).join(" · ") || paper.title;
    const arxiv = paperKey(paper.url).startsWith("arxiv:");
    const source = reference?.data.paper_url || (arxiv ? paper.url.replace("/abs/", "/pdf/") : paper.url);
    return {
      ...paper,
      label, headline, source,
      figures, facts: figures.length ? [] : linkedFigures(reference),
      project: reference?.data.project_url,
      publication: paper.publication?.replace("导读采用 ", ""),
      atlas: atlasPaperHref(paper.url),
      notes: legacy[index] ? savedNotes(legacy[index][1]) : "",
    };
  }));
}
