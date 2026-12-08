import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { createMarkdownProcessor, parseFrontmatter } from "@astrojs/markdown-remark";
import config from "../astro.config.mjs";

const root = new URL("../", import.meta.url);
const read = name => readFileSync(new URL(name, root), "utf8");
const files = (directory, extension) => readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
  const child = new URL(`${entry.name}${entry.isDirectory() ? "/" : ""}`, directory);
  return entry.isDirectory() ? files(child, extension) : entry.name.endsWith(extension) ? [child] : [];
});
const compact = html => html.replace(/>\s+</g, "><").trim();
const escape = text => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// Every physical sleeve must lead somewhere even with JavaScript disabled.
const shelf = read("dist/index.html");
const shelfHead = shelf.split("</head>", 1)[0];
const shelfModule = shelfHead.match(/<script\b[^>]*>/g)?.find(tag => tag.includes('blocking="render"') && tag.includes('type="module"'));
const shelfAsset = shelfModule?.match(/\bsrc="([^"]+)"/)?.[1];
assert.ok(shelfAsset && existsSync(new URL(`dist${shelfAsset}`, root)), "The first-paint shelf module must be present in the published build");
const tapeLinks = [...shelf.matchAll(/<a class="tape"[^>]+>/g)].map(([tag]) => ({
  slug: tag.match(/data-tape-link="([^"]+)"/)[1], href: tag.match(/href="([^"]+)"/)[1]
}));
const header = html => html.match(/<header class="site-header"[^>]*>([\s\S]*?)<\/header>/)[1];
assert.equal([...header(shelf).matchAll(/<a\s/g)].length, 1, "Home header only links to the bookshelf");
assert.equal(new Set(tapeLinks.map(tape => tape.slug)).size, tapeLinks.length);
for (const { slug, href } of tapeLinks) {
  assert.ok(shelf.includes(`data-tape-cover="${slug}"`));
  assert.ok(existsSync(new URL(`dist${href}index.html`, root)), `Broken tape: ${slug}`);
  const destination = read(`dist${href}index.html`);
  if (destination.includes(`data-motion-book="${slug}"`)) {
    assert.match(destination.split("</head>", 1)[0], /<link\b[^>]*rel="expect"[^>]*href="#edition-cover"/);
    assert.ok(destination.includes('id="edition-cover"'), `Missing first-paint cover: ${slug}`);
  }
}
const legacyLibrary = read("dist/blog/index.html");
assert.match(legacyLibrary, /<meta[^>]+http-equiv="refresh"[^>]+content="0;url=\/\?tape=wbcd"/i, "The catalogue bookmark must return to WBCD on the bookshelf");
assert.ok(!existsSync(new URL("dist/series/openvla/index.html", root)), "The retired series should not publish an index");

const published = files(new URL("src/content/blog/", root), ".md").map(file => {
  const id = decodeURIComponent(file.pathname.split("/src/content/blog/")[1]).replace(/\.md$/, "");
  return { file, href: `/blog/${id}/`, ...parseFrontmatter(readFileSync(file, "utf8")) };
}).filter(post => !post.frontmatter.draft);
const articlePaths = published.map(post => post.href);
assert.deepEqual(tapeLinks.map(book => book.href).sort(), ["/atlas/", "/papers/", ...articlePaths].sort(), "The shelf must list each published article, Atlas and Paper Radar exactly once");
const builtArticleFiles = files(new URL("dist/blog/", root), ".html").map(file => decodeURIComponent(file.pathname.split("/dist")[1])).sort();
assert.deepEqual(builtArticleFiles, ["/blog/index.html", ...articlePaths.map(path => `${path}index.html`)].sort(), "The build must contain only current publications and the old catalogue redirect");

const processor = await createMarkdownProcessor(config.markdown);
for (const post of published) {
  const date = new Date(post.frontmatter.date).toISOString().slice(0, 10);
  const html = read(`dist${post.href}index.html`);
  assert.ok(html.includes(`<meta name="description" content="${escape(post.frontmatter.summary).replaceAll('"', "&quot;")}"`), `Changed summary: ${post.href}`);
  const binding = tapeLinks.find(book => book.href === post.href);
  assert.ok(binding, `Missing book on the home shelf: ${post.href}`);
  assert.ok(html.includes(`data-motion-book="${binding.slug}"`), `Reader transition must include the whole binding: ${post.href}`);
  assert.ok(html.includes(`data-jacket-id="${binding.slug}"`), `Article must display the jacket seen on the shelf: ${post.href}`);
  assert.ok(html.includes(`href="/?tape=${binding.slug}"`), `Reading page must return to its book: ${post.href}`);
  const masthead = html.match(/<header class="post-header"[^>]*>([\s\S]*?)<\/header>/)[1];
  assert.ok(masthead.includes(`<time datetime="${date}"`));
  assert.ok(masthead.includes(escape(post.frontmatter.title)));
  assert.equal(masthead.includes('class="post-header-media"'), Boolean(post.frontmatter.cover_image));
  if (post.frontmatter.cover_image) {
    assert.ok(masthead.includes(`data-cover-fit="${post.frontmatter.cover_fit ?? "contain"}"`), `Article cover lost its fit policy: ${post.href}`);
    assert.ok(masthead.indexOf('class="post-meta"') < masthead.indexOf('class="post-header-media"'), "Cover must follow the full-width title and metadata");
    assert.ok(existsSync(new URL(`dist${post.frontmatter.cover_image}`, root)));
  }
  const start = html.match(/<div class="post-body"[^>]*>/);
  const body = html.slice(start.index + start[0].length, html.lastIndexOf("</article>")).trim().replace(/<\/div>$/, "").trim();
  const expected = (await processor.render(post.content, { fileURL: post.file, frontmatter: post.frontmatter })).code;
  assert.equal(compact(body), compact(expected), `Layout must not change handwritten Markdown: ${post.href}`);
  assert.ok(header(html).includes(`href="/?tape=${binding.slug}"`), "Reader brand must return to the current book");
  assert.equal([...header(html).matchAll(/<a\s/g)].length, 1, "Use volumes for navigation");
}

console.log(`Verified ${tapeLinks.length} shelf destinations, ${published.length} published manuscript(s), cover rendering, return navigation and public blog routes.`);
