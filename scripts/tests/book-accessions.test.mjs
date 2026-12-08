import test from "node:test";
import assert from "node:assert/strict";
import { getLibraryVolumes, getPostVolume, getSpecialVolume } from "../../src/data/tapes.ts";

function post(id, extra = {}) {
  return { id, data: { title: "新研究手记：数据与实验", summary: "摘要", tags: ["对照实验"], date: new Date("2026-12-01"), draft: false, ...extra } };
}

test("a publication acquires the same accession on all routes, independently of dates, titles or insertion order", () => {
  const first = post("blog/published-first", { category: "embodied-ai", cover_image: "/images/figure.png", cover_fit: "contain" });
  const second = post("journal/another-publication");
  const draft = post("blog/private-draft", { draft: true });
  const shelf = getLibraryVolumes([draft, first, second]);
  const book = getPostVolume(first);
  assert.equal(book.kind, "article");
  assert.deepEqual(shelf.find(item => item.post === first.id), book);
  assert.equal(book.href, `/blog/${first.id}/`);
  assert.equal(book.image, first.data.cover_image);
  assert.equal(book.coverFit, "contain");
  assert.equal(book.art, "frontispiece");
  assert.equal(book.cover, "新研究手记");
  assert.match(book.label, /对照实验/);
  assert.equal(getPostVolume(second).category, "保研日志");
  assert.ok(!shelf.some(item => item.post === draft.id));
  assert.notEqual(book.folio, getPostVolume(second).folio);
  const updated = post(first.id, { title: "修订后的标题", date: new Date("2026-12-11") });
  const after = getLibraryVolumes([second, post("blog/earlier-publication"), updated]);
  assert.equal(after.find(item => item.post === first.id).folio, book.folio);
  assert.equal(getPostVolume(updated).slug, book.slug);
});

test("the three retained volumes keep their bindings, destinations, and accession numbers", () => {
  const destinations = [
    ["atlas", "11", "atlas", "/atlas/"],
    ["radar", "12", "radar", "/papers/"]
  ];
  const journal = post("blog/2026-06-20-icra-wbcd-logistics-packing-journal");
  const shelf = getLibraryVolumes([journal]);
  for (const [slug, folio, kind, href] of destinations) {
    const special = getSpecialVolume(slug);
    assert.deepEqual(shelf.find(item => item.slug === slug), special);
    assert.deepEqual([special.folio, special.kind, special.href], [folio, kind, href]);
  }
  assert.deepEqual(shelf.map(item => item.slug), ["wbcd", "atlas", "radar"]);
  assert.equal(shelf[0].folio, "10");
  assert.equal(shelf[0].href, `/blog/${journal.id}/`);
  assert.equal(new Set(shelf.map(item => item.slug)).size, shelf.length);
  assert.equal(new Set(shelf.map(item => item.folio)).size, shelf.length);
});
