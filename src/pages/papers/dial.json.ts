import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { issueReadings } from "../../lib/radar-issue";
import { figureThumbnail } from "../../lib/figure-thumbnail";

// One small, on-demand index for the receiver. Use the same published
// reading and image transforms as the full edition, without loading its HTML.
export const GET: APIRoute = async () => {
  const preview = import.meta.env.PAPER_RADAR_PREVIEW === "1";
  const editions = await getCollection("paperRadar", ({ id, data }) =>
    !data.draft || (preview && id.endsWith("-preview"))
  );
  const entries = await Promise.all(editions.map(async edition => {
    const papers = await issueReadings(edition);
    const index = Math.max(0, papers.findIndex(paper => paper.title === edition.data.best_first));
    const lead = papers[index];
    const plate = lead?.figures[0];
    const thumb = plate && plate.src.startsWith("/") ? await figureThumbnail(plate.src) : null;
    return [edition.id, {
      title: lead?.title || edition.data.title,
      summary: lead?.summary || edition.data.summary,
      plate: thumb?.srcset?.split(",").at(-1)?.trim().split(/\s+/)[0] || thumb?.src,
      alt: thumb ? plate.alt || plate.label : undefined,
      paper: index + 1
    }];
  }));
  return Response.json(Object.fromEntries(entries));
};
