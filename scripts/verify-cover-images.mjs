import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { parse } from "parse5";
import { optimizedImage } from "../src/lib/optimized-image.mjs";

const root = new URL("../dist/", import.meta.url);
function files(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = new URL(entry.name + (entry.isDirectory() ? "/" : ""), directory);
    return entry.isDirectory() ? files(path) : entry.name.endsWith(".html") ? [path] : [];
  });
}
const seen = new Set();
async function checkMedia(node, responsive = false) {
  const attrs = Object.fromEntries((node.attrs ?? []).map(({ name, value }) => [name, value]));
  const classes = (attrs.class ?? "").split(/\s+/);
  const inArticle = responsive || classes.includes("post-body") || classes.includes("post-header-media");
  const galleryButton = node.tagName === "button" && "data-film-src" in attrs;
  if (node.tagName === "img" || node.tagName === "video" || galleryButton) {
    const source = galleryButton ? attrs["data-film-src"] : attrs.src;
    const variants = galleryButton ? attrs["data-film-srcset"] : attrs.srcset;
    if (source?.startsWith("/images/")) {
      assert.ok(existsSync(new URL(source.slice(1), root)), `Missing published original: ${source}`);
      if (inArticle && await optimizedImage(source)) {
        assert.ok(variants, `Missing responsive image for ${source}`);
      }
      for (const entry of variants?.split(",") ?? []) {
        const url = entry.trim().split(/\s+/)[0];
        if (!url.startsWith("/images/")) continue;
        assert.ok(existsSync(new URL(url.slice(1), root)), `Missing published image: ${url}`);
        seen.add(url);
      }
    }
  }
  for (const child of node.childNodes ?? []) await checkMedia(child, inArticle);
}

for (const path of [new URL("index.html", root), ...files(new URL("blog/", root))]) {
  await checkMedia(parse(readFileSync(path, "utf8")));
}
console.log(`Verified published blog media, gallery tabs and ${seen.size} responsive image files.`);
