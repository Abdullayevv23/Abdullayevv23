import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { activity, distribution, groups, eligible, siteCount } from "../scripts/stats-data.mjs";
import { sync } from "../scripts/sync.mjs";

test("language breakdown weights bytes across repositories, grouping only the tail", () => {
  assert.deepEqual(distribution([{ languages: { TypeScript:80, CSS:19 } },{ languages:{ CSS:1, SQL:1 }}], 2),
    [{ name:"TypeScript", percent:80/101*100 }, {name:"CSS",percent:20/101*100},{name:"Other",percent:1/101*100}]);
  assert.deepEqual(distribution([]), []);
  assert.throws(() => distribution([{ languages: { CSS:-1 } }]));
});

test("project aliases deduplicate repositories and categories can overlap", () => {
  const result = groups([{name:"Project"},{name:"Hidden",visible:false}], [{name:"Web"}, {name:"API"}, {name:"New"}],
    {aliases:{ Web:"Project", API:"Project" },focus:{ Project:["Commerce","Web"] }});
  assert.deepEqual(result, { size:2,rows:[["Commerce",1],["Unclassified",1],["Web",1]] });
  assert.equal(eligible({ name:"Abdullayevv23" }),false);
  assert.equal(eligible({ name:"public",fork:true }),false);
  assert.equal(eligible({ name:"public",archived:true }),false);
});

test("calendar intervals use UTC calendar days, including leap days and DST", () => {
  const series = [1,2,0,5,2,2,0,0,0,0,0,0,1,1].map((count,i) => ({
    date:new Date(Date.UTC(2024,1,27+i)).toISOString().slice(0,10), count
  }));
  assert.deepEqual(activity(series), { total:14,active:7,current:2,longest:3,peak:{date:"2024-03-01",count:5} });
  assert.throws(() => activity([...series,series.at(-1)]));
  assert.throws(() => activity([{date:"2023-02-29",count:1}]));
  assert.throws(() => activity([series[1], series[3]]));
  assert.deepEqual(activity([]),{total:0,current:0,active:0,longest:0,peak:null});
});

test("public site availability counts only direct successful responses", async () => {
  const result = await siteCount([200, 404, 301, 500, null], async (status, init) => {
    assert.equal(init.redirect,"error");
    assert.equal(init.headers,undefined);
    if (!status) throw new Error();
    return new Response(null,{status});
  });
  assert.deepEqual(result,{up:1,checked:5});
});

test("sync counts public branch history, reuses conditional results and avoids bot update loops",async t=>{
  const dir = await mkdtemp(join(tmpdir(),"statistics-"));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const username="Abdullayevv23";
  const output=join(dir,"data.json");
  const contributionDays=Array.from({length:365},(_,i)=>({
    date:new Date(Date.UTC(2025,0,1+i)).toISOString().slice(0,10), contributionCount:Number(i===20)
  }));
  let checks=0, generation=0, readmes=0;
  const options={ output, token:"fixture", privateToken:"unused-private", analytics:true,
    wait:async()=>{}, warn:()=>{},
    fetcher:async(url,init)=>{
      assert.notEqual(init.headers?.Authorization,"Bearer unused-private");
      if (url.endsWith("/users/"+username)) return Response.json({login:username,public_repos:3,followers:0,following:0});
      if (url.includes("/repos?")) return Response.json([username,"project","fork"].map(name=>({
        fork:name==="fork",
        owner:{login:username},private:false,visibility:"public",name,stargazers_count:1,forks_count:0,
        updated_at:name===username ? "2025-05-0"+generation+"T00:00:00Z":"2025-05-01T00:00:00Z"
      })));
      if(url.endsWith("/graphql")) return Response.json({data:{ user:{ contributionsCollection:{
        contributionCalendar:{totalContributions:1,weeks:[{contributionDays}]}
      }}}});
      if(init.method==="HEAD") return new Response(null,{status:200});
      if(url.endsWith("/readme")){
        readmes++;
        return Response.json({encoding:"base64",content:Buffer.from("Online marketplace never-publish").toString("base64")});
      }
      if(generation===3) throw new Error("network unavailable");
      if(init.headers["If-None-Match"]==="version") { checks++; return new Response(null,{status:304}); }
      const headers={ETag:"version"};
      if(url.endsWith("/languages")) return Response.json({PHP:40, HTML:20},{headers});
      if(url.endsWith("/commits?per_page=1")) return Response.json([{message:"never-publish"}],{
        headers:{...headers,Link:'<https://api.github.com/repos/example/project/commits?per_page=1&page=70>; rel="last"'}
      });
      throw new Error();
    }
  };
  generation++;
  const result=await sync(username,options);
  assert.equal(result.repos.length,3);
  assert.equal(result.repos.filter(repo=>repo.isFork).length,1);
  assert.equal(result.stars,3);
  assert.equal(result.analytics.privateOwned,undefined);
  assert.equal(result.analytics.repositories.length,1);
  assert.equal(result.analytics.repositories[0].category,"commerce");
  assert.equal(result.analytics.repositories[0].commits,70);
  assert.deepEqual(result.analytics.repositories[0].languages,{HTML:20,PHP:40});
  const original=await readFile(output,"utf8");
  assert.doesNotMatch(original,/never-publish|unused-private|fixture/);
  generation++;
  assert.deepEqual(await sync(username,options),result);
  assert.equal(checks,2);
  assert.equal(readmes,1);
  generation++;
  assert.deepEqual(await sync(username,options),result);
  assert.equal(await readFile(output,"utf8"),original);
});
