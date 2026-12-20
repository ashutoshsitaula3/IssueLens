import test from 'node:test'
import assert from 'node:assert/strict'
import app from './worker/index.js'
const post=(route,data)=>app.fetch(new Request('http://localhost/api/'+route,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)}))
for(const [text,label] of [['App crashes','Bug'],['Add support for themes','Feature'],['README typo','Documentation'],['How do I configure SSH','Question'],['xyz','Uncertain']]){
 test(label,async()=>assert.equal((await (await post('classify',{text})).json()).label,label))
}
test('matches are sorted and preserve original index',async()=>{
 const result=await (await post('triage',{text:'CSV crashes',candidates:['theme','CSV crash']})).json()
 assert.equal(result.matches[0].index,1)
 assert.equal(result.matches[0].similarity,1)
 assert.deepEqual(result.matches[0].shared,['csv','crash'])
})
test('empty vocabulary',async()=>assert.equal((await (await post('similar',{text:'the',candidates:['a']})).json()).matches[0].similarity,0))
for(const [name,data,status] of [['blank',{text:' '},422],['wrong type',{text:'a',candidates:[2]},422],['too many',{text:'a',candidates:Array(51).fill('x')},422],['size',{text:'x'.repeat(66000)},413]]){
 test(name,async()=>assert.equal((await post('triage',data)).status,status))
}
test('model evaluation is aggregate only',async()=>{
 const data=await (await app.fetch(new Request('http://localhost/api/model'))).json()
 assert.equal(data.training,1080)
 assert.equal(data.evaluation,80)
 assert.equal(data.legacy.correct,52)
 assert.equal(data.legacy.baselineCorrect,27)
 assert.equal(data.features,undefined)
})
test('learned terms supply evidence for a previously unknown issue',async()=>{
 const result=await (await post('classify',{text:'KeyError'})).json()
 assert.equal(result.baseline,'Uncertain')
 assert.equal(result.label,'Bug')
})
const getIssues=repo=>app.fetch(new Request('http://localhost/api/issues?repo='+encodeURIComponent(repo)))
test('rejects arbitrary URLs and invalid repositories',async()=>{
 for(const name of ['https://github.com/x/y','a/..','a/x?state=all','x/y/z'])assert.equal((await getIssues(name)).status,422)
})
test('import skips PRs and labels titles',async t=>{
 t.mock.method(globalThis,'fetch',async url=>{
  assert.equal(url,'https://api.github.com/repos/a/b/issues?state=open&per_page=50')
  return Response.json([{title:'App crashes',number:4},{title:'PR',number:5,pull_request:{}}])
 })
 assert.deepEqual((await (await getIssues('a/b')).json()).issues,[{number:4,title:'App crashes',label:'Bug'}])
})
test('upstream throttling',async t=>{
 t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:403}))
 assert.equal((await getIssues('a/throttled')).status,429)
})
test('dashboard JavaScript parses',async()=>{
 const html=await (await app.fetch(new Request('http://localhost/'))).text()
 assert.match(html,/app.js/)
 new Function(await (await app.fetch(new Request('http://localhost/app.js'))).text())
})
import parity from './ml/parity.json' with {type:'json'}
import report from './ml/report.json' with {type:'json'}
import split from './split.json' with {type:'json'}
test('Node inference matches sklearn',async()=>{
 for(const {text,scores} of parity){
  const r=await (await post('review',{text})).json()
  for(const {label,weight} of r.alternative.scores)assert.ok(Math.abs(weight-scores[report.labels.indexOf(label)])<1e-9)
 }
})
test('each outer matrix accounts for every training record',()=>{
 for(const m of Object.values(report.cv)){
  assert.equal(m.matrix.flat().reduce((a,b)=>a+b),split.training.length)
  assert.equal(m.matrix.reduce((sum,row,i)=>sum+row[i],0),m.correct)
 }
 assert.equal(new Set([...split.training,...split.evaluation].map(i=>i.id)).size,1160)
})
test('unknown words require review',async()=>{
 const d=await (await post('review',{text:'zzzzz'})).json()
 assert.equal(d.label,'Uncertain');assert.equal(d.uncertain,true)
})
test('priority flags explicit data loss',async()=>assert.equal((await (await post('review',{text:'data loss after export'})).json()).priority,'High'))
test('security headers and invalid content type',async()=>{
 const r=await app.fetch(new Request('http://localhost/api/review',{method:'POST',body:'x'}))
 assert.equal(r.status,415);assert.equal(r.headers.get('x-content-type-options'),'nosniff')
})
test('public issue fetches are cached',async t=>{
 const fn=t.mock.method(globalThis,'fetch',async()=>Response.json([]))
 await getIssues('a/cache');await getIssues('a/cache');assert.equal(fn.mock.callCount(),1)
})
test('token imports refuse private repositories before reading issues',async t=>{
 const fn=t.mock.method(globalThis,'fetch',async()=>Response.json({private:true}))
 const res=await app.fetch(new Request('http://localhost/api/issues?repo=test/private'),{GITHUB_TOKEN:'fixture'})
 assert.equal(res.status,404);assert.equal(fn.mock.callCount(),1)
})
