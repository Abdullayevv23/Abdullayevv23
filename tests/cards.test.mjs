import test from "node:test";
import assert from "node:assert/strict";
import { cards } from "../scripts/cards.mjs";

test("showcases use local artwork and preserve order without private links", () => {
  const entries = ["First", "Second", "Third"].map(name => ({
    name, category: "Sample", visible: true, artwork: "edu-tech.jpg", alt: "Illustration"
  }));
  const html = cards(entries);
  assert.match(html, /First.*Second.*Third/s);
  assert.equal(html.match(/<img /g).length, 3);
  assert.doesNotMatch(html, /https?:/);
  assert.equal(cards(entries), html);
  const example = { ...entries[0], repository: "https://github.com/example/public" };
  assert.match(cards([example], ["example/public"]), /href="https:\/\/github.com\/example\/public"/);
});

test("cards reject unsafe files and links and hide inactive entries", () => {
  const entry = { name: "<b>", category: "Test", visible: true };
  assert.match(cards([entry]), /&lt;b&gt;/);
  assert.equal(cards([{ ...entry, visible: false }]), "");
  for (const data of [
    { artwork: "../hidden.jpg" }, { artwork: "does-not-exist.jpg" },
    { demo: "javascript:alert(1)" }, { demo: "https://127.0.0.1" },
    { repository: "https://github.com/example/hidden" },
  ]) assert.throws(() => cards([{ ...entry, ...data }]));
});
