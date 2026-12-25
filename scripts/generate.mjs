import {readFileSync,writeFileSync} from 'node:fs'
import {intro,hero} from './identity.mjs'
import {stack} from './stack.mjs'
import {cards} from './cards.mjs'
import {stats} from './stats.mjs'
import {projects} from './discovery.mjs'

const read=file=>JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,''))
const profile=read('config/profile.json')
const snapshot=read('assets/generated/data.json')
if(snapshot.username!==profile.username)throw Error('Snapshot owner mismatch')
const about=intro(profile,read('config/social.json'))
const tech=stack()
const blocks=[
  hero(profile,read('config/theme.json').glass),about,
  tech && '## Technology stack\n\n'+tech,
  cards(projects(read('config/projects.json'),snapshot),snapshot.repos.map(repo=>profile.username+'/'+repo.name),true),stats(snapshot)
]
writeFileSync('README.md',blocks.filter(Boolean).join('\n\n').trim()+'\n')
