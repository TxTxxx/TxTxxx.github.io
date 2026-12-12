import assert from "node:assert/strict";
import test from "node:test";
import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import rehypePaperFigures from "../../src/lib/rehype-paper-figures.mjs";

test("new guide figures get independent targets and retain the supplied PDF pages", async () => {
  const processor = await createMarkdownProcessor({ syntaxHighlight: false, rehypePlugins: [rehypePaperFigures] });
  const guide = `<section id="experiments"><h2>Experiments</h2>
    <figure><img alt="Ablation" src="/images/new-ablation.png">
      <figcaption>Table F.2，<a href="https://example.com/paper.pdf#page=11">原 PDF</a>。
      <a href="https://example.com/project#page=3">项目页</a></figcaption></figure>
    <figure><a href="https://example.com/paper.pdf#page=12"><img alt="Detail" src="/images/new-detail.png"></a>
      <figcaption>Table F.2，局部放大。</figcaption></figure>
    <figure><a href="https://example.com/paper.pdf#page=15">Figure 8</a></figure>
  </section>`;
  const { metadata, code } = await processor.render(guide, {
    fileURL: new URL("../../src/content/paper-deep-dives/example.md", import.meta.url),
    frontmatter: { paper_url: "https://example.com/paper.pdf" }
  });
  const figures = metadata.frontmatter.paperFigures;
  assert.deepEqual(figures.map(f => f.label), ["Table F.2", "Table F.2"]);
  assert.deepEqual(figures.map(f => f.src), ["/images/new-ablation.png", "/images/new-detail.png"]);
  assert.deepEqual(figures.map(f => f.sources), [11, 12].map(page => [{ href: `https://example.com/paper.pdf#page=${page}`, page }]));
  assert.equal(new Set(figures.map(f => f.id)).size, figures.length);
  assert.equal(new Set(figures.map(f => f.plateId)).size, figures.length);
  for (const { id, plateId } of figures) {
    assert.ok(code.includes(`<figure id="${id}">`));
    assert.ok(code.includes(`href="/papers/figures/#${encodeURI(plateId)}"`));
  }
});
