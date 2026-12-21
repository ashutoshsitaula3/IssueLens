import test from 'node:test'
import assert from 'node:assert/strict'
import app from './worker/index.js'
import {connect} from './database.js'
const row={title:'Startup freezes',label:'Bug',suggested:'Question',repo:'Local',number:1}
function history(DB,user,data,local=false){
 const headers={'content-type':'application/json','x-triagefinch':'review'}
 if(user)headers['oai-authenticated-user-id']=user
 return app.fetch(new Request('https://app.test/api/history',{headers,method:data?'POST':'GET',body:JSON.stringify(data)}),{DB,LOCAL_NODE:local})
}
test('history requires a verified identity and ignores identity headers on Node',async()=>{
 assert.equal((await history(null,null)).status,401)
 assert.equal((await history(null,'a',undefined,true)).status,401)
})
test('account reads, writes and deletes are isolated',async t=>{
 const db=connect(':memory:')
 t.after(()=>db.close())
 assert.equal((await history(db,'one',{...row,owner:'two'})).status,201)
 const get=async id=>(await (await history(db,id)).json()).rows
 assert.equal((await get('one'))[0].title,row.title)
 assert.equal((await get('two')).length,0)
 await history(db,'two',{operation:'clear'})
 assert.equal((await get('one')).length,1)
 await history(db,'one',{operation:'clear'})
 assert.equal((await get('one')).length,0)
})
test('history validates labels and bounds storage',async t=>{
 const db=connect(':memory:')
 t.after(()=>db.close())
 assert.equal((await history(db,'one',{...row,label:'other'})).status,422)
 for(let number=1;number<=101;number++)await history(db,'one',{...row,number})
 const {rows}=await (await history(db,'one')).json()
 assert.equal(rows.length,100);assert.equal(rows[0].number,101);assert.equal(rows[99].number,2)
})
test('semantic matching ranks paraphrases without shared terms',async()=>{
 const r=await app.fetch(new Request('https://app.test/api/similar',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({text:'Application freezes during login',candidates:['Change background color','App hangs while signing in']})}))
 const {matches}=await r.json()
 assert.equal(matches[0].index,1);assert.equal(matches[0].lexical,0);assert.ok(matches[0].semantic>.8)
})
test('history accepts current and legacy review headers and rejects unmarked writes',async t=>{
 const db=connect(':memory:')
 t.after(()=>db.close())
 for(const [header,status] of [['x-triagefinch',201],['x-issuelens',201],['x-unrelated',403]]){
  const headers={'content-type':'application/json','oai-authenticated-user-id':'reviewer',[header]:'review'}
  const response=await app.fetch(new Request('https://app.test/api/history',{method:'POST',headers,body:JSON.stringify(row)}),{DB:db})
  assert.equal(response.status,status)
 }
})
test('review desk serves its icon and marks history writes',async()=>{
 const read=path=>app.fetch(new Request('https://app.test/'+path),{})
 assert.match(await (await read('')).text(),/TriageFinch/)
 assert.match((await read('finch.svg')).headers.get('content-type'),/svg/)
 assert.match(await (await read('app.js')).text(),/X-TriageFinch.*review/)
})
test('strict history rejects legacy headers and invalid media types without writing',async t=>{
 const DB=connect(':memory:')
 t.after(()=>DB.close())
 const post=(path,h,type,strict=false)=>app.fetch(new Request('https://app.test/api/'+path,{
  method:'POST',headers:{'oai-authenticated-user-id':'one','content-type':type,[h]:'review'},body:JSON.stringify(row)
 }),{DB,STRICT_REVIEW_HEADERS:strict})
 assert.equal((await post('history','x-issuelens','application/json',true)).status,403)
 assert.equal((await post('v1/history','x-issuelens','application/json')).status,403)
 assert.equal((await post('history','x-triagefinch','application/jsonp')).status,403)
 assert.equal((await (await history(DB,'one')).json()).rows.length,0)
 assert.equal((await post('v1/history','x-triagefinch','application/json; charset=utf-8')).status,201)
})
test('database errors return a generic failure',async()=>{
 const res=await history({prepare(){throw Error('internal database details')}},'one')
 assert.equal(res.status,503)
 assert.doesNotMatch(await res.text(),/internal database details/)
})
