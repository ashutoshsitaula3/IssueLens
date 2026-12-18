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
 assert.equal(data.correct,52)
 assert.equal(data.baselineCorrect,27)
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
 assert.equal((await getIssues('a/b')).status,429)
})
test('dashboard JavaScript parses',async()=>{
 const html=await (await app.fetch(new Request('http://localhost/'))).text()
 new Function(html.split('<script>')[1].split('</script>')[0])
})
