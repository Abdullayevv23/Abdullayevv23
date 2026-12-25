// Only category identifiers and public repository metadata enter the snapshot.
const library = [
  ["education","Education platform",/\b(edu|education|edtech|school|university|learning platform|lms|academy|student|classroom|maktab)\b/,0],
  ["fashion","Fashion commerce",/\b(fashion|clothing|apparel|garment|boutique)\b/,1],
  ["plants","Plant nursery",/\b(nursery|plants?|botanical|horticulture|gardening)\b/,2],
  ["commerce","E-commerce",/\b(shop|storefront|store|ecommerce|e commerce|marketplace|cart|savdo)\b/],
  ["mobile","Mobile application",/\b(mobile|android|ios|flutter|expo|react native|swift|kotlin|dart)\b/],
  ["database","Data platform",/\b(database|postgresql|sqlite|mysql|sql|warehouse|backend|rest api)\b/],
  ["ai","AI & automation",/\b(ai|llm|gpt|machine learning|neural|inference|robotics)\b/],
  ["business","Business systems",/\b(analytics|crm|erp|dashboard|finance|reporting|accounting)\b/],
  ["bot","Messaging & bots",/\b(telegram|chatbot|bot|messaging|mini app)\b/],
  ["web","Web development",/\b(website|portfolio|web|frontend|react|vue|nextjs|html|css|svelte)\b/],
  ["security","Security",/\b(security|privacy|authentication|cybersecurity|firewall)\b/],
  ["cube","Software project",null]
];
export function classify(item, readme="", languages={}) {
  const fields=[item.name,(item.topics??[]).join(" "),item.description,readme.slice(0,8000),Object.keys(languages).slice(0,3).join(" ")+" "+(item.language??"")]
    .map(s=>String(s??"").toLowerCase().replace(/[-_.]+/g," "));
  let best="cube",max=0;
  for(const [id,,rule] of library){
    if(!rule)continue;
    const score=fields.reduce((n,s,i)=>n+(rule.test(s)?[8,7,5,3,1][i]:0),0);
    if(score>max){max=score;best=id}
  }
  return best;
}

const key=s=>s.toLowerCase().replace(/[^a-z0-9]/g,"");
export function projects(config,snapshot){
  const repos=snapshot.analytics?.repositories??[];
  const publicNames=new Set(snapshot.repos.map(r=>r.name));
  const selected=repos.filter(r=>publicNames.has(r.name)&&r.name!==snapshot.username);
  const matched=new Set(), result=[];
  for(const p of config){
    const repo=selected.find(r=>p.source ? r.name===p.source :
      p.repository ? p.repository===`https://github.com/${snapshot.username}/${r.name}` :
      key(r.name)&&key(r.name)===key(p.name));
    if(repo){
      if(matched.has(repo.name))continue;
      matched.add(repo.name);
      result.push(merge(repo,p));
    }else if(!p.source && !p.repository)result.push(p);
  }
  for(const r of selected){
    if(!matched.has(r.name)){result.push(merge(r,{}));matched.add(r.name)}
  }
  return result;
  function merge(repo,p){
    const [id,description,,slot]=library.find(a=>a[0]===repo.category)??library.at(-1);
    return {visible:true,order:1000,...p,name:p.name||repo.name,description:p.description||description,
      asset:p.asset||(slot==null?id+".jpg":"studio.jpg"),slot:p.asset?p.slot:slot,
      repository:`https://github.com/${snapshot.username}/${repo.name}`};
  }
}
