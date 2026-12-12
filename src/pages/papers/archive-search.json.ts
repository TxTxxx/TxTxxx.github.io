import type { APIRoute } from "astro";
import { getCollection } from "astro:content";

// Each edition links the complete archive. Only keyword searches need the full text.
export const GET: APIRoute = async () => {
  const preview = import.meta.env.PAPER_RADAR_PREVIEW === "1";
  const editions = await getCollection("paperRadar", ({ id, data }) =>
    !data.draft || (preview && id.endsWith("-preview"))
  );
  const index = Object.fromEntries(editions.map(({ id, data, body }) => [
    id,
    [data.title, data.focus, data.best_first,
      ...(data.papers || []).map(paper => `${paper.title} ${paper.short_title || ""} ${paper.tags.join(" ")}`),
      (body || "").replace(/<[^>]+>/g, " ")
    ].join(" ").toLocaleLowerCase()
  ]));
  return Response.json(index);
};
