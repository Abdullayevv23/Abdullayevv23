// Optional manual adapter for a user-approved HTTPS image service.
// Never invoked by sync, generate or Actions. No repository content is transmitted.
import {writeFileSync,existsSync} from "node:fs";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";

export async function artwork(id,env,send=fetch){
  if(env.GLASS_APPROVED_ASSET!==id || !env.GLASS_IMAGE_KEY || !/^[a-z][a-z-]{1,32}$/.test(id))
    throw Error("Artwork generation disabled");
  const url=new URL(env.GLASS_IMAGE_ENDPOINT);
  if(url.protocol!=="https:"||url.username||url.password||url.search||url.hash||url.origin!==env.GLASS_APPROVED_ORIGIN)
    throw Error("Unapproved endpoint");
  const file=resolve("assets/projects",id+".jpg");
  if(existsSync(file))return;
  const response=await send(url,{method:"POST",redirect:"error",signal:AbortSignal.timeout(120000),
    headers:{"Content-Type":"application/json",Authorization:"Bearer "+env.GLASS_IMAGE_KEY},
    body:JSON.stringify({prompt:"Single centered "+id+" sculpture in transparent sapphire glass, ice blue bevels, subtle floor reflection, isolated on #030A17 navy, margins, no text",format:"jpeg",width:960,height:1088})});
  if(!response.ok||!response.headers.get("content-type")?.startsWith("image/jpeg"))throw Error("Expected JPEG");
  const parts=[];
  let length=0;
  for await(const part of response.body){
    length+=part.length;
    if(length>2000000)throw Error("Image too large");
    parts.push(part);
  }
  const bytes=Buffer.concat(parts);
  if(bytes.length<4||bytes.readUInt16BE(0)!==0xffd8||bytes.readUInt16BE(length-2)!==0xffd9)throw Error("Invalid JPEG");
  writeFileSync(file,bytes,{flag:"wx"});
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  await artwork(process.argv[2],process.env);