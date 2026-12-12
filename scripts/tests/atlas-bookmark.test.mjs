import assert from "node:assert/strict";
import test from "node:test";
import { markNote, readNote } from "../../src/lib/atlas-bookmark.ts";

function storage(t) {
  const map = new Map();
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    setItem: (key, value) => map.set(key, value),
    getItem: key => map.get(key) ?? null,
    removeItem: key => map.delete(key),
  } });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else delete globalThis.localStorage;
  });
  return map;
}

test("a note keeps its relative position on a different screen and its relation list state", t => {
  storage(t);
  assert.equal(readNote(), null);
  markNote("paper-cafe", { scrollTop: 300, scrollHeight: 1200, clientHeight: 400 }, true);
  const note = readNote(id => id === "paper-cafe");
  assert.equal(note.paper, "paper-cafe");
  assert.equal(note.progress * (2400 - 800), 600);
  assert.equal(note.relations, true);
});

test("short notes and elastic overscroll produce a valid bookmark", t => {
  storage(t);
  for (const [top, height, expected] of [[0, 400, 0], [-12, 600, 0], [245, 600, 1]]) {
    markNote("paper-1", { scrollTop: top, scrollHeight: height, clientHeight: 400 }, false);
    assert.equal(readNote().progress, expected);
  }
});

test("invalid data and removed notes cannot leave a broken link on the shelf", t => {
  const map = storage(t);
  map.set("txtxx-chapter:atlas", "invalid");
  assert.equal(readNote(), null);
  markNote("paper-deleted", { scrollTop: 0, scrollHeight: 0, clientHeight: 0 }, false);
  assert.equal(readNote(() => false), null);
  assert.equal(readNote(), null);
});
