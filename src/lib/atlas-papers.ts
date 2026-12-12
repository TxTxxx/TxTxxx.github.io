import type { CollectionEntry } from "astro:content";
import researchGraph from "../data/researchGraph.json";
import { editionPapers, paperKey } from "./papers";

// The same paper may link to an arXiv abstract, a versioned PDF or both.
// Other publishers can encode the identity in a query string, so keep the full URL.
function sourceKey(url: string) {
  return /^https?:\/\/(?:www\.)?arxiv\.org\/(?:abs|pdf)\//i.test(url) ? paperKey(url) : url;
}

// Checked against the title and full author order in each issue or guide.
// UWM and UniPi lack source URLs in the export. VPP uses the arXiv preprint
// in Atlas and the ICML proceedings in Radar. Never infer identity from a label.
const verifiedSources = new Map([
  ["zhuUnifiedWorldModels", "arxiv:2504.02792"],
  ["duLearningUniversalPolicies", "arxiv:2302.00111"],
  ["huVideoPredictionPolicy2025", "https://proceedings.mlr.press/v267/hu25g.html"],
]);
const atlasIds = new Map<string, string>();
for (const node of researchGraph.nodes) {
  if (node.type !== "paper") continue;
  const alias = verifiedSources.get(node.citekey ?? "");
  if (alias && !atlasIds.has(alias)) atlasIds.set(alias, node.id);
  if (node.sourceUrl) atlasIds.set(sourceKey(node.sourceUrl), node.id);
}

export function atlasPaperHref(url: string) {
  const id = atlasIds.get(sourceKey(url));
  return id ? `/atlas/?paper=${encodeURIComponent(id)}` : undefined;
}

export function radarLinksByPaper(editions: CollectionEntry<"paperRadar">[]) {
  const links = new Map<string, string>();
  // A paper may reappear in a later issue. Match the archive's newest-first order.
  const newestFirst = [...editions].sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
  for (const edition of newestFirst) {
    editionPapers(edition).forEach((paper, index) => {
      const id = atlasIds.get(sourceKey(paper.url));
      if (!id || links.has(id)) return;
      links.set(id, `/papers/${edition.id}/#paper-${index + 1}`);
    });
  }
  return links;
}
