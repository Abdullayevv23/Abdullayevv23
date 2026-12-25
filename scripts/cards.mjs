import { readFileSync, existsSync } from "node:fs";

const config = new URL("../config/projects.json", import.meta.url);
const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
function escape(value) {
  if (typeof value !== "string" || !value.trim() || /[\p{Cc}\p{Cf}]/u.test(value))
    throw Error("Invalid project text");
  return value.replace(/[&<>"']/g, char => entities[char]);
}

function link(url, label, publicRepos) {
  if (!url) return "";
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" || parsed.username || parsed.password ||
      parsed.port || parsed.search || parsed.hash ||
      !["github.com", "abdullayevv23.github.io"].includes(parsed.hostname))
    throw Error("Project URL is not approved");
  if (parsed.hostname === "github.com" &&
      !publicRepos.includes(parsed.pathname.slice(1)))
    throw Error("Repository is not in the public snapshot");
  return '<a href="' + escape(parsed.href) + '">' + label + '</a>';
}

import { writeFileSync } from "node:fs";
import opentype from "opentype.js";
import { createHash } from "node:crypto";

const fonts = new Map();
function label(value, x, y, size, limit, center=false, secondary=false) {
  const weight = secondary ? 500 : 700;
  if (!fonts.has(weight)) fonts.set(weight, opentype.loadSync("node_modules/@fontsource/inter/files/inter-latin-"+weight+"-normal.woff"));
  const font=fonts.get(weight);
  const opts={letterSpacing:secondary ? 0 : -0.025};
  const scale=Math.min(size,limit/font.getAdvanceWidth(value,1,opts));
  const left=center ? x-font.getAdvanceWidth(value,scale,opts)/2 : x;
  return `<path fill="${secondary?"#A8B9D2":"#F5F8FF"}" d="${font.getPath(value,left,y,scale,opts).toPathData(2)}"/>`;
}

export function scene(items,mobile) {
  const defs=new Map();
  items.forEach(p=>{
    if(!/^[a-z0-9-]+\.jpg$/.test(p.asset)||![null,undefined,0,1,2].includes(p.slot))throw Error("Invalid artwork or slot");
    if(!defs.has(p.asset)){
      const path=new URL("../assets/projects/"+p.asset,import.meta.url);
      const bytes=readFileSync(path);
      if(bytes.readUInt16BE()!==0xffd8)throw Error("Expected JPEG");
      defs.set(p.asset,{wide:p.slot!=null,id:"art"+defs.size,src:bytes.toString("base64")});
    }

  });
  const w=mobile?720:1440;
  const h=mobile?120+items.length*330:130+Math.ceil(items.length/3)*730;
  const full=!mobile && items.length>=3 && items.slice(0,3).every((p,i)=>p.slot===i && p.asset===items[0].asset);
  let content=label("Selected projects",mobile?32:55,78,mobile?43:48,450);
  content+=`<path d="M${mobile?430:500} 63H${w-48}" stroke="#253651" stroke-width="2"/>`;
  for(let i=0;i<items.length;i++){
    const p=items[i];
    const row=Math.floor(i/3);
    const count=Math.min(3,items.length-row*3);
    const x=(3-count)*240+(i%3)*480;
    const y=130+row*730;
    if(full && i===0){
      content+=`<g transform="translate(0 130)"><use xlink:href="#${defs.get(p.asset).id}" mask="url(#floor)"/>
      <g class="light"><path d="M32 425 Q-4 414 50 401 M443 390L575 360 M896 375L1058 406 M1306 388 Q1460 420 1303 440" fill="none" stroke="#83D5FF" stroke-width="3" stroke-dasharray="30 800"/>
      <ellipse cx="730" cy="455" rx="600" ry="60" fill="url(#glow)"/></g>
      ${[92,237,530,884,1028,1290].map((x,j)=>`<circle class="spark" style="animation-delay:-${j*1.6}s" cx="${x}" cy="${63+j*107%260}" r="2.5" fill="#83D5FF"/>`).join("")}</g>`;
    } else if(!full||i>=3){
      const left=mobile?0:x, top=mobile?112+i*330:y;
      const slot=p.slot??0;
      content+=`<svg x="${left}" y="${top}" width="${mobile?300:480}" height="${mobile?330:544}" viewBox="${slot*480} 0 480 544" overflow="hidden"><use xlink:href="#${defs.get(p.asset).id}"/><rect x="${slot*480}" width="480" height="544" fill="url(#fade)"/></svg>`;
      if(!mobile && i%3===count-1){
        const trail="M20 445 C330 560 475 403 720 458 S1090 515 1420 445";
        content+=`<g transform="translate(0 ${y})"><ellipse cx="720" cy="468" rx="705" ry="56" fill="url(#glow)" opacity=".48"/><path d="${trail}" stroke="#298BFF" stroke-width="8" opacity=".24" fill="none"/><path d="${trail}" stroke="#83D5FF" stroke-width="2" fill="none"/><path class="light" d="${trail}" stroke="white" stroke-width="4" stroke-dasharray="52 778" fill="none"/></g>`;
      }
    }
    content+=label(p.name,mobile?320:x+240,mobile?260+i*330:y+594,46,mobile?375:444,!mobile);
    content+=label(p.description,mobile?320:x+240,mobile?320+i*330:y+652,34,mobile?375:444,!mobile,true);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
  ${[...defs.values()].map(a=>'<image id="'+a.id+'" width="'+(a.wide?1440:480)+'" height="544" xlink:href="data:image/jpeg;base64,'+a.src+'"/>').join("")}
  <linearGradient id="shade" x2="0" y2="1"><stop stop-color="black"/><stop offset=".045" stop-color="white"/><stop offset=".84" stop-color="white"/><stop offset="1" stop-color="black"/></linearGradient>
  <mask id="floor"><rect width="1440" height="544" fill="url(#shade)"/></mask>
  <radialGradient id="glow"><stop stop-color="#298BFF" stop-opacity=".52"/><stop offset="1" stop-color="#0066FF" stop-opacity="0"/></radialGradient>
  <radialGradient id="fade" r=".66"><stop offset=".55" stop-color="#030A17" stop-opacity="0"/><stop offset="1" stop-color="#030A17"/></radialGradient>
  <clipPath id="frame"><rect width="${w}" height="${h}" rx="25"/></clipPath></defs>
  <style>@media(prefers-reduced-motion:no-preference){.light{animation:orbit 10s linear infinite}.spark{animation:pulse 10s ease-in-out infinite}}@keyframes orbit{0%,100%{opacity:.08}50%{opacity:.85}to{stroke-dashoffset:-830}}@keyframes pulse{0%,100%{opacity:.1}50%{opacity:1;transform:translateY(-15px)}}</style>
  <g clip-path="url(#frame)"><rect width="${w}" height="${h}" fill="#030A17"/>${content}</g></svg>`;
}

export function cards(entries, publicRepos = [], publish=entries===undefined) {
  const items=(entries??JSON.parse(readFileSync(config,"utf8"))).filter(p=>p.visible===true).sort((a,b)=>a.order-b.order);
  if(!items.length)return "";
  const links=items.map(p=>link(p.repository||p.demo,escape(p.name)+" ↗",publicRepos)).filter(Boolean);
  const alt=items.map(p=>escape(p.name)+" — "+escape(p.description)).join(". ");
  const hash=createHash("sha256").update(readFileSync(new URL(import.meta.url))).update(JSON.stringify(items));
  for(const asset of new Set(items.map(p=>p.asset))){
    if(!/^[a-z0-9-]+\.jpg$/.test(asset))throw Error("Invalid artwork");
    hash.update(readFileSync(new URL("../assets/projects/"+asset,import.meta.url)));
  }
  const signature="<!-- scene "+hash.digest("hex")+" -->";
  for(const mobile of [false,true]){
    const path="assets/projects/showcase"+(mobile?"-mobile":"")+".svg";
    if(publish && existsSync(path) && readFileSync(path,"utf8").trimEnd().endsWith(signature))continue;
    const svg=scene(items,mobile);
    if(publish)writeFileSync(path,svg+signature);
  }
  return `<picture>
  <source media="(max-width: 999px)" srcset="assets/projects/showcase-mobile.svg">
  <img width="100%" src="assets/projects/showcase.svg" alt="Selected projects. ${alt}">
</picture>`+(links.length?"\n\n"+links.join("　·　"):"");
}
