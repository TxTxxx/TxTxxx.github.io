import assert from "node:assert/strict";
import test from "node:test";
import { createReceiver } from "../../src/lib/radar-preview.ts";

const samples = {
  a: { title: "First", summary: "A", plate: "/a.webp", paper: 1 },
  b: { title: "Second", summary: "B", plate: "/b.webp", paper: 2 },
};

function receiver(t, fetchIndex = async () => Response.json(samples)) {
  const title = {}, text = {};
  const screen = { replaceChildren(image) { this.image = image; } };
  const link = { querySelector: selector => ({ h2: title, p: text, ".screen": screen })[selector] };
  const surface = { querySelector: () => link };
  const reader = { toggleAttribute() {}, querySelector: () => surface };
  const requests = [];
  t.mock.method(globalThis, "fetch", fetchIndex);
  t.mock.timers.enable({ apis: ["setTimeout"] });
  globalThis.window = globalThis;
  globalThis.Image = class {
    removeAttribute(name) { delete this[name]; }
    decode() {
      const task = Promise.withResolvers();
      requests.push({ image: this, ...task });
      return task.promise;
    }
  };
  t.after(() => { delete globalThis.window; delete globalThis.Image; });
  return { receive: createReceiver({ querySelector: () => reader }), title, text, link, screen, requests };
}

test("a failed dial index keeps the dated link and retries once for concurrent selections", async t => {
  let calls = 0;
  const { receive, title, text, link } = receiver(t, async () =>
    ++calls === 1 ? new Response(null, { status: 503 }) : Response.json(samples));
  await receive("a", "Fallback");
  assert.equal(link.href, "/papers/a/");
  assert.equal(title.textContent, "Fallback");
  await Promise.all([receive("a"), receive("b")]);
  assert.equal(title.textContent, "Second");
  assert.equal(text.textContent, "B");
  assert.equal(link.hash, "paper-2");
  await receive("a");
  assert.equal(calls, 2);
});

test("retuning drops the previous source and a late decode error cannot hide the new image", async t => {
  const { receive, screen, requests } = receiver(t);
  await receive("a");
  t.mock.timers.tick(140);
  const old = requests[0];
  assert.equal(old.image.src, "/a.webp");
  await receive("b");
  assert.equal(old.image.src, undefined);
  t.mock.timers.tick(140);
  requests[1].resolve();
  await Promise.resolve();
  old.reject(new Error("cancelled"));
  await Promise.resolve();
  assert.equal(screen.image.src, "/b.webp");
  assert.equal(screen.hidden, false);
});

test("returning to the reader cancels both scheduled and in-flight previews", async t => {
  const { receive, screen, requests } = receiver(t);
  await receive("a");
  await receive();
  t.mock.timers.tick(140);
  assert.equal(requests.length, 0);
  await receive("b");
  t.mock.timers.tick(140);
  await receive();
  assert.equal(requests[0].image.src, undefined);
  requests[0].resolve();
  await Promise.resolve();
  assert.equal(screen.image, undefined);
});
