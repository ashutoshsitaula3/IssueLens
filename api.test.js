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

import intentParity from './ml/intent-parity.json' with {type:'json'}
import evaluation from './ml/intent-results.json' with {type:'json'}

test('Intent v6 matches the Python word, bigram and cue pipeline',async()=>{
 for(const {text,scores} of intentParity){
  const r=await (await post('review',{text})).json()
  assert.equal(r.model,'Intent v6')
  for(const {label,weight} of r.scores)assert.ok(Math.abs(weight-scores[report.labels.indexOf(label)])<1e-9)
 }
})
test('a crash mislabeled by both models is escalated',async()=>{
 const r=await (await post('review',{text:'App crashes when exporting a large CSV file'})).json()
 assert.ok(r.label==='Bug'||(r.uncertain&&r.reasons.some(s=>s.includes('Crash'))))
})
test('repository holdouts partition training and account for unknown words',()=>{
 let n=0
 for(const [repo,m] of Object.entries(evaluation.holdout)){
   assert.equal(m.n,split.training.filter(r=>r.id.startsWith(repo+'#')).length)
   assert.equal(m.n,evaluation.baseline[repo].n)
   assert.equal(m.runtime.classified+m.runtime.abstained,m.n)
   assert.ok(m.correct>=m.runtime.correct&&m.correct-m.runtime.correct<=m.runtime.abstained)
   n+=m.n
 }
 assert.equal(n,1080)
 assert.equal(evaluation.cv.bands.reduce((sum,b)=>sum+b.n,0),n)
})
test('scan compares each unique pair and routes urgent titles',async()=>{
 const titles=['Data loss on export','Application freezes during login','App hangs while signing in']
 const {issues,pairs,compared}=await (await post('scan',{titles})).json()
 assert.equal(compared,3)
 assert.equal(issues[0].priority,'High')
 assert.deepEqual([pairs[0].i,pairs[0].j],[1,2])
 assert.equal(pairs[0].lexical,0)
 assert.ok(pairs[0].similarity>.8)
 assert.ok(pairs.every(p=>p.i<p.j))
 assert.equal(new Set(pairs.map(p=>p.i+':'+p.j)).size,pairs.length)
})
test('scan is bounded, stable for ties and omits zero evidence',async()=>{
 const large=await (await post('scan',{titles:Array(50).fill('Import failed')})).json()
 assert.equal(large.pairs.length,50)
 assert.equal(large.compared,1225)
 assert.deepEqual(large.pairs.slice(0,2).map(p=>p.j),[1,2])
 assert.equal((await (await post('scan',{titles:['a','the']})).json()).pairs.length,0)
})
test('scan rejects malformed and oversized batches',async()=>{
 for(const titles of [null,{},[],[1],[' '],['x'.repeat(513)],Array(51).fill('a')]){
  assert.equal((await post('scan',{titles})).status,422)
 }
})
test('scan and per-issue results use the same corpus weighting',async()=>{
 const titles=['Export fails','CSV export fails','Export freezes','Export exception']
 const {pairs}=await (await post('scan',{titles})).json()
 const {matches}=await (await post('similar',{text:titles[0],candidates:titles.slice(1)})).json()
 for(const pair of pairs.filter(p=>p.i===0)){
  assert.equal(pair.similarity,matches.find(m=>m.index===pair.j-1).similarity)
 }
})
test('spelling overlap works for words absent from the fitted vocabulary',async()=>{
 const r=await (await post('similar',{text:'fluxgraphite',candidates:['fluxgraphites','nanoquartz']})).json()
 assert.ok(r.matches[0].spelling>.7)
 assert.equal(r.matches[0].lexical,0)
})
test('v1 uses one classifier across import, classify, review and triage',async t=>{
 const text='App crashes'
 t.mock.method(globalThis,'fetch',async()=>Response.json([{title:text,number:1}]))
 const prediction=await (await post('v1/review',{text})).json()
 for(const path of ['v1/classify','v1/triage']){
  const row=await (await post(path,{text})).json()
  assert.deepEqual(row.scores,prediction.scores)
  assert.ok(row.uncertain)
 }
 const r=await app.fetch(new Request('https://test/api/v1/issues?repo=a/b'))
 assert.equal((await r.json()).issues[0].label,prediction.label)
})
test('upstream timeouts are bounded and do not return internal messages',async t=>{
 t.mock.method(globalThis,'fetch',async(url,opts)=>{
  assert.ok(opts.signal instanceof AbortSignal)
  throw Object.assign(Error('internal text'),{name:'TimeoutError'})
 })
 const r=await getIssues('timeout/project')
 assert.equal(r.status,504)
 assert.doesNotMatch(await r.text(),/internal text/)
})
test('one transient retry uses the same deadline',async t=>{
 let signal,calls=0
 t.mock.method(globalThis,'fetch',async(url,opts)=>{
  calls++
  if(calls===1){signal=opts.signal;return new Response(null,{status:503})}
  assert.equal(opts.signal,signal)
  return Response.json([])
 })
 assert.equal((await getIssues('retry/project')).status,200)
 assert.equal(calls,2)
})
test('bounded cache evicts older entries',async t=>{
 let calls=0
 t.mock.method(globalThis,'fetch',async()=>{calls++;return Response.json([])})
 for(let i=0;i<33;i++)await getIssues('evict/r'+i)
 await getIssues('evict/r32')
 await getIssues('evict/r0')
 assert.equal(calls,34)
})
test('declared size is checked before parsing, streaming counts UTF-8 bytes',async()=>{
 const request=(body,length)=>app.fetch(new Request('https://test/api/review',{
  method:'POST',body,headers:{'content-type':'application/json','content-length':length}
 }))
 assert.equal((await request('{','65537')).status,413)
 assert.equal((await request(JSON.stringify({text:'🌲'.repeat(17000)}),'1')).status,413)
 assert.equal((await request(new Uint8Array([0xff]),'1')).status,400)
})
