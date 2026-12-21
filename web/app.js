'use strict'
const $=id=>document.getElementById(id)
const make=(el,tag,text='',cls='')=>{
 const node=document.createElement(tag)
 node.textContent=text;node.className=cls;el.append(node)
 return node
}
const button=(el,text,fn)=>{const b=make(el,'button',text);b.onclick=fn;return b}
const pct=v=>(100*v).toFixed(1)+'%'
const sample=['Export fails with a KeyError on empty columns','Add support for dark mode','Update README with installation examples','Why does importing a dataframe raise an error?','CSV export raises KeyError for empty columns','App crashes when exporting a large CSV file','Add a dark theme to settings','Broken link in the installation guide','Application freezes during login','App hangs while signing in']
let items=[],current,initialComparisons,version=0,result,timer,report
function notify(s){$('toast').textContent=s;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,3500)}
async function api(path,body){
 const res=await fetch('/api/'+path,body?{method:'POST',headers:{'content-type':'application/json',...(path==='history'?{'X-TriageFinch':'review'}:{})},body:JSON.stringify(body)}:{})
 if(!res.headers.get('content-type')?.includes('json'))throw Error('Could not reach the API.')
 const data=await res.json()
 if(!res.ok)throw Object.assign(Error(data.error),{status:res.status})
 return data
}
let account=false
const ready=api('session').then(info=>{
 account=info.storage==='account'
 const link=$('session')
 if(info.hosted){
  link.hidden=false
  link.textContent=info.signedIn?'Sign out':'Sign in to sync'
  link.href=(info.signedIn?'/signout-with-chatgpt':'/signin-with-chatgpt')+'?return_to=%2F'
 }
 $('storage').textContent=account?'Saves this title and decision to your account.':'Saved only in this browser.'
}).catch(()=>{$('storage').textContent='Offline storage only.'})
function visible(){
 return items.filter(i=>i.title.toLowerCase().includes($('search').value.toLowerCase())&&($('filter').value==='All'||Boolean(i.done)===($('filter').value==='Reviewed')))
}
function queue(){
 $('progress').textContent=(current?.repo||'Workspace')+'  /  '+items.filter(i=>i.done).length+' of '+items.length+' reviewed'
 const el=$('queue');el.replaceChildren()
 for(const i of visible()){
  const b=button(el,'',()=>select(i));b.className='item'+(i===current?' selected':'')
  make(b,'small','#'+i.number+'   ·   '+(i.done?'✓ '+i.done:'Pending'))
  make(b,'span',i.title||'New issue')
 }
 if(!el.children.length)make(el,'p','No matches. Change the filter.','tools')
}
function select(i){
 if(!i)return
 current=i;queue()
 $('text').value=i.title
 $('number').textContent=i.repo+' / #'+i.number
 $('source').replaceChildren()
 if(i.url){const a=make($('source'),'a','Open on GitHub ↗');a.href=i.url;a.target='_blank';a.rel='noopener'}
 else $('source').textContent=i.repo==='Demo'?'Sample report':'Personal report'
 $('candidates').value=i.comparison??items.filter(j=>j!==i&&j.title).slice(0,50).map(j=>j.title).join('\n')
 initialComparisons=$('candidates').value
 if(i.title)analyze();else{invalidate();$('text').focus()}
 $('queue').querySelector('.selected')?.scrollIntoView({block:'nearest'})
}
function init(rows,repo='Demo'){
 dismissals.clear()
 items=rows.map((r,i)=>({title:r.title,number:r.number||i+1,repo,url:r.number?'https://github.com/'+repo+'/issues/'+r.number:null}))
 $('filter').value='All';$('search').value='';select(items[0])
}
function invalidate(){
 version++;result=null;$('analysis').textContent='Edit your report and select Analyze.';$('review').hidden=true;$('analyze').disabled=false
}
async function analyze(){
 invalidate();const v=version
 const text=$('text').value.trim(),candidates=$('candidates').value.split('\n').map(t=>t.trim()).filter(Boolean)
 if(!text){$('analysis').textContent='Enter an issue first.';return}
 $('analysis').textContent='Comparing reports…';$('analyze').disabled=true
 try{
  const data=await api('triage',{text,candidates})
  if(v!==version)return
  result=data
  const r=data.review,el=$('analysis');el.replaceChildren()
  const tags=make(el,'div','','tags')
  make(tags,'h2',r.label)
  make(tags,'span',r.uncertain?'Needs review':'Suggested',r.uncertain?'tag warn':'tag')
  make(tags,'span',r.priority+' priority',r.priority==='High'?'tag Bug':'tag')
  make(el,'p','Intent v6 · Naive Bayes suggests '+r.baseline.label+' · Logistic regression suggests '+r.alternative.label+'.')
  if(r.reasons.length)make(el,'p',r.reasons.join(' · '),'reason')
  for(const [index,s] of r.scores.entries()){
   const row=make(el,'div','','bar'+(index===0?' best':''))
   make(row,'span',s.label);make(make(row,'div','','track'),'i').style.width=pct(s.weight);make(row,'b',pct(s.weight))
  }
  make(el,'small','Model weights are not measured probabilities of correctness.')
  if(r.signals.length){
   make(el,'h3','Words favoring '+r.label+' over '+r.scores[1].label)
   const words=make(el,'div','','tags')
   for(const s of r.signals)make(words,'span',s.word+(s.cue?' · '+s.cue:''),'tag')
  }
  make(el,'h3','Similar issues')
  const matches=data.matches.filter(m=>m.similarity>=.15).slice(0,3)
  make(el,'small','Top matches at 15% or above. Scores depend on the comparison list. Verify duplicates manually.')
  if(!matches.length)make(el,'p','No strong matches. Add comparison titles below to check more reports.')
  for(const m of matches){
   const row=make(el,'div','','match')
   make(row,'b',pct(m.similarity))
   const origin=items.find(j=>j!==current&&j.title===m.text)
   if(origin?.url){const a=make(row,'a',m.text);a.href=origin.url;a.target='_blank';a.rel='noopener'}
   else make(row,'span',m.text)
   make(el,'small','Words '+pct(m.lexical)+' · Meaning '+pct(m.semantic)+' · Spelling '+pct(m.spelling)+(m.concepts.length?' · '+m.concepts.slice(0,5).join(', '):''))
  }
  $('choice').value=current.done&&current.title===text?current.done:r.label
  $('review').hidden=false
 }catch(e){if(v===version)$('analysis').textContent=e.message}
 finally{if(v===version)$('analyze').disabled=false}
}
$('analyze').onclick=analyze
$('text').oninput=$('candidates').oninput=invalidate
$('search').oninput=$('filter').onchange=queue
function move(delta){
 const a=visible(),i=a.indexOf(current)
 select(a[i<0?0:(i+delta+a.length)%a.length])
}
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1)
$('new').onclick=()=>{
 const draft={repo:'Local',title:'',number:items.length+1}
 items.unshift(draft);$('search').value='';$('filter').value='All';select(draft)
}
$('openImport').onclick=()=>$('importer').showModal()
$('cancel').onclick=()=>$('importer').close()
function demo(){init(sample.map(title=>({title})));$('importer').close()}
$('demo').onclick=demo
$('repoForm').onsubmit=async e=>{
 e.preventDefault()
 const repo=$('repo').value.trim()
 $('load').disabled=true;$('message').textContent='Loading issues…'
 try{
  let rows
  try{rows=(await api('issues?repo='+encodeURIComponent(repo))).issues}
  catch(err){
   if(![429,502].includes(err.status))throw err
   const r=await fetch('https://api.github.com/repos/'+repo+'/issues?state=open&per_page=50',{credentials:'omit'})
   if(!r.ok)throw err
   rows=(await r.json()).filter(i=>!i.pull_request)
  }
  if(!$('importer').open)return
  if(!rows.length)throw Error('No issues in the latest 50 open entries.')
  init(rows,repo);$('importer').close();$('message').textContent='';notify('Loaded '+rows.length+' issues')
 }catch(err){$('message').textContent=err.message}
 finally{$('load').disabled=false}
}
$('json').onclick=()=>{$('raw').textContent=JSON.stringify(result,null,2);$('payload').showModal()}
$('close').onclick=()=>$('payload').close()
function store(change){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('issuelens-review',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('reviews')
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction('reviews','readwrite'),s=tx.objectStore('reviews'),read=s.get('items')
   let rows
   read.onsuccess=()=>{rows=read.result||[];if(change){rows=change(rows);s.put(rows,'items')}}
   tx.oncomplete=()=>{db.close();resolve(rows)}
   tx.onabort=()=>{db.close();reject(tx.error)}
  }
 })
}
$('save').onclick=async()=>{
 if(!result)return
 const target=current,v=version
 const row={title:$('text').value.trim(),label:$('choice').value,suggested:result.review.label,repo:target.repo,number:target.number,comparison:$('candidates').value,date:new Date().toISOString()}
 $('save').disabled=true
 try{
  await ready
  if(account)await api('history',{...row,comparison:undefined})
  else await store(a=>[row,...a].slice(0,100))
  target.done=row.label;target.title=row.title;target.comparison=row.comparison
  notify('Saved '+row.label+(account?' to your account':' in this browser'))
  queue()
  if(version===v){
   const a=visible(),next=a.find(i=>!i.done&&items.indexOf(i)>items.indexOf(target))||a.find(i=>!i.done)
   if(next)select(next);else notify('Saved. No pending issues in this view.')
  }
 }catch{notify('Could not save. Check your connection or sign in again.')}
 finally{$('save').disabled=false}
}
function heading(el,title,description){
 el.replaceChildren()
 const head=make(el,'div','','heading'),box=make(head,'div')
 make(box,'h1',title);make(box,'p',description);return head
}
async function historyView(){
 await ready
 const el=$('saved'),head=heading(el,'Review history','The latest 100 decisions '+(account?'in your account':'in this browser')+'. Export only reports you can share.')
 const rows=account?(await api('history')).rows:await store()
 if(!rows.length){make(el,'div','No saved decisions yet. Save a label in Review to start.','panel');return}
 const actions=make(head,'div','','actions')
 button(actions,'Export labels',()=>{
  const blob=new Blob([JSON.stringify(rows.map(({title,label,suggested})=>({title,label,suggested})),null,2)],{type:'application/json'})
  const link=document.createElement('a');link.download='reviews.json';link.href=URL.createObjectURL(blob);link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000)
 })
 button(actions,'Clear',async()=>{if(confirm('Delete your saved review history?')){if(account)await api('history',{operation:'clear'});else await store(()=>[]);for(const i of items)delete i.done;queue();historyView()}})
 const panel=make(el,'div','','panel')
 for(const row of rows){
  const line=make(panel,'div','','record')
  make(line,'small',new Date(row.date).toLocaleString()+' · '+row.repo+' · '+row.suggested+' → '+row.label)
  make(line,'div',row.title)
  button(line,'Review again',()=>{items.unshift({...row,done:row.label});$('filter').value='All';$('search').value='';tab('desk');select(items[0])})
 }
}
function table(parent,cols,rows){
 const t=make(parent,'table'),head=make(make(t,'thead'),'tr'),body=make(t,'tbody')
 for(const c of cols)make(head,'th',c)
 for(const values of rows){const tr=make(body,'tr');for(const v of values)make(tr,'td',v)}
 return body
}
async function lab(){
 const el=$('lab')
 heading(el,'Model lab','Grouped cross-validation · Scores use one forced choice per title')
 const r=report??=await api('model')
 const transfer=make(el,'div','','panel')
 make(transfer,'h2','Can it handle a new project?')
 make(transfer,'p','Each row tests one project using models trained only on the other three. The sample is uneven. Typer contains only questions.')
 const holdouts=Object.entries(r.intent.holdout)
 table(transfer,['Held out','Titles','Naive Bayes','Intent v6'],holdouts.map(([name,m])=>[name,m.n,pct(r.intent.baseline[name].accuracy),pct(m.accuracy)]))
 const totals=make(transfer,'p','Across all held-out titles, '+holdouts.reduce((a,[,m])=>a+m.correct,0)+' of '+r.training+' were correct with Intent v6, compared with '+Object.values(r.intent.baseline).reduce((a,m)=>a+m.correct,0)+' for Naive Bayes.')
 totals.className='reason'
 const abstained=holdouts.reduce((n,[,m])=>n+m.runtime.abstained,0)
 const correct=holdouts.reduce((n,[,m])=>n+m.runtime.correct,0)
 make(transfer,'p','These figures score a forced choice. With the review desk’s unknown-word fallback, '+abstained+' titles get no label and '+correct+' of '+(r.training-abstained)+' suggestions are correct.')
 const summary=make(el,'div','','panel')
 const models={...r.cv,'Intent v6':r.intent.cv}
 make(summary,'h2','Which classifier works best?')
 make(summary,'p',r.training.toLocaleString()+' titles from four repositories. Each label has '+r.audit.balance.Bug+' examples. Each fold learns its own vocabulary.')
 table(summary,['Model','Accuracy','95% interval','Macro F1'],Object.entries(models).map(([name,m])=>[name,pct(m.accuracy),m.wilson95?.map(pct).join(' – ')||'—',m.macroF1.toFixed(3)]))
 make(summary,'p','Review uses Intent v6. Small differences here may be noise. Macro F1 gives each label equal weight. Wilson intervals describe accuracy approximately because training folds overlap.')
 const choose=make(summary,'select');choose.setAttribute('aria-label','Inspect classifier')
 for(const name in models)make(choose,'option',name)
 choose.value='Intent v6'
 const grid=make(el,'div','','grid')
 function inspect(){
  grid.replaceChildren()
  const m=models[choose.value],a=make(grid,'div','','panel'),b=make(grid,'div','','panel')
  make(a,'h2','Per-label performance')
  table(a,['Label','Precision','Recall','F1'],Object.entries(m.classes).map(([name,d])=>[name,pct(d.precision),pct(d.recall),d.f1]))
  make(b,'h2','Confusion matrix')
  make(b,'p','Rows show actual labels. Columns show predictions.')
  const body=table(b,['Actual',...r.labels],m.matrix.map((row,i)=>[r.labels[i],...row]))
  for(const [i,tr] of [...body.rows].entries())for(const [j,cell] of [...tr.cells].slice(1).entries())cell.style.background='rgba('+(i===j?'33,160,112':'235,114,72')+','+Number(cell.textContent)/270+')'
 }
 choose.onchange=inspect;inspect()
 const bands=make(el,'div','','panel')
 make(bands,'h2','When should I double-check a label?')
 make(bands,'p','Compare the highest score with observed accuracy on held-out folds. Individual scores can mislead, especially on unfamiliar projects.')
 table(bands,['Top score','Titles','Mean score','Correct'],r.intent.cv.bands.map(b=>[Math.round(100*b.lower)+'–'+Math.round(100*b.upper)+'%',b.n,pct(b.mean),pct(b.accuracy)]))
 const ranking=make(el,'div','','panel')
 make(ranking,'h2','Can it recover a known duplicate?')
 for(const [name,run] of Object.entries(r.retrieval)){
   make(ranking,'h3',(name==='validation'?'Separate check':'Development set')+' · '+run.n+' TypeScript reports')
   const names={lexical:'Words only',previous:'Previous ranker',similarity:'Current ranker'}
   table(ranking,['Method','First','Top 3','Top 5','MRR'],Object.entries(run.summary).map(([k,v])=>[names[k],v.top1,v.top3,v.top5,v.mrr]))
   const detail=make(ranking,'details')
   make(detail,'summary','Inspect the linked reports and ranks')
   for(const d of run.rows){
     const line=make(detail,'div','','record')
     const a=make(line,'a','#'+d.query+' → #'+d.target+' ↗')
     a.href=d.evidence;a.target='_blank';a.rel='noopener'
     make(line,'span','Rank '+d.similarity+' · Previously '+d.previous)
   }
 }
 make(ranking,'p','Each report has one cited earlier issue in a small fixed pool. First and top-k are counts. Mean reciprocal rank (MRR) rewards finding it near the top. Ties count against the ranker. This does not establish a safe automatic duplicate cutoff.')
 const hold=make(el,'div','','panel')
 make(hold,'h2','What happens on an unfamiliar repository?')
 make(hold,'p','Logistic regression trained on the other three projects. Some repositories lack entire labels. Low transfer scores are a reason to keep human review.')
 table(hold,['Held out','Titles','Accuracy','Macro F1'],Object.entries(r.holdout).map(([name,m])=>[name,m.n,pct(m.accuracy),m.macroF1]))
 make(hold,'p','The older '+r.evaluation+'-title pandas set has '+r.audit.idOverlap+' shared IDs and '+r.audit.normalizedOverlap+' exact normalized title matches with training. Near duplicates may remain. This reused set is separate from the cross-validation table.')
 const errors=make(el,'div','','panel')
 make(errors,'h2','Where logistic regression went wrong')
 make(errors,'p','Most frequent mistakes in the outer folds. Open the original issues to inspect the context behind each label.')
 for(const e of r.errors.slice(0,6)){
  const row=make(errors,'div','','record');make(row,'b',e.actual+' → '+e.predicted+' · '+e.count+' cases')
  const links=make(row,'div')
  for(const id of e.examples){const a=make(links,'a',id+' ↗');a.href='https://github.com/'+id.replace('#','/issues/');a.target='_blank';a.rel='noopener'}
 }
}
function docs(){
 const el=$('docs');heading(el,'API reference','Send JSON to '+location.origin+'. Public inference. History requires sign-in.')
 const panel=make(el,'div','','panel')
 for(const [path,description] of Object.entries({
 'GET /api/session':'Current storage mode and sign-in status.', 'GET or POST /api/history':'Signed-in review history. Writes require the X-TriageFinch review header.', 'GET /health':'Service status.','GET /api/model':'Recorded evaluation, class metrics, error examples and holdouts.',
 'GET /api/issues?repo=NaturalNode/natural':'Open issues among the latest 50 entries. GitHub may throttle this endpoint.',
 'POST /api/scan':'Send a titles array of 1–50 issue titles, each up to 512 characters. Returns label suggestions, review reasons and the top 50 positive pairs with zero-based indices.',
 'POST /api/review':'Intent v6 scores, word and cue contributions, two other models and review reasons.',
 'POST /api/triage':'Returns the original fields plus review and ranked matches. Optional candidates.',
 'POST /api/classify':'Version 3 compatibility classifier.','POST /api/similar':'Requires candidates. Ranks by wording, spelling and semantic evidence.'})){
 make(panel,'h3',path);make(panel,'p',description)
 }
 make(panel,'pre',"curl "+location.origin+"/api/triage -H 'Content-Type: application/json' -d '"+JSON.stringify({text:'CSV fails to load',candidates:['CSV import fails','Add themes']})+"'")
 make(panel,'p','Use text and an optional candidates array. Maximum 50 titles, 4,000 characters per string and 64 KiB per request. Never send credentials.')
 make(panel,'p','Review flags include weak evidence, model disagreement, conflicting crash language or close scores. Priority uses explicit data loss or outage phrases. Similarity combines term overlap, shared concepts and latent semantic analysis. High scores require review.')
}
async function tab(id){
 for(const b of document.querySelectorAll('[data-tab]')){
  $(b.dataset.tab).hidden=b.dataset.tab!==id;b.classList.toggle('active',b.dataset.tab===id);b.setAttribute('aria-pressed',String(b.dataset.tab===id))
 }
 try{if(id==='scan')await scanView();if(id==='lab')await lab();if(id==='saved')await historyView();if(id==='docs')docs()}
 catch(e){notify(e.message)}
}
const dismissals=new Set()
let scanVersion=0
$('openScan').onclick=()=>tab('scan')
function openItem(item){
 if(current&&($('text').value!==current.title||$('candidates').value!==initialComparisons)&&!confirm('Discard unsaved changes and open this report?'))return
 $('filter').value='All';$('search').value=''
 tab('desk');select(item);$('text').focus()
}
async function scanView(){
 const id=++scanVersion,el=$('scan')
 const all=items.filter(i=>i.title.trim()&&i.title.length<=512)
 const batch=all.slice(0,50)
 const head=heading(el,'Queue scan','Compare current queue titles in one pass. Draft edits stay in Review. No labels are sent to GitHub.')
 button(head,'Back to review',()=>tab('desk'))
 if(!batch.length){make(el,'p','Add a title of up to 512 characters to scan.');return}
 if(items.length>batch.length)make(el,'p','Scanning the first 50 eligible titles. Skipped '+(items.length-batch.length)+' blank, long or extra entries.','reason')
 const status=make(el,'p','Comparing '+batch.length+' titles…')
 status.setAttribute('role','status')
 let result
 try{result=await api('scan',{titles:batch.map(i=>i.title)})}
 catch(err){status.textContent=err.message;return}
 if(id!==scanVersion)return
 status.remove()
 const {issues,pairs,compared}=result
 const key=p=>JSON.stringify([batch[p.i].number,batch[p.i].title,batch[p.j].number,batch[p.j].title])
 const flagged=issues.filter(i=>(i.uncertain||i.priority==='High')&&!batch[i.index].done)
  .sort((a,b)=>Number(b.priority==='High')-Number(a.priority==='High'))
 const metrics=make(el,'div','','metrics')
 const grid=make(el,'div','','scanGrid')
 const matches=make(grid,'section','','panel'),attention=make(grid,'section','','panel')
 make(attention,'h2','Review next')
 make(attention,'p','Pending reports with urgent wording or uncertain labels appear here.')
 if(!flagged.length)make(attention,'p','No pending flags. Spot-check suggestions before using them.')
 for(const row of flagged){
   const item=batch[row.index],b=button(attention,'',()=>openItem(item))
   b.className='attention'
   make(b,'small','#'+item.number+' · '+row.label+(row.priority==='High'?' · High priority':''))
   make(b,'span',item.title)
   make(b,'small',row.reasons.join(' · ')||'Check for an outage or data loss')
 }
 function draw(){
   matches.replaceChildren();metrics.replaceChildren()
   const shown=pairs.filter(p=>p.similarity>=.35&&!dismissals.has(key(p)))
   for(const [value,title] of [[batch.length,'Titles'],[compared,'Pairs checked'],[shown.length,'Possible matches'],[flagged.length,'Pending flags']]){
     const box=make(metrics,'div')
     make(box,'b',value);make(box,'span',title)
   }
   make(matches,'h2','Possible duplicates')
   make(matches,'p','Showing up to 50 pairs scoring 35% or more. This display filter is a starting point. Open either report to verify.')
   if(!shown.length)make(matches,'p','No remaining pairs above the display filter.')
   for(const p of shown){
     const section=make(matches,'div','','pair')
     const top=make(section,'div','','between')
     make(top,'b',pct(p.similarity)+' similarity')
     button(top,'Dismiss',()=>{dismissals.add(key(p));draw()})
     for(const i of [p.i,p.j]){
       const b=button(section,'',()=>openItem(batch[i]))
       b.className='pairTitle';make(b,'small','#'+batch[i].number);make(b,'span',batch[i].title)
     }
     make(section,'small','Words '+pct(p.lexical)+' · Meaning '+pct(p.semantic)+' · Spelling '+pct(p.spelling))
     if(p.concepts.length)make(section,'p','Shared concepts · '+p.concepts.join(', '))
   }
   if(dismissals.size)button(matches,'Restore dismissed pairs',()=>{dismissals.clear();draw()})
 }
 draw()
}
for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>tab(b.dataset.tab)
demo()
tab('desk')
