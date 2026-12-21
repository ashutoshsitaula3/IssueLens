// Closed-pool diagnostic. Each query has one cited positive. Ties count against it.
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import app from '../worker/index.js'
import validation from '../ml/duplicates-validation.json' with {type:'json'}
import development from '../ml/duplicates.json' with {type:'json'}
import split from '../split.json' with {type:'json'}

const training=new Set([...split.training,...split.evaluation].map(x=>x.id))
const seen=new Set(development.flatMap(row=>[row.query,row.target]))
for(const row of validation)assert.ok(!seen.has(row.query)&&!seen.has(row.target))
async function benchmark(pairs){
  const pool=[...pairs].sort((a,b)=>a.target-b.target)
  assert.equal(new Set(pool.map(x=>x.target)).size,pool.length)
  assert.equal(new Set(pool.map(x=>x.query)).size,pool.length)
  const keys=['lexical','previous','similarity']
  const rows=[]
  for(const {query,target,evidence,text} of pairs){
    assert.ok(evidence.startsWith('https://github.com/microsoft/TypeScript/issues/'+query+'#issuecomment-'))
    assert.ok(target<query)
    for(const id of [query,target])assert.ok(!training.has('microsoft/TypeScript#'+id))
    const request=new Request('https://local/api/similar',{method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({text,candidates:pool.map(x=>x.canonical)})})
    const {matches}=await (await app.fetch(request)).json()
    for(const m of matches)m.previous=Math.max(m.lexical,m.semantic)
    const positive=matches.find(m=>pool[m.index].target===target)
    const row={query,target,evidence}
    for(const k of keys)row[k]=matches.filter(m=>m[k]>=positive[k]).length
    rows.push(row)
  }
  const n=rows.length
  const summary={}
  for(const k of keys){
    const hit=limit=>rows.filter(r=>r[k]<=limit).length
    summary[k]={top1:hit(1),top3:hit(3),top5:hit(5),mrr:+(rows.reduce((s,r)=>s+1/r[k],0)/n).toFixed(4)}
  }
  console.log(n,summary)
  return {n,summary,rows}
}
const result={development:await benchmark(development),validation:await benchmark(validation)}
if(process.argv.includes('--write'))writeFileSync('ml/retrieval.json',JSON.stringify(result,null,2)+'\n')
else assert.deepEqual((await import('../ml/retrieval.json',{with:{type:'json'}})).default,result)
