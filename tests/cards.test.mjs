import test from "node:test";
import assert from "node:assert/strict";
import { cards, scene } from "../scripts/cards.mjs";

test("showcases use local artwork and preserve order without private links", () => {
  const entries = ["First", "Second", "Third"].map(name => ({
    name, description: "Sample", visible: true, asset: "edu-tech.jpg", alt: "Illustration"
  }));
  const html = cards(entries);
  assert.match(html, /First.*Second.*Third/s);
  assert.equal(html.match(/<img /g).length, 1);
  assert.doesNotMatch(html, /https?:/);
  assert.equal(cards(entries), html);
  const example = { ...entries[0], repository: "https://github.com/example/public" };
  assert.match(cards([example], ["example/public"]), /href="https:\/\/github.com\/example\/public"/);
});

test("cards reject unsafe files and links and hide inactive entries", () => {
  const entry = { name: "<b>", asset: 'studio.jpg', description: "Test", visible: true };
  assert.match(cards([entry]), /&lt;b&gt;/);
  assert.equal(cards([{ ...entry, visible: false }]), "");
  for (const data of [
    { asset: "../hidden.jpg" }, { asset: "does-not-exist.jpg" },
    { demo: "javascript:alert(1)" }, { demo: "https://127.0.0.1" },
    { repository: "https://github.com/example/hidden" },
  ]) assert.throws(() => cards([{ ...entry, ...data }]));
});

test("order, visibility and centered final rows", () => {
  const entries=Array.from({length:7},(_,i)=>({name:"Item"+i,description:"Test",visible:true,order:7-i,asset:"studio.jpg",slot:i%3}));
  assert.match(cards(entries),/Item6.*Item5.*Item4.*Item3.*Item2.*Item1.*Item0/);
  assert.match(scene(entries,false),/x="480" y="1590"/);
  assert.match(scene(entries.slice(0,5),false),/x="240" y="860"/);
  assert.doesNotMatch(cards(entries),/<table|href=|↗/);
});
