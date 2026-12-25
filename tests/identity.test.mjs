import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {intro} from '../scripts/identity.mjs'
import profile from '../config/profile.json' with {type:'json'}

test('Empty entries disappear and unsafe contacts fail closed',()=>{
  assert.doesNotMatch(intro({...profile,company:''},{links:[]}),/Company/)
  for(const patch of [{name:undefined},{bio:'<script>'},{email:'x\n'},{username:'other'},{website:'javascript:alert(1)'}]){
    assert.throws(()=>intro({...profile,...patch},{links:[]}))
  }
})
test('README is reproducible with local graphics and no credential or legacy links',()=>{
  const before=readFileSync('README.md','utf8')
  execFileSync(process.execPath,['scripts/generate.mjs'])
  assert.equal(readFileSync('README.md','utf8'),before)
  assert.match(before,/Nurullo Abdullayev|glass\.svg/)
  assert.doesNotMatch(before,/open portfolio|whoami|github_pat_|gh[pousr]_|\.github\.io|localhost/i)
  const images=[...before.matchAll(/(?:src(?:set)?="|!\[[^\n]*?\]\()(assets\/[\w./-]+)/g)]
  assert.ok(images.length>=3)
  for(const [,file] of images){
    assert.ok(!file.includes('..'))
    const bytes=readFileSync(file)
    assert.ok(bytes.length>0)
    if(file.endsWith('.svg'))assert.doesNotMatch(bytes.toString(),/<script|onload=|<foreignObject|github_pat_|ghp_[\w]{30}/i)
  }
})