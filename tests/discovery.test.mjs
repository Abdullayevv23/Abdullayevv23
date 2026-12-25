import test from "node:test";
import assert from "node:assert/strict";
import { classify, projects } from "../scripts/discovery.mjs";
import { cards, scene } from "../scripts/cards.mjs";
import { artwork } from "../scripts/artwork.mjs";

test("manual adapter stays off and never orders an existing asset",async()=>{
  let calls=0;
  const send=()=>{calls++;throw Error("Unexpected request")};
  await assert.rejects(artwork("cube",{},send),/disabled/);
  await artwork("cube",{GLASS_APPROVED_ASSET:"cube",GLASS_IMAGE_KEY:"fixture",GLASS_IMAGE_ENDPOINT:"https://example.org/image",GLASS_APPROVED_ORIGIN:"https://example.org"},send);
  assert.equal(calls,0);
});

test("classification uses public signals without requiring README",()=>{
  assert.equal(classify({name:"online-store"}),"commerce");
  assert.equal(classify({topics:["telegram"]}),"bot");
  assert.equal(classify({description:"School dashboard"}),"education");
  assert.equal(classify({},"network security"),"security");
  assert.equal(classify({},"",{Dart:123}),"mobile");
  assert.equal(classify({name:"misc"}),"cube");
});
test("new public repository joins the next row once and disappears when private",()=>{
  const config=["EDU TECH","Fashion","Plant"].map((name,slot)=>({
    name,slot,order:slot+1,asset:"studio.jpg",visible:true,description:"Fixture"
  }));
  const repos=[{name:"edu-tech",category:"education"},{name:"sample-kit",category:"cube"}];
  const snapshot={username:"example",repos,analytics:{repositories:[...repos,...repos,{name:"unlisted"}]}};
  const resolved=projects(config,snapshot);
  const visible=resolved.filter(p=>p.visible);
  assert.equal(visible.length,4);
  assert.equal(visible.at(-1).asset,"cube.jpg");
  assert.match(scene(visible,false),/x="480" y="860"/);
  const allowed=repos.map(p=>"example/"+p.name);
  const result=cards(resolved,allowed);
  assert.equal(result.match(/href="https:\/\/github.com\/example\/sample-kit"/g).length,1);
  assert.doesNotMatch(result,/unlisted/);
  assert.deepEqual(projects(config,snapshot),resolved);
  const override={source:"sample-kit",name:"Renamed",asset:"bot.jpg",order:0};
  assert.match(cards(projects([...config,override],snapshot),allowed),/Renamed.*EDU TECH/s);
  assert.doesNotMatch(cards(projects([...config,{...override,visible:false}],snapshot),allowed),/Renamed|sample-kit/);
  assert.doesNotMatch(cards(projects([...config,override],{...snapshot,repos:[]})),/Renamed|sample-kit/);
});
