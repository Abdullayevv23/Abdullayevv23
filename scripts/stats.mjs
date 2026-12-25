import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { activity, distribution, groups, settings } from "./stats-data.mjs";

const white = "#F5F8FF", ice = "#89D4FF", mute = "#B7C8E4", blue = "#398BFF", violet = "#9675FF";
const fmt = n => n == null ? "—" : n.toLocaleString("en-US");
const escape = s => String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const text = (x,y,s,size = 18,color = white,weight = 500,align = "start") =>
  `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="${weight}" text-anchor="${align}">${escape(s)}</text>`;
const rect = (x,y,w,h,fill,r = 0,more = "") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
const path = (d,stroke = blue,width = 2) =>
  `<path d="${d}" stroke="${stroke}" stroke-width="${width}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const outline = 'stroke="#2A4164" stroke-width="1.5"';
const surface = (w,h) => rect(1,1,w-2,h-2,"url(#panel)",19,outline);
const color = { JavaScript:"#f1e05a", TypeScript:"#3178c6", CSS:"#663399", HTML:"#e34c26", Dart:"#00B4AB", PHP:"#4F5D95", Python:"#3572A5", Shell:"#89e051", Java:"#b07219", Go:"#00ADD8", Rust:"#dea584", Kotlin:"#A97BFF", "C++":"#f34b7d", "C#":"#178600", Vue:"#41b883", Swift:"#F05138" };
const icons = [
  "M5 4h14v16H5q-3 0-3-3V7q0-3 3-3M2 17q0-3 3-3h14M7 8h6",
  "M2 12h5m10 0h5M17 12a5 5 0 1 1-10 0a5 5 0 1 1 10 0",
  "M2 13h5l3-9 5 16 3-7h4",
  "M2 5h7l3 3h10v11H2z",
  "M2 12h20M12 2a10 10 0 1 0 .01 0M12 2q-9 10 0 20q9-10 0-20",
  "M7 6l-5 6 5 6m10-12 5 6-5 6M14 3l-4 18",
  "M3 5h18v16H3zM3 10h18M8 3v4m8-4v4M8 15l3 3 5-5",
  "M14 2L4 14h7l-1 8 10-13h-7z"
];

function asset(name, w, h, body, alt) {
  const file = "assets/generated/stats-" + name + ".svg";
  writeFileSync(file, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="Inter,Segoe UI,Arial,sans-serif" role="img">
<title>${escape(alt)}</title>
<defs>
<linearGradient id="panel" x2="100%" y2="90%"><stop stop-color="#172A49"/><stop offset=".55" stop-color="#0D192E"/><stop offset="1" stop-color="#14182F"/></linearGradient>
<linearGradient id="bar" x2="20%" y2="100%"><stop stop-color="${ice}"/><stop offset=".38" stop-color="${blue}"/><stop offset="1" stop-color="${violet}"/></linearGradient>
<linearGradient id="track"><stop stop-color="${blue}"/><stop offset="1" stop-color="${violet}"/></linearGradient>
</defs>${body}</svg>\n`);
  return file;
}

function picture(name, alt, render) {
  const desktop = render(name, 960);
  const mobile = render(name + "-compact", 480);
  return `<picture>\n  <source media="(max-width: 999px)" srcset="${mobile}">\n  <img width="100%" src="${desktop}" alt="${escape(alt)}">\n</picture>`;
}

function metrics(cards) {
  const alt = cards.map(([label,value,note]) => label + " " + value + " (" + note + ")").join(", ");
  return picture("overview", alt, (name,w) => {
    const cols = w / 240;
    const body = cards.map(([label,value,note],i) => {
      const c = i % 2 ? "#B6A8FF" : ice;
      return `<g transform="translate(${i % cols * 240 + 4} ${Math.floor(i / cols) * 144 + 4})">` +
        surface(232,136) + `<g transform="translate(16 17)">${path(icons[i], c)}</g>` +
        text(49,35,label,15,c,700) +
        text(17,86,value,Math.min(44, 330/String(value).length),white,700) +
        text(18,116,note,Math.min(17, 365/note.length),mute) + "</g>";
    }).join("");
    return asset(name,w,144*8/cols,body,alt);
  });
}

function breakdown(languages, focus, hasData) {
  const panels = [];
  if (settings.showLanguageChart) panels.push({
    title:"Languages", subtitle:"Share of public code bytes", rows:languages.map(({name,percent}) =>
      [name, percent/100, percent.toFixed(1)+"%", color[name] ?? "#9AADC9"])
  });
  if (settings.showFocusAreas) panels.push({
    title:"Focus areas", subtitle:"Project counts · overlap allowed", rows:focus.rows.map(([label,n]) =>
      [label,n/focus.size,fmt(n),"url(#track)"])
  });
  if (!panels.length) return "";
  const alt = panels.map(p => p.title + " — " + (p.rows.map(r => r[0]+" "+r[2]).join(", ") || "No selected data")).join(". ");
  return picture("breakdown",alt,(name,w) => {
    const cols = Math.min(w/480,panels.length);
    const width = w/cols, inner = width - 60;
    let y = 0;
    const heights = panels.map(p => 124 + Math.max(3,p.rows.length)*42);
    const body = panels.map(({title,subtitle,rows},i) => {
      const h = cols===2 ? Math.max(...heights) : heights[i];
      let result = `<g transform="translate(${i%cols*width+4} ${y+4})">` + surface(width-8,h-8) +
        text(24,39,title,25,white,650) + text(24,67,subtitle,18,mute);
      if (!rows.length) result += text(24,136,hasData ? "No eligible public code yet" : "Data unavailable",21,ice,600) +
        text(24,169,"The profile repository is excluded.",18,mute);
      let x = 24;
      rows.forEach(([label,share,value,fill],j) => {
        if (title === "Languages") {
          result += rect(x,84,share*inner,8,fill);
          x += share*inner;
        }
        const row = 123 + j*42;
        result += text(24,row,label,Math.min(19,550/label.length),white,550) + text(width-36,row,value,19,ice,650,"end") +
          rect(24,row+9,inner,6,"#293954",3) + rect(24,row+9,share*inner,6,fill,3);
      });
      if (cols===1) y += h;
      return result + "</g>";
    }).join("");
    return asset(name,w,y || Math.max(...heights),body,alt);
  });
}

function bars(days,summary) {
  const period = days.length;
  const buckets = [];
  days.forEach((day,i) => {
    if (!settings.weeklyTotals || i%7===0) buckets.push({...day});
    else buckets.at(-1).count += day.count;
  });
  const max = Math.max(1, ...buckets.map(b=>b.count));
  const peak = summary.peak ? "Peak " + summary.peak.date + " · " + fmt(summary.peak.count) : "No active days";
  const alt = `${summary.total} contributions over ${period} days. ${peak}.`;
  return picture("activity",alt,(name,w) => {
    const compact = w===480;
    const base = compact?208:188;
    const step = (w-64)/buckets.length;
    const h = base+50;
    let body = surface(w,h) + text(24,39,fmt(summary.total)+" contributions",25,white,650) +
      text(compact?24:w-24,compact?68:39,peak,19,ice,600,compact?"start":"end");
    for(let i=0;i<4;i++) body += path("M29 "+(base-i*36)+"H"+(w-29),"#273955",1);
    buckets.forEach(({date,count},i)=>{
      const height = count ? Math.max(3,108*count/max) : 2;
      const x = 32+i*step;
      body += `<g><title>${date} · ${count}</title>` + rect(+x.toFixed(2),+(base-height).toFixed(2),+(step*.77).toFixed(2),+height.toFixed(2),count?"url(#bar)":"#3B5175",2) + "</g>";
      if (count && count===max) body += rect(+x.toFixed(2),base-111,Math.max(3,step*.77),3,ice,1);
    });
    body += text(24,base+31,days[0].date,18,mute) +
      text(w/2,base+31,period+" days · "+(settings.weeklyTotals?"Weekly":"Daily"),18,ice,550,"middle") +
      text(w-24,base+31,days.at(-1).date,18,mute,500,"end");
    return asset(name,w,h,body,alt);
  });
}

function calendar(days, three=false) {
  const alt = "Public contribution calendar · " + days[0].date + " to " + days.at(-1).date;
  const peak = Math.max(1,...days.map(d=>d.count));
  const offset = new Date(days[0].date+"T00:00:00Z").getUTCDay();
  const origin = Math.round((960 - Math.ceil((days.length+offset)/7)*17)/2);
  let body = surface(960,206) + text(28,37,three?"Contribution terrain":"Contribution calendar",23,white,650) +
    text(930,37,"Last 365 days",19,ice,550,"end");
  const points = [];
  for (const [i,day] of days.entries()) {
    const col = Math.floor((i+offset)/7), row = (i+offset)%7;
    const x = origin + 17*col + (three?(3-row)*4:0), y = 59+row*18;
    const depth = three && day.count ? Math.ceil(25*day.count/peak) : 0;
    if (depth) body += rect(x,y-depth+4,14,depth+10,"#3856B0",3);
    body += rect(x,y-depth,14,14,day.count?[blue,"#6287FF",violet,ice][Math.ceil(day.count/peak*4)-1]:"#213454",3);
    points.push({x:x+7,y:y+7,order:col*7+(col%2 ? 6-row:row)});
  }
  if (!three) {
    const route = points.sort((a,b)=>a.order-b.order).map(p=>p.x+" "+p.y).join(" ");
    body += `<style>@media(prefers-reduced-motion:no-preference){.snake{animation:travel 36s linear infinite}}@keyframes travel{to{stroke-dashoffset:-110}}</style>
<polyline class="snake" points="${route}" fill="none" pathLength="110" stroke="#68BBFF" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="2 108" stroke-dashoffset="0"/>`;
  }
  const file = asset(three?"terrain":"calendar",960,206,body,alt);
  return `<img width="100%" src="${file}" alt="${alt}">`;
}

export function stats(snapshot) {
  mkdirSync("assets/generated", { recursive:true });
  const data = snapshot.analytics;
  const selected = data?.repositories ?? [];
  const projects = JSON.parse(readFileSync("config/projects.json","utf8"));
  const focus = groups(projects,selected);
  const languages = distribution(selected,0);
  const year = snapshot.contributions.slice(-365);
  const days = year.slice(-settings.activityDays);
  const summary = days.length === settings.activityDays ? activity(days) : null;
  const owned = settings.includePrivate && settings.publishPrivateAggregates ? data?.privateOwned : null;
  const total = snapshot.repos.length + (owned ?? 0);
  const forks = snapshot.repos.filter(repo => repo.isFork).length;
  const latest = snapshot.repos.filter(repo => repo.name !== snapshot.username)
    .map(repo => repo.updatedAt).sort().at(-1);
  const stamp = data?.refreshedAt?.slice(0,16).replace("T"," ");
  return [
    "### GitHub at a glance",
    metrics([
      [owned == null ? "PUBLIC REPOS" : "OWNED REPOS",fmt(total),owned == null ? "Private excluded" : snapshot.repos.length+" public · "+owned+" private"],
      ["REPO COMMITS",fmt(data && selected.reduce((n,r)=>n+(r.commits??0),0)),"Default · all authors"],
      ["CONTRIBUTIONS",fmt(year.length===365 ? activity(year).total : null),"Last 365 days"],
      ["PROJECT GROUPS",fmt(focus.size),"Distinct projects"],
      ["SITES RESPONDING",data ? data.sites.up+" / "+data.sites.checked : "—","HTTP 2xx"],
      ["LANGUAGES",fmt(data && languages.length),languages[0]?.name ?? "No selected code"],
      ["ACTIVE DAYS",fmt(summary?.active),"Last "+settings.activityDays+" days"],
      ["LONGEST STREAK",fmt(summary?.longest),"Current · "+fmt(summary?.current)+" days"]
    ]),
    "**Public repositories** · Originals "+fmt(snapshot.repos.length-forks)+" · Forks "+fmt(forks)+" · Stars "+fmt(snapshot.stars)+
      (latest ? " · Last project update "+latest.slice(0,10) : " · No public projects outside this profile"),
    breakdown(distribution(selected,settings.languageMinimumPercent),focus,Boolean(data)),
    summary && bars(days,summary),
    year.length===365 && settings.showContributionSnake && calendar(year),
    year.length===365 && settings.show3DCalendar && calendar(year,true),
    (owned == null ? "Public data" : "Public data + private repository count") +
      " · Profile excluded from code metrics" + (stamp ? " · Snapshot " + stamp + " UTC" : "")
  ].filter(Boolean).join("\n\n");
}
