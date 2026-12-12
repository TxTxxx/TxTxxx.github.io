import { readFileSync, readdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";

// Astro caches the HTML and reading indexes. Their validity also depends on
// the local image assets and the two figure transforms, outside the Markdown.
export function imageRevision() {
  const hash = createHash("sha256");
  for (const plugin of ["rehype-blog-images.mjs", "optimized-image.mjs", "optimized-video.mjs", "rehype-paper-figures.mjs"]) {
    hash.update(readFileSync(new URL(plugin, import.meta.url)));
  }
  function scan(directory) {
    for (const entry of readdirSync(directory, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const path = new URL(entry.name + (entry.isDirectory() ? "/" : ""), directory);
      if (entry.isDirectory()) scan(path);
      else if (/\.(png|jpe?g|webp|mov|mp4)$/i.test(entry.name)) {
        const stat = statSync(path);
        hash.update(`${path.pathname}:${stat.size}:${stat.mtimeMs}`);
      }
    }
  }
  scan(new URL("../../public/images/", import.meta.url));
  return hash.digest("hex");
}
