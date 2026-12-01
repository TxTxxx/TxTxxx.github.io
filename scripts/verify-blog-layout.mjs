import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { createMarkdownProcessor, parseFrontmatter } from "@astrojs/markdown-remark";
import config from "../astro.config.mjs";

const root = new URL("../", import.meta.url);
const read = name => readFileSync(new URL(name, root), "utf8");
const files = directory => readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
  const child = new URL(`${entry.name}${entry.isDirectory() ? "/" : ""}`, directory);
  return entry.isDirectory() ? files(child) : entry.name.endsWith(".md") ? [child] : [];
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
for (const href of ["/atlas/", "/papers/", "/series/openvla/", "/blog/"]) {
  assert.ok(tapeLinks.some(book => book.href === href), `Missing shelf destination: ${href}`);
}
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
const library = read("dist/blog/index.html");
const cards = [...library.matchAll(/<article\b[^>]*class="post-card[^"]*"[^>]*>[\s\S]*?<\/article>/g)].map(match => match[0]);
const published = files(new URL("src/content/blog/", root)).map(file => ({
  file,
  ...parseFrontmatter(readFileSync(file, "utf8"))
})).filter(post => !post.frontmatter.draft);
assert.equal(tapeLinks.filter(book => book.href !== "/blog/" && book.href.startsWith("/blog/")).length, published.length, "Every published article must have its own physical volume");
assert.equal(cards.length, published.length, "Every published article must appear once in the article library");
assert.equal(cards.filter(card => /class="[^"]*\bfeatured\b/.test(card)).length, Math.min(2, published.length));
assert.equal(new Set(cards.map(card => card.match(/href="([^"]+)"/)[1])).size, cards.length);

const processor = await createMarkdownProcessor(config.markdown);
for (const post of published) {
  const id = decodeURIComponent(post.file.pathname.split("/src/content/blog/")[1]).replace(/\.md$/, "");
  const href = `/blog/${id}/`;
  const card = cards.find(value => value.includes(`href="${href}"`));
  assert.ok(card, `Missing card: ${id}`);
  assert.ok(card.includes(`data-cover-fit="${post.frontmatter.cover_fit ?? "contain"}"`), `Lost per-post image policy: ${id}`);
  assert.ok(card.includes(escape(post.frontmatter.title)), `Changed title: ${id}`);
  assert.ok(card.includes(escape(post.frontmatter.summary)), `Changed summary: ${id}`);
  const date = new Date(post.frontmatter.date).toISOString().slice(0, 10);
  assert.ok(card.includes(`<time datetime="${date}"`));
  const html = read(`dist${href}index.html`);
  const binding = tapeLinks.find(book => book.href === href);
  assert.ok(binding, `Missing book on the home shelf: ${id}`);
  assert.ok(html.includes(`data-motion-book="${binding.slug}"`), `Reader transition must include the whole binding: ${id}`);
  assert.ok(html.includes(`data-jacket-id="${binding.slug}"`), `Article must display the jacket seen on the shelf: ${id}`);
  assert.ok(html.includes(`href="/?tape=${binding.slug}"`), `Reading page must return to its book: ${id}`);
  const masthead = html.match(/<header class="post-header"[^>]*>([\s\S]*?)<\/header>/)[1];
  assert.ok(masthead.includes(`<time datetime="${date}"`));
  assert.ok(masthead.includes(escape(post.frontmatter.title)));
  assert.equal(masthead.includes('class="post-header-media"'), Boolean(post.frontmatter.cover_image));
  if (post.frontmatter.cover_image) {
    assert.ok(masthead.includes(`data-cover-fit="${post.frontmatter.cover_fit ?? "contain"}"`), `Article cover lost its fit policy: ${id}`);
    assert.ok(masthead.indexOf('class="post-meta"') < masthead.indexOf('class="post-header-media"'), "Cover must follow the full-width title and metadata");
    assert.ok(card.includes(`src="${post.frontmatter.cover_image}"`));
    assert.ok(existsSync(new URL(`dist${post.frontmatter.cover_image}`, root)));
  }
  const start = html.match(/<div class="post-body"[^>]*>/);
  const body = html.slice(start.index + start[0].length, html.lastIndexOf("</article>")).trim().replace(/<\/div>$/, "").trim();
  const expected = (await processor.render(post.content, { fileURL: post.file, frontmatter: post.frontmatter })).code;
  assert.equal(compact(body), compact(expected), `Layout must not change handwritten Markdown: ${id}`);
  assert.ok(header(html).includes(`href="/?tape=${binding.slug}"`), "Reader brand must return to the current book");
  assert.equal([...header(html).matchAll(/<a\s/g)].length, 1, "Use volumes for navigation");
}

// Execute the built filter script against a small DOM-shaped fixture, without browser QA.
const filterScript = [...library.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(match => match[1]).find(code => code.includes("archive-filter"));
assert.ok(filterScript, "Missing built archive filter script");
const element = dataset => {
  const attributes = new Map();
  const classes = new Set();
  const listeners = {};
  return {
    dataset, attributes, classes, listeners,
    classList: { toggle: (name, on) => on ? classes.add(name) : classes.delete(name) },
    toggleAttribute: (name, on) => on ? attributes.set(name, "") : attributes.delete(name),
    hasAttribute: name => attributes.has(name),
    getBoundingClientRect: () => ({ left: 0, top: 0, bottom: 100 }),
    setAttribute: (name, value) => attributes.set(name, value),
    addEventListener: (name, callback) => { listeners[name] = callback; }
  };
};
const archiveCards = cards.filter(card => !/class="[^"]*\bfeatured\b/.test(card)).map(card => element({ category: card.match(/data-category="([^"]+)"/)[1] }));
const filters = [...library.matchAll(/<button[^>]*data-filter="([^"]+)"/g)].map(match => element({ filter: match[1] }));
const grid = element({});
grid.querySelectorAll = () => archiveCards;
const empty = element({});
const count = element({});
const clear = element({});
let focusReturned = false;
filters[0].focus = () => { focusReturned = true; };
const motionPreference = { matches: false, addEventListener: (_, callback) => { motionPreference.onChange = callback; } };
const animations = [];
archiveCards.forEach(card => {
  card.animate = (frames, options) => {
    const animation = { frames, options, cancelled: false, cancel() { this.cancelled = true; } };
    animations.push(animation);
    return animation;
  };
});
runInNewContext(filterScript, {
  window: { matchMedia: () => motionPreference, addEventListener() {}, innerHeight: 800 },
  document: {
    addEventListener() {},
    querySelectorAll: () => filters,
    querySelector: selector => ({
      "[data-archive-grid]": grid,
      "[data-empty-state]": empty,
      "[data-filter-count]": count,
      "[data-clear-filter]": clear,
      '[data-filter="all"]': filters[0]
    })[selector] ?? null
  }
});
const checkFilter = category => {
  for (const card of archiveCards) {
    assert.equal(card.attributes.has("hidden"), category !== "all" && category !== card.dataset.category);
  }
  for (const filter of filters) {
    assert.equal(filter.attributes.get("aria-pressed"), String(filter.dataset.filter === category));
    assert.equal(filter.classes.has("active"), filter.dataset.filter === category);
  }
  const hasResults = archiveCards.some(card => !card.attributes.has("hidden"));
  assert.equal(count.textContent, `显示 ${archiveCards.filter(card => !card.attributes.has("hidden")).length} 篇`);
  assert.equal(empty.attributes.has("hidden"), hasResults);
  assert.equal(grid.attributes.has("hidden"), !hasResults);
};
checkFilter("all");
for (const filter of [...filters, filters[0]]) {
  filter.listeners.click();
  checkFilter(filter.dataset.filter);
}
// A future empty category must show the empty state; returning to All must recover.
const originalFilter = filters[0].dataset.filter;
filters[0].dataset.filter = "missing-test-category";
filters[0].listeners.click();
checkFilter("missing-test-category");
filters[0].dataset.filter = originalFilter;
clear.listeners.click();
checkFilter("all");
assert.ok(focusReturned, "Clearing the filter must return focus to All");
assert.ok(animations.length > 0, "Newly visible cards should animate after filtering");
motionPreference.matches = true;
motionPreference.onChange();
assert.ok(animations.every(animation => animation.cancelled), "Reduced motion must cancel running animations");
const animationCount = animations.length;
filters[1].listeners.click();
checkFilter(filters[1].dataset.filter);
clear.listeners.click();
checkFilter("all");
assert.equal(animations.length, animationCount, "Reduced motion must not create spatial animations");

// Keep CSS display rules from overriding the native hidden attribute.
const cardSource = read("src/components/PostCard.astro");
const indexSource = read("src/pages/blog/index.astro");
// A percentage-height frame in an auto-sized flex item lets source image dimensions
// change card geometry. Reserve the frame first, then crop a positioned image inside it.
const frameCSS = cardSource.match(/\.post-card-media-frame\s*\{([^}]+)\}/)[1];
const imageCSS = cardSource.match(/\.post-card-media img\s*\{([^}]+)\}/)[1];
assert.match(frameCSS, /position:\s*relative/);
assert.match(frameCSS, /aspect-ratio:\s*2 \/ 1\s*;/);
assert.ok(!/height:\s*100%/.test(frameCSS), "Frame height must not depend on an indefinite parent height");
assert.match(imageCSS, /position:\s*absolute/);
assert.match(imageCSS, /inset:\s*0/);
assert.match(imageCSS, /object-fit:\s*contain/, "Unmarked technical figures must preserve their information");
assert.match(cardSource, /\.post-card\.cover-image \.post-card-media img\s*\{\s*object-fit:\s*cover/, "Photos explicitly marked cover should still crop to fill the frame");
assert.ok(!cardSource.includes("flex-basis: 10rem"), "Archive diagrams must not be squeezed into small side thumbnails");
assert.match(cardSource, /\.featured \.post-card-media-frame\s*\{\s*aspect-ratio:\s*16 \/ 9/);
for (const card of cards) {
  if (!card.includes("<img")) continue;
  const featured = /class="[^"]*\bfeatured\b/.test(card);
  assert.ok(card.includes(`loading="${featured ? "eager" : "lazy"}"`), "Featured covers should load eagerly; archive covers may load lazily");
}
assert.match(cardSource, /\.post-card\[hidden\]\s*\{\s*display:\s*none/);
assert.match(indexSource, /\.archive-grid\[hidden\],\s*\.archive-empty\[hidden\]\s*\{\s*display:\s*none/);
assert.ok(!read("src/pages/blog/[...slug].astro").includes("1.25fr) 26rem"), "Fixed cover column must not squeeze article titles");
console.log(`Verified ${published.length} article cards, unchanged rendered bodies, cover/no-cover mastheads, bookshelf navigation and built category filters including empty/reset states.`);
