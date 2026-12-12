import assert from "node:assert/strict";
import { closeSync, fstatSync, openSync, readFileSync, readSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const read = path => readFileSync(resolve(dist, path), "utf8");
function asset(src) {
  assert.match(src, /^\/(?!\/)/, "Expected a local media URL");
  const file = resolve(dist, decodeURIComponent(src.split(/[?#]/)[0].slice(1)));
  assert.ok(file.startsWith(dist), src);
  const stat = statSync(file);
  assert.ok(stat.isFile() && stat.size, "Missing or empty asset: " + src);
  return file;
}

const atlas = read("atlas/index.html").match(/<script[^>]*id="atlas-data"[^>]*>([\s\S]*?)<\/script>/);
assert.ok(atlas, "Missing Atlas data");
const { nodes, media } = JSON.parse(atlas[1]);
const images = new Set();
for (const { cardHtml } of nodes) {
  for (const [, src] of (cardHtml || "").matchAll(/<img\b[^>]*?\ssrc=["']([^"']+)["']/gi)) {
    if (/^\/images\/atlas-cards\/.+\.(png|jpe?g|webp|avif)$/i.test(src)) images.add(src);
  }
}
assert.deepEqual(new Set(Object.keys(media)), images, "Atlas previews must match the published card images");
let candidates = 0;
for (const src of images) {
  const original = await sharp(asset(src)).metadata();
  const { width, height, srcset } = media[src];
  assert.deepEqual([width, height], [original.width, original.height], "Incorrect original size: " + src);
  const widths = new Set([Math.min(432, width), Math.min(960, width)]);
  for (const entry of srcset.split(",")) {
    const match = entry.trim().match(/^(\S+)\s+(\d+)w$/);
    assert.ok(match, "Invalid preview descriptor: " + entry);
    const preview = await sharp(asset(match[1])).metadata();
    assert.equal(preview.width, Number(match[2]), "Incorrect preview width: " + entry);
    assert.ok(widths.delete(preview.width), "Unexpected or duplicate width: " + entry);
    // Astro rounds at the 432px base size and again for each srcset width.
    const rounding = .5 + .5 * preview.width / 432;
    assert.ok(Math.abs(preview.height - preview.width * height / width) <= rounding, "Distorted preview: " + entry);
    candidates++;
  }
  assert.equal(widths.size, 0, "Incomplete preview set: " + src);
}

// Read only top-level ISO BMFF headers, not the video payload or strings inside it.
function checkFastStart(file) {
  const fd = openSync(file, "r");
  try {
    const size = fstatSync(fd).size;
    const header = Buffer.alloc(16);
    let moov = false;
    for (let pos = 0; pos < size;) {
      assert.ok(readSync(fd, header, 0, 16, pos) >= 8, "Truncated MP4: " + file);
      const type = header.toString("ascii", 4, 8);
      const length = header.readUInt32BE();
      const bytes = length === 1 ? Number(header.readBigUInt64BE(8)) : length || size - pos;
      assert.ok(bytes >= (length === 1 ? 16 : 8) && pos + bytes <= size, "Invalid MP4 box: " + file);
      if (type === "moov") moov = true;
      if (type === "mdat") return assert.ok(moov, "MP4 metadata must precede media: " + file);
      pos += bytes;
    }
    assert.fail("Missing MP4 media data: " + file);
  } finally {
    closeSync(fd);
  }
}

const journal = read("blog/blog/2026-06-20-icra-wbcd-logistics-packing-journal/index.html");
const videos = [...journal.matchAll(/<video\b([^>]*)>([\s\S]*?)<\/video>/gi)];
assert.ok(videos.length, "Missing WBCD videos");
let optimized = 0;
for (const [, attrs, body] of videos) {
  assert.match(attrs, /\spreload="none"/, "WBCD videos should not preload");
  const sources = [...body.matchAll(/<source\b[^>]*\ssrc="([^"]+)"/gi)].map(match => match[1]);
  const direct = attrs.match(/\ssrc="([^"]+)"/)?.[1];
  const original = direct || sources.find(src => /\.mov$/i.test(src));
  assert.match(original, /^\/images\/WBCD\/.+\.mov$/i, "Missing WBCD original");
  asset(original);
  if (direct && !sources.length) {
    assert.ok(!process.argv.includes("--require-web-video"), "Missing web video for " + original);
    continue; // Local builds without FFmpeg can use the original file.
  }
  assert.ok(!direct, "A video src attribute would override its MP4 source");
  assert.match(sources[0], /^\/images\/generated\/.+\.mp4$/, "Missing preferred web video");
  await sharp(asset(attrs.match(/\sposter="([^"]+)"/)?.[1])).metadata();
  checkFastStart(asset(sources[0]));
  optimized++;
}
console.log("Verified %d Atlas images, %d previews, %d WBCD videos (%d fast-start, %d original-only).",
  images.size, candidates, videos.length, optimized, videos.length - optimized);
