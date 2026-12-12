import { getImage } from "astro:assets";

const assets = import.meta.glob<ImageMetadata>(
  "/public/images/atlas-cards/**/*.{png,jpg,jpeg,webp,avif}",
  { eager: true, import: "default" },
);

// Keep the exported HTML and original URLs intact. Only size the images used
// by public cards, including screenshots from future vault exports.
export async function atlasMedia(cards: (string | undefined)[]) {
  const sources = new Set<string>();
  for (const html of cards) {
    if (!html) continue;
    for (const [, src] of html.matchAll(/<img\b[^>]*?\ssrc=["']([^"']+)["']/gi)) {
      if (assets["/public" + src]) sources.add(src);
    }
  }
  const entries = await Promise.all([...sources].map(async src => {
    const preview = await getImage({
      src: assets["/public" + src], width: 432, widths: [432, 960], format: "webp", quality: 90,
    });
    const original = preview.options.src as ImageMetadata;
    return [src, { width: original.width, height: original.height, srcset: preview.srcSet.attribute }];
  }));
  return Object.fromEntries(entries);
}
