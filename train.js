// Input is a local JSON array of {id, label, title}. No issue text is embedded in the app.
import fs from 'node:fs'
const rows=JSON.parse(fs.readFileSync(process.argv[2],'utf8'))
const labels=['Bug','Feature','Documentation','Question']
const reference=JSON.parse(fs.readFileSync('reference.json','utf8'))
const assigned=new Set([...reference.training,...reference.evaluation].map(i=>'pandas-dev/pandas#'+i))
const seen=new Set(),unique=[]
for(const {id,label,title} of rows){
 const text=title.normalize("NFKC").replace(/^\s*(?:\[?(?:BUG|ENH|DOCS?|QST|QUESTION|API|PERF|TST|DEPR|CLN|REF|REG|BLD|STYLE|CI|TYP|ERR|COMPAT|FEATURE REQUEST)\]?\s*(:\s*|\s*-\s*|\s+))+/i,'').trim()
 if(!labels.includes(label)||text.length<10||!/[a-z]{3}/i.test(text)||rows.some(r=>r.id===id&&r.label!==label)||seen.has(text.toLowerCase()))continue
 seen.add(text.toLowerCase())
 unique.push({id,label,text})
}
const pick=ids=>ids.map(i=>unique.find(r=>r.id==='pandas-dev/pandas#'+i)).filter(Boolean)
const train=pick(reference.training),test=pick(reference.evaluation)
if(test.length!==80)throw Error('Missing reference issues')
const groups=labels.map(l=>unique.filter(r=>r.label===l&&!assigned.has(r.id)))
const n=Math.min(...groups.map(g=>g.length))
for(const group of groups){
 const hash=r=>[...r.id].reduce((a,c)=>Math.imul(a^c.charCodeAt(0),16777619)>>>0,2166136261)
 group.sort((a,b)=>hash(a)-hash(b))
 train.push(...group.slice(0,n))
}
const counts=new Map()
for(const {label,text} of train){
 for(const w of new Set(text.toLowerCase().match(/[a-z]{3,}/g)||[])){
   if(!counts.has(w))counts.set(w,[0,0,0,0])
   counts.get(w)[labels.indexOf(label)]++
 }
}
const features=[...counts].filter(([w,c])=>Math.max(...c)>=2&&Math.max(...c)>=2*(1+Math.min(...c))&&!['the','and','with','from','for','when','using','that','this','pandas','dataframe','series','app','typer','typescript','cli','tsc'].includes(w))
const data={sources:[...new Set(train.map(r=>r.id.split('#')[0]))],train:train.length,test:test.length,features}
const file='worker/index.js'
const source=fs.readFileSync(file,'utf8')
const write=()=>fs.writeFileSync(file,source.replace(/^const learned=.*$/m,'const learned='+JSON.stringify(data)))
write()
const app=(await import('./worker/index.js?evaluate')).default
const benchmark=[0,0]
for(const row of test){
 const res=await app.fetch(new Request('http://localhost/api/classify',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({text:row.text})}))
 const result=await res.json()
 benchmark[0]+=Number(result.baseline===row.label)
 benchmark[1]+=Number(result.label===row.label)
}
data.correct=benchmark
write()
fs.writeFileSync('split.json',JSON.stringify({training:train.map(({id,label})=>({id,label})),evaluation:test.map(({id,label})=>({id,label}))},null,2))
console.log({n,features:features.length,benchmark})
