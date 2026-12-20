import test from 'node:test'
import assert from 'node:assert/strict'
import {suggest,applyLabel} from './scripts/bot.mjs'
test('bot flags unfamiliar titles for human review',async()=>{
 assert.equal(await suggest('zzzzzz'),'triage: needs review')
})
test('bot attaches a suggestion to the correct issue without replacing labels',async()=>{
 const calls=[]
 const label=await suggest('Export fails with a KeyError on empty columns')
 assert.equal(label,'triage: bug')
 await applyLabel('example/project',12,label,'test-only',async(url,opts)=>{
  calls.push([url,opts.method,JSON.parse(opts.body)])
  return new Response(null,{status:calls.length===1?422:200})
 })
 assert.equal(calls.length,2)
 assert.deepEqual(calls[1],['https://api.github.com/repos/example/project/issues/12/labels','POST',{labels:[label]}])
})
