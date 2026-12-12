import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { createDemoField } from "../src/lib/atlas-demo.js";
import { clustersForTopics, demoClusters, topicLabelsFor } from "../src/lib/atlas-topics.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = name => readFileSync(path.join(root, name), "utf8");
const graph = JSON.parse(read("src/data/researchGraph.json"));
const atlas = read("dist/atlas/index.html");
const exported = JSON.parse(atlas.match(/<script[^>]*id="atlas-data"[^>]*>([\s\S]*?)<\/script>/)[1]);
const personal = exported.nodes.filter(node => node.fieldMode === "personal");
assert.equal(personal.length, exported.nodes.length, "The overview loads the personal collection only");
const demo = createDemoField();
const demoClusterIds = new Set(demo.nodes.map(node => node.cluster));
const demoIds = new Set(demo.nodes.map(node => node.id));
assert.ok(demo.edges.every(edge => demoIds.has(edge.source) && demoIds.has(edge.target)));
assert.deepEqual(demoClusterIds, new Set(demoClusters.map(cluster => cluster.id)));
assert.deepEqual(clustersForTopics([]), ["uncategorized"]);
assert.deepEqual(clustersForTopics(["independent-study"]), ["uncategorized"]);
assert.deepEqual(clustersForTopics(["world model", "model-based-rl", "world-models"]), ["world", "rl"]);
assert.deepEqual(clustersForTopics(["generative-models", "basic"]), ["generative", "foundations"]);
assert.deepEqual(clustersForTopics(["visual-perception", "representation-learning", "agent-systems"]), ["vision", "agents"]);
assert.deepEqual(topicLabelsFor(["世界模型", "model-based-rl", "world model"]), ["World Models", "Model-Based RL"]);
assert.deepEqual(topicLabelsFor(["表征学习", "视觉感知"]), ["Representation Learning", "Visual Perception"]);
assert.deepEqual(topicLabelsFor(["尚未归类"]), ["Uncategorized"]);
for (const cluster of exported.clusters) {
  for (const label of [cluster.label, cluster.mapLabel]) assert.doesNotMatch(label, /\p{Script=Han}/u);
}
assert.equal(personal.length, graph.nodes.filter(node => node.type === "paper").length);
// Preserve the integration contract, including intentionally blank map labels.
const fieldMap = { title: "title", status: "status", readingLevel: "readingLevel", sourceUrl: "sourceUrl", zoteroUri: "zoteroUri", atlasLabel: "atlasLabel", cardHtml: "atlasCardHtml", cardImageCount: "atlasCardImages", year: "year", maturity: "maturity" };
for (const node of personal) {
  const source = graph.nodes.find(item => item.id === node.id);
  assert.ok(source, `Unknown personal node: ${node.id}`);
  for (const field of ["topics", "methods", "tasks", "benchmarks"]) {
    assert.deepEqual(node[field], source[field] ?? [], `${node.id}: changed ${field}`);
  }
  assert.deepEqual(node.fields, clustersForTopics(source.topics));
  assert.deepEqual(node.topicLabels, topicLabelsFor(source.topics));
  for (const [outputKey, sourceKey] of Object.entries(fieldMap)) {
    assert.deepEqual(node[outputKey], source[sourceKey], `${node.id}: changed ${sourceKey}`);
  }
}
assert.ok(atlas.includes('data-field-mode="personal"'));
assert.ok(!/data-cluster-picker|class="map-key"|data-field-mode="demo"/.test(atlas), "Atlas uses the full viewport without a footer, picker or demo switch");
assert.ok(!/data-atlas-search|data-view-mode|data-results/.test(atlas), "Atlas should remain a single constellation view");
assert.ok(!atlas.includes("data-focus-status"), "Atlas must not display an inferred reading-status badge");
const atlasClient = read("src/pages/atlas/index.astro").split("<script>")[1].split("</script>")[0];
assert.ok(!/statusLabel|data-focus-status|node\.(status|readingLevel)\b/.test(atlasClient), "Preserve reading metadata without turning it into public status labels");
for (const [, src] of atlas.matchAll(/<script[^>]+src="(\/_astro\/[^"?#]+\.js)"/g)) {
  assert.ok(!/待阅|未标注状态|data-focus-status/.test(read(`dist${src}`)), "Published Atlas script must not contain the removed status UI");
}

const radar = read("dist/papers/index.html");
assert.ok(!radar.includes("今日更新"));
assert.ok(radar.includes('class="edition-hero"'), "Radar should show the full latest edition");
assert.ok(radar.includes('data-paper-archive'), "Searchable date archive must remain available");
assert.ok(radar.includes('type="search"') && radar.includes('data-next'), "Archive search and pagination must remain available");
assert.ok(!radar.includes('class="month"') && !radar.includes('class="paper-row"'), "Compact monthly list should not replace the edition");
assert.ok(radar.includes('rel="canonical" href="https://txtxx.me/papers/"'));
const dial = JSON.parse(read("dist/papers/dial.json"));
const channels = JSON.parse(radar.match(/<script[^>]*data-broadcasts[^>]*>([\s\S]*?)<\/script>/)[1]);
assert.ok(channels.every(([id]) => Object.hasOwn(dial, id)), "Each radar mark must have a preview");
const publishedEditions = [];
const figureTargets = new Set();
for (const filename of readdirSync(path.join(root, "src/content/paper-radar"))) {
  if (!filename.endsWith(".md")) continue;
  const source = read(`src/content/paper-radar/${filename}`);
  if (/^draft:\s*true\s*$/m.test(source.split("---")[1] || "")) continue;
  const slug = filename.replace(/\.md$/, "");
  const html = read(`dist/papers/${slug}/index.html`);
  assert.ok(html.includes(`rel="canonical" href="https://txtxx.me/papers/${slug}/"`), `Wrong canonical: ${slug}`);
  const legacyCount = [...source.matchAll(/<section class="paper-brief/g)].length;
  if (legacyCount) assert.equal([...html.matchAll(/<section class="paper-brief/g)].length, legacyCount, `Missing or duplicated full paper cards: ${slug}`);
  assert.ok(!html.includes('class="original-edition"'), `Daily content should be visible, not collapsed: ${slug}`);
  assert.ok(html.includes('class="edition-hero"') && html.includes('data-paper-archive'), `Missing edition or archive: ${slug}`);
  const paperCount = Number(source.match(/^paper_count:\s*(\d+)/m)?.[1]);
  const papers = [...html.matchAll(/<section class="paper-brief" id="(paper-\d+)"[^>]*>([\s\S]*?)<\/section>/g)];
  assert.equal(papers.length, paperCount, `Wrong paper count: ${slug}`);
  assert.doesNotMatch(html, /href="\/papers\/deep-dive\//, `Guide link on the reading page: ${slug}`);
  for (const [, id, paper] of papers) {
    assert.ok(html.includes(`href="#${id}" data-paper-select`), `Missing selector: ${slug}#${id}`);
    assert.match(paper, /class="primary" href="https?:\/\//, `Missing original: ${slug}#${id}`);
    for (const [, figure] of paper.matchAll(/data-figure-id="([^"]+)"/g)) {
      figureTargets.add(`/papers/${slug}/?figure=${encodeURIComponent(figure)}#${id}`);
    }
  }
  const sample = dial[slug];
  assert.ok(sample && sample.title && papers[sample.paper - 1], `Missing radar preview: ${slug}`);
  if (sample.plate) assert.ok(existsSync(path.join(root, "dist", sample.plate)), `Missing preview image: ${slug}`);
  if (paperCount <= 1) assert.ok(!html.includes('class="best-first"'), `Redundant single-paper recommendation: ${slug}`);
  const date = source.match(/^date:\s*(\d{4}-\d{2}-\d{2})/m)?.[1];
  publishedEditions.push({ slug, date, legacyCount });
  assert.ok(radar.includes(date), `Missing date archive entry: ${slug}`);
}
assert.deepEqual(channels.map(([id]) => id).sort(), publishedEditions.map(issue => issue.slug).sort(),
  "All published editions must be tunable from the index");
if (process.env.PAPER_RADAR_PREVIEW !== "1") {
  assert.equal(Object.keys(dial).length, publishedEditions.length, "Only published editions belong in the dial");
}
const latest = publishedEditions.sort((a, b) => b.date.localeCompare(a.date))[0];
const gallery = read("dist/papers/figures/index.html");
const plates = [...gallery.matchAll(/class="read-plate" href="([^"]+)"/g)];
assert.equal(plates.length, (gallery.match(/class="plate"/g) || []).length, "Each figure must link to its paper");
for (const [, href] of plates) assert.ok(figureTargets.has(href), `Unmatched figure or paper: ${href}`);
assert.ok(radar.includes(`<time datetime="${latest.date}"`), "Index must display the newest published edition");
if (latest.legacyCount) assert.equal([...radar.matchAll(/<section class="paper-brief/g)].length, latest.legacyCount);

const guides = readdirSync(path.join(root, "src/content/paper-deep-dives")).filter(filename =>
  filename.endsWith(".md") && !/^draft:\s*true\s*$/m.test(read(`src/content/paper-deep-dives/${filename}`).split("---")[1] || "")
);
for (const filename of guides) {
  const slug = filename.replace(/\.md$/, "");
  const html = read(`dist/papers/deep-dive/${slug}/index.html`);
  const nav = html.match(/<nav[^>]*aria-label="本篇目录"[^>]*>([\s\S]*?)<\/nav>/)?.[1] || "";
  assert.ok(nav, `Missing guide navigation: ${slug}`);
  for (const [, id] of nav.matchAll(/href="#([^"]+)"/g)) assert.ok(html.includes(`id="${id}"`), `Broken anchor: ${slug}#${id}`);
  for (const [, src] of html.matchAll(/<img[^>]+src="(\/[^"?#]+)"/g)) assert.ok(existsSync(path.join(root, "dist", src)), `Missing image: ${src}`);
}
for (const html of [radar, read("dist/index.html"), read("dist/about/index.html")]) {
  assert.ok(!/<a\s[^>]*\bhref="#"/i.test(html), "Placeholder link remains on a primary page");
  for (const [, href] of html.matchAll(/<(?:a|link)\s[^>]*?\bhref="(\/(?!\/)[^"?#]*)"/gi)) {
    const target = path.join(root, "dist", href.endsWith("/") || !path.extname(href) ? `${href}/index.html` : href);
    assert.ok(existsSync(target), `Missing internal destination: ${href}`);
  }
}
// Samples may be rendered locally, but must never leak through an ordinary build.
const previewEdition = "dist/papers/2026-09-07-preview/index.html";
const previewGuide = "dist/papers/deep-dive/2026-09-07-co-training-preview/index.html";
if (process.env.PAPER_RADAR_PREVIEW === "1") {
  const sample = read(previewGuide);
  assert.ok(read(previewEdition).includes("图文样稿"));
  assert.equal([...sample.matchAll(/<figure class="paper-figure"/g)].length, 3);
  assert.equal([...sample.matchAll(/<img /g)].length, 3);
  for (const [, src] of sample.matchAll(/<img[^>]+src="(\/[^"?#]+)"/g)) assert.ok(existsSync(path.join(root, "dist", src)), `Missing sample image: ${src}`);
} else {
  assert.ok(!existsSync(path.join(root, previewEdition)) && !existsSync(path.join(root, previewGuide)), "Preview route leaked into ordinary build");
  assert.ok(!readdirSync(path.join(root, "dist/_astro")).some(name => /data-model-evaluation-figure-1|modality-ablation-figure-4|latent-action-data-scale-figure-8/.test(name)), "Preview image leaked into ordinary build");
}
assert.ok(!radar.includes("2026-09-07-preview"), "Draft sample must not appear in the public index");
console.log(`Verified ${personal.length} Obsidian papers, all Radar archives, ${guides.length} guide directories, images, primary links and sample publication boundaries.`);
