import {readFileSync,writeFileSync} from 'node:fs'
import Ajv from 'ajv'
import opentype from 'opentype.js'

const line={type:'string',maxLength:400,pattern:'^[^<>\\r\\n]*$'}
const list={type:'array',items:line}
const fields={
  position:'Position',company:'Company',founder:'Founder',workplace:'Workplace',
  currentProjects:'Currently building',currentlyLearning:'Learning',specializations:'Focus',
  interests:'Interests',goals:'Goals',availability:'Availability'
}
const ajv=new Ajv()
const schema=ajv.compile({
  type:'object',required:['username','name','professionalTitle','subtitle','label','bio'],
  properties:{
    username:{const:'Abdullayevv23'},
    ...Object.fromEntries(['professionalTitle','subtitle','label','name'].map(k=>[k,{...line,minLength:1,maxLength:55}])),
    bio:line,location:line,email:{type:'string',pattern:'^$|^[A-Za-z0-9._+-]+@[A-Za-z0-9.-]+[.][A-Za-z]+$'},
    ...Object.fromEntries(Object.keys(fields).map(k=>[k,{anyOf:[line,list]}]))
  }
})
const clean=s=>s.replace(/[&]/g,'&amp;').replace(/[\\*_\x60~!\[\]|]/g,'\\$&')
export function intro(p,social){
  if(!schema(p)) throw Error(ajv.errorsText(schema.errors))
  const links=[]
  for(const {label,url} of [...['website','linkedin','telegram','resumeUrl'].map(k=>({label:k==='resumeUrl'?'Résumé':k,url:p[k]})),...social.links]){
    if(!url)continue
    if(!/^[\p{L} .-]{1,36}$/u.test(label)||!/^https:\/\/[^\s<>()[\]\\]+$/.test(url)||new URL(url).username||new URL(url).password)throw Error('Invalid public link')
    links.push('['+label+']('+url+')')
  }
  if(p.email)links.push('['+p.email+'](mailto:'+p.email+')')
  const lines=[]
  for(const [key,label] of Object.entries(fields)){
    const value=Array.isArray(p[key])?p[key].filter(Boolean).join(' · '):p[key]
    if(value)lines.push('**'+label+'** | '+clean(value))
  }
  return ['**'+clean(p.professionalTitle)+'**'+(p.location?'　·　'+clean(p.location):''),clean(p.bio),
    lines.length?['Area | Details', '--- | ---',...lines].join('\n'):'',links.join(' · ')].filter(Boolean).join('\n\n')
}
export function hero(p,c){
  for(const value of Object.values(c))if(!/^#[0-9a-f]{6}$/i.test(value))throw Error('Invalid color')
  const art=readFileSync('assets/hero/crystal.jpg').toString('base64')
  const fonts=new Map()
  function type(text,weight,size,x,y,w,color,spacing=0){
    if(!fonts.has(weight))fonts.set(weight,opentype.loadSync('node_modules/@fontsource/inter/files/inter-latin-'+weight+'-normal.woff'))
    const font=fonts.get(weight)
    const options={letterSpacing:spacing}
    const scale=Math.min(size,w/font.getAdvanceWidth(text,1,options))
    return '<path fill="'+color+'" d="'+font.getPath(text,x,y,scale,options).toPathData(2)+'"/>'
  }
  const [first,...rest]=p.name.trim().split(/\s+/)
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="2400" height="800" viewBox="0 0 1200 400">
<defs><clipPath id="round"><rect width="1200" height="400" rx="24"/></clipPath></defs>
<g clip-path="url(#round)"><rect width="1200" height="400" fill="${c.background}"/>
<image width="1200" height="400" xlink:href="data:image/jpeg;base64,${art}"/>
<path d="M64 69h38" stroke="${c.accent}" stroke-width="3"/>
${type(p.label.toUpperCase(),600,17,118,75,490,c.accent,.18)}
${type(first,700,100,58,178,610,c.primary,-.05)}
${type(rest.join(' '),700,100,58,275,620,c.primary,-.05)}
${type(p.subtitle,500,29,64,343,630,'#c9dfff')}
<g fill="${c.accent}">${Array.from({length:14},(_,i)=>`<circle cx="${705+i*79%473}" cy="${36+i*47%310}" opacity=".5" r="${1+i%3*.35}"><animate attributeName="opacity" values=".25;.85;.25" dur="${4+i%4}s" begin="-${i}s" repeatCount="indefinite"/></circle>`).join('')}</g>
<path d="M800 319L919 30H1007L1124 316" fill="none" stroke="white" stroke-width="2" opacity=".5" stroke-dasharray="18 790"><animate attributeName="stroke-dashoffset" from="0" to="-808" dur="9s" repeatCount="indefinite"/></path>
</g></svg>`
  writeFileSync('assets/generated/glass.svg',svg)
  const compact=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1440" height="890" viewBox="0 0 720 445">
  <defs><clipPath id="panel"><rect width="720" height="445" rx="20"/></clipPath></defs>
  <g clip-path="url(#panel)"><rect width="720" height="445" fill="#010312"/>
  <image x="-270" y="18" width="1020" height="340" xlink:href="data:image/jpeg;base64,${art}"/>
  ${type(p.label.toUpperCase(),600,24,32,65,360,c.accent,.08)}
  ${type(first,700,77,28,175,356,c.primary,-.05)}
  ${type(rest.join(' '),700,77,28,251,356,c.primary,-.05)}
  ${type(p.subtitle,500,35,32,399,655,'#c9dfff')}
  </g></svg>`
  writeFileSync('assets/generated/glass-mobile.svg',compact)
  writeFileSync('assets/generated/glass-static.svg',svg.replace(/<animate [^>]*\/>/g,''))
  const alt=(p.name+' — '+p.subtitle).replaceAll('&','&amp;').replaceAll('"','&quot;')
  return `<picture>
  <source media="(max-width: 999px)" srcset="assets/generated/glass-mobile.svg">
  <source media="(prefers-reduced-motion: reduce)" srcset="assets/generated/glass-static.svg">
  <img width="100%" src="assets/generated/glass.svg" alt="${alt}">
</picture>`
}
