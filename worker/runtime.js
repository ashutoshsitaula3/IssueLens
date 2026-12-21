export function createService({transferRanking,retrieval,evaluation,intent,semantic,nb,logistic,report,learned,finch,page,css,client}){
// Match the offline vectorizer, including term frequency and L2 normalization.
const cues=intent.cues.map(c=>({...c,regex:new RegExp(c.pattern)}))
function predict(model,text){
  const cleaned=text.normalize('NFKC').toLowerCase().trim().replace(/^(?:\[?(?:bug|enh|docs?|qst|question|api|perf|tst|depr|cln|ref|reg|bld|style|ci|typ|err|compat|feature request)\]?\s*(?::\s*|\s*-\s*|\s+))+/,'')
  const tokens=cleaned.match(/[a-z0-9]+/g)||[]
  const features=model.ngrams===2?tokens.concat(tokens.slice(1).map((t,i)=>tokens[i]+' '+t)):tokens
  const terms=[]
  for(const [word,count] of counts(features)){
    if(!Object.hasOwn(model.terms,word))continue
    const [idf,...coef]=model.terms[word]
    terms.push({word,value:idf*count,coef})
  }
  const norm=Math.hypot(...terms.map(t=>t.value))||1
  for(const term of terms)term.value/=norm
  if(model===intent){
    for(const {name,regex,coef} of cues){
      const hit=regex.exec(cleaned)
      if(hit)terms.push({word:hit[0],cue:name,value:1,coef})
    }
  }
  const logits=model.intercept.map((b,i)=>terms.reduce((sum,t)=>sum+t.value*t.coef[i],b))
  const weights=logits.map(x=>Math.exp(x-Math.max(...logits)))
  const sum=weights.reduce((a,b)=>a+b,0)
  const scores=model.labels.map((label,i)=>({label,weight:weights[i]/sum})).sort((a,b)=>b.weight-a.weight)
  const first=model.labels.indexOf(scores[0].label),second=model.labels.indexOf(scores[1].label)
  const signals=terms.map(t=>({word:t.word,cue:t.cue,effect:(t.coef[first]-t.coef[second])*t.value})).sort((a,b)=>b.effect-a.effect).filter(t=>t.effect>0).slice(0,6)
  return {label:terms.length?scores[0].label:'Uncertain',scores,signals}
}
function review(text){
  const primary=predict(intent,text),alternative=predict(logistic,text),baseline=predict(nb,text)
  const reasons=[]
  const [first,second]=primary.scores
  if(primary.label==='Uncertain')reasons.push('No recognized evidence')
  else{
    if(primary.label!=='Bug'&&/\b(crash(?:es|ed|ing)?|segfault|data loss|production outage)\b/i.test(text))reasons.push('Crash or outage language conflicts with the label')
    if(first.weight<.5)reasons.push('Weak evidence')
    if(first.weight-second.weight<.1)reasons.push('Close alternatives')
    if(primary.label!==baseline.label)reasons.push('Disagrees with Naive Bayes')
  }
  const urgent=/\b(data loss|loses data|deletes? files|production outage|corrupts? data)\b/i.test(text)
  return {...primary,model:'Intent v6',alternative,baseline,reasons,uncertain:reasons.length>0,priority:urgent?'High':'Normal'}
}
// Multinomial naive Bayes. Equal class priors, Laplace smoothing.
const corpus={
  Bug:'crashes crash fails failed failure broken regression error throws exception stops working hangs freezes blank screen incorrect wrong unexpected cannot unable lost missing disappears timeout stuck duplicates corrupted infinite loop rejected invalid returns null crashes error fails broken',
  Feature:'feature request please add support allow enable option new implement introduce ability enhancement improve extend customizable configurable integrate provide include would like suggest wish could helpful toggle add support feature option allow',
  Documentation:'docs documentation readme tutorial instructions example examples guide typo spelling outdated link clarify explain update reference quickstart installation sample walkthrough describe document confusing section documentation docs readme guide typo',
  Question:'question how why what where when can anyone help possible wondering does configure use understand advice recommended way best practice should unsure need guidance which meaning difference how question why possible'
}
const words=s=>s.toLowerCase().match(/[\p{L}\d]+/gu)||[]
function counts(list){
  const m=new Map()
  for(const w of list)m.set(w,(m.get(w)||0)+1)
  return m
}
const vocab=new Set(words(Object.values(corpus).join(' ')))
const models=Object.entries(corpus).map(([label,s])=>({label,freq:counts(words(s)),size:words(s).length}))
const evidence=new Map(learned.features)
function classify(text,baselineOnly=false){
  const terms=[...new Set(words(text).filter(w=>evidence.has(w)))]
  const cues=words(text).filter(w=>vocab.has(w))
  if(!cues.length&&(baselineOnly||!terms.length))return {label:'Uncertain',signals:[],scores:[]}
  const raw=models.map(m=>cues.reduce((a,w)=>a+Math.log(((m.freq.get(w)||0)+1)/(m.size+vocab.size)),0))
  if(!baselineOnly){
    for(const w of terms){
      const c=evidence.get(w)
      const mean=c.reduce((a,b)=>a+b,0)/4
      for(let i=0;i<4;i++)raw[i]+=Math.log((c[i]+1)/(mean+1))
    }
  }
  const weights=raw.map(x=>Math.exp(x-Math.max(...raw)))
  const total=weights.reduce((a,b)=>a+b)
  const scores=models.map((m,i)=>({label:m.label,weight:+(weights[i]/total).toFixed(4)})).sort((a,b)=>b.weight-a.weight)
  const top=models.find(m=>m.label===scores[0].label)
  return {baseline:baselineOnly?undefined:classify(text,true).label,label:scores[0].weight<.4?'Uncertain':top.label,signals:[...new Set([...cues.filter(w=>top.freq.has(w)),...terms.filter(w=>evidence.get(w)[models.indexOf(top)]===Math.max(...evidence.get(w)))])],scores}
}
const stop=new Set(words('a an the and or on at in to from of for is it i my with when after this that as by are was be will can do'))
const concepts=new Map()
for(const group of [
  'login logon signin authentication authenticate', 'crash crashes crashing crashed quits exits terminates',
  'freeze freezes frozen hangs hanging unresponsive stuck', 'slow sluggish latency lag laggy',
  'delete deletes remove removes erase', 'image images picture pictures photo photos',
  'upload uploading uploads', 'download downloading downloads', 'fails failed failure failing broken',
  'password passcode', 'export exporting exports', 'import importing imports', 'app application',
  'duplicate duplicated duplicates repeated', 'docs documentation manual', 'search searching lookup',
  'startup launch launching opening', 'mobile phone smartphone', 'save saving saves',
  'missing disappeared vanishes disappears', 'csv spreadsheet', 'install installation installing',
  'notification notifications alerts', 'settings preferences', 'dark night', 'mode theme',
  'timeout expires expiration', 'reset resetting', 'logout signout logoff'
]){
 const list=group.split(' ')
 for(const w of list)concepts.set(w,list[0])
}
const noise=new Set(['please','does','do','it','my','i','app','can','me','when','during','while','trying','try','after','every','keeps','unexpectedly'])
function features(text){
 const tokens=words(text.toLowerCase().replace(/\b(log|sign)(?:ing)?[ -]?(in|out)\b/g,'$1$2')).filter(w=>!stop.has(w)&&!noise.has(w))
 const concept=counts(tokens.map(w=>concepts.get(w)||w))
 const latent=new Float64Array(64)
 for(const [w,n] of counts(tokens)){
  if(!Object.hasOwn(semantic,w))continue
  const vec=semantic[w],weight=vec[0]*(1+Math.log(n))
  for(let k=0;k<64;k++)latent[k]+=vec[k+1]*weight
 }
 return {concept,latent,norm:Math.hypot(...latent)}
}
function meaning(a,b){
 const common=[...a.concept.keys()].filter(w=>b.concept.has(w))
 const dot=common.reduce((s,k)=>s+a.concept.get(k)*b.concept.get(k),0)
 const overlap=dot/(Math.hypot(...a.concept.values())*Math.hypot(...b.concept.values())||1)
 const lsa=Math.max(0,Math.min(1,a.latent.reduce((s,x,i)=>s+x*b.latent[i],0)/(a.norm*b.norm||1)))
 return {concepts:common,semantic:+Math.max(overlap,.65*lsa+.35*overlap).toFixed(4)}
}
function vectorize(text){
  const vector=counts(words(text).filter(w=>!stop.has(w)).map(w=>w==='crashes'?'crash':w))
  const grams=new Set()
  for(const term of vector.keys()){
    if(term.length<4)continue
    const token='^'+term+'$'
    for(let i=0;i+2<token.length;i++)grams.add(token.slice(i,i+3))
  }
  return {grams,vector,norm:Math.hypot(...vector.values()),features:features(text)}
}
// Downweight terms repeated across this queue, without training on visitor data.
function weightTerms(vectors){
  const df=new Map()
  for(const {vector} of vectors)for(const w of vector.keys())df.set(w,(df.get(w)||0)+1)
  for(const v of vectors){
    v.weighted=new Map([...v.vector].map(([w,n])=>[w,n*(1+Math.log((vectors.length+1)/(df.get(w)+1)))]))
    v.length=Math.hypot(...v.weighted.values())
  }
  return vectors
}
function compare(a,b){
  const shared=[...b.vector.keys()].filter(w=>a.vector.has(w))
  const dot=shared.reduce((sum,w)=>sum+a.vector.get(w)*b.vector.get(w),0)
  const lexical=+(dot/(a.norm*b.norm||1)).toFixed(4)
  const detail=meaning(a.features,b.features)
  // Character overlap keeps related identifiers and inflected words discoverable.
  let common=0
  for(const g of a.grams)if(b.grams.has(g))common++
  const spelling=+(common/(Math.sqrt(a.grams.size*b.grams.size)||1)).toFixed(4)
  const weighted=shared.reduce((sum,w)=>sum+a.weighted.get(w)*b.weighted.get(w),0)/(a.length*b.length||1)
  const grounded=detail.concepts.length?detail.semantic:.25*detail.semantic
  const similarity=lexical===1?1:Math.min(1,+(.55*weighted+.25*spelling+.2*grounded).toFixed(4))
  // Keep strong paraphrases discoverable even when they have no exact words.
  const paraphrase=detail.concepts.length>=2&&detail.semantic>=.7?detail.semantic:0
  return {similarity:Math.max(similarity,paraphrase),lexical,spelling,weighted:+weighted.toFixed(4),...detail,shared}
}
function similar(text,candidates){
  const [origin,...vectors]=weightTerms([text,...candidates].map(vectorize))
  return candidates.map((text,index)=>({index,text,...compare(origin,vectors[index])}))
    .sort((a,b)=>b.similarity-a.similarity)
}
// Encode each issue once and inspect each unordered pair once. No persistence.
function scan(titles){
  const vectors=weightTerms(titles.map(vectorize))
  const issues=titles.map((text,index)=>{
    const {label,priority,reasons,uncertain}=review(text)
    return {index,label,priority,reasons,uncertain}
  })
  const pairs=[]
  for(let i=0;i<titles.length;i++){
    for(let j=i+1;j<titles.length;j++){
      const m=compare(vectors[i],vectors[j])
      if(m.similarity>0)pairs.push({i,j,similarity:m.similarity,lexical:m.lexical,semantic:m.semantic,spelling:m.spelling,concepts:m.concepts.slice(0,6)})
    }
  }
  pairs.sort((a,b)=>b.similarity-a.similarity)
  return {issues,pairs:pairs.slice(0,50),compared:titles.length*(titles.length-1)/2}
}
const json=(data,status=200)=>Response.json(data,{status,headers:{'cache-control':'no-store'}})
const error=(message,status)=>json({error:message},status)
const valid=s=>typeof s==='string'&&s.trim()&&s.length<=4000
const cache=new Map()
async function github(url,headers,signal){
  for(let attempt=0;attempt<2;attempt++){
    const response=await fetch(url,{headers,signal,redirect:'manual'})
    if(attempt||![502,503,504].includes(response.status)||response.headers.has('retry-after'))return response
    await response.body?.cancel()
    await new Promise(resolve=>setTimeout(resolve,150))
    signal.throwIfAborted()
  }
}
async function repositoryIssues(repo,token,versioned){
  const key=String(versioned)+repo
  if(!repo || !/^[a-z0-9][a-z0-9-]{0,38}\/[a-z0-9_.-]{1,100}$/i.test(repo)||/\/\.{1,2}$/.test(repo))return error('Enter a public repository as owner/name.',422)
  if(!token&&cache.get(key)?.until>Date.now())return json(cache.get(key).value)
  try{
    const signal=AbortSignal.timeout(8000)
    const headers={Accept:'application/vnd.github+json','User-Agent':'TriageFinch-triage',...(token?{Authorization:'Bearer '+token}:{})}
    const url='https://api.github.com/repos/'+repo
    if(token){
      const meta=await github(url,headers,signal)
      if([403,429].includes(meta.status))return error('GitHub limited requests.',429)
      if(!meta.ok||(await meta.json()).private!==false)return error('Public repository unavailable.',404)
    }
    const response=await github(url+'/issues?state=open&per_page=50',headers,signal)
    if(response.status===404)return error('Public repository not found.',404)
    if([403,429].includes(response.status))return error('GitHub limited requests. Paste titles manually or retry later.',429)
    if(!response.ok)return error('GitHub returned HTTP '+response.status+'.',502)
    const rows=await response.json()
    const issues=rows.filter(r=>!r.pull_request&&valid(r.title)&&Number.isInteger(r.number)).map(r=>({
      number:r.number,title:r.title.replace(/[\r\n]+/g,' ').trim(),label:versioned?review(r.title).label:classify(r.title).label
    }))
    const value={repository:repo,issues}
    if(!token){
      if(cache.size>=32)cache.delete(cache.keys().next().value)
      cache.set(key,{until:Date.now()+60000,value})
    }
    return json(value)
  }catch(e){
    if(['AbortError','TimeoutError'].includes(e.name))return error('GitHub timed out. Retry later.',504)
    return error('GitHub unavailable. Paste titles manually or retry later.',502)
  }
}
return {async fetch(request,env={}){
  let res
  try{res=await route(request,env)}catch{res=error('Service temporarily unavailable.',503)}
  if(request.headers.has('x-issuelens'))res.headers.set('Deprecation','@1797811200')
  res.headers.set('X-Content-Type-Options','nosniff')
  res.headers.set('Referrer-Policy','no-referrer')
  res.headers.set('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self' https://api.github.com; frame-ancestors 'none'; object-src 'none'; base-uri 'none'")
  return res
}}
async function route(request,env){
  const original=new URL(request.url).pathname
  const versioned=original.startsWith('/api/v1/')
  const path=versioned?original.replace('/api/v1/','/api/'):original
  if(path==='/api/session'||path==='/api/history')return accountRoute(request,env,path)
  if(request.method==='GET'){
    if(path==='/')return new Response(page,{headers:{'content-type':'text/html;charset=utf-8'}})
    if(path==='/app.js')return new Response(client,{headers:{'content-type':'text/javascript;charset=utf-8'}})
    if(path==='/finch.svg')return new Response(finch,{headers:{'content-type':'image/svg+xml'}})
    if(path==='/style.css')return new Response(css,{headers:{'content-type':'text/css;charset=utf-8'}})
    if(path==='/api/model')return json({...report,release:'7.0',transferRanking,intent:evaluation,retrieval,legacy:{source:learned.sources.join(', '),evaluationSource:'pandas-dev/pandas',training:learned.train,evaluation:learned.test,baselineCorrect:learned.correct[0],correct:learned.correct[1],terms:evidence.size}})
    if(path==='/api/issues')return repositoryIssues(new URL(request.url).searchParams.get('repo'),env.GITHUB_TOKEN,versioned)
    if(path==='/health')return json({status:'ok'})
  }
  if(!['/api/scan','/api/classify','/api/similar','/api/triage','/api/review'].includes(path))return error('Unknown route',404)
  if(request.method!=='POST')return error('Use POST',405)
  if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')return error('Expected application/json',415)
  const data=await bodyJSON(request)
  if(data instanceof Response)return data
  if(path==='/api/scan'){
    const titles=data?.titles
    if(!Array.isArray(titles)||!titles.length||titles.length>50||!titles.every(t=>valid(t)&&t.length<=512))
      return error('Send 1–50 nonblank titles of up to 512 characters.',422)
    return json(scan(titles))
  }
  if(!valid(data?.text))return error('Enter 1–4000 characters of issue text.',422)
  const {text,candidates=[]}=data
  if(path==='/api/review')return json(review(text))
  if(path==='/api/classify')return json(versioned?review(text):classify(text))
  if(!Array.isArray(candidates)||candidates.length>50||!candidates.every(valid)||(path==='/api/similar'&&!candidates.length))return error('Provide up to 50 nonblank candidates, each at most 4000 characters. Similarity requires at least one.',422)
  const matches=similar(text,candidates)
  if(path==='/api/similar')return json({matches})
  const opinion=review(text)
  return json(versioned?{...opinion,matches}:{...classify(text),review:opinion,matches})
}

async function bodyJSON(request){
  const length=request.headers.get('content-length')
  if(length!==null&&!/^\d+$/.test(length))return error('Invalid length.',400)
  if(Number(length)>65536)return error('Limit is 64 KiB',413)
  let data
  try{
    const reader=request.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true})
    let body='',size=0
    while(true){
      const {value,done}=await reader.read()
      if(done)break
      size+=value.length
      if(size>65536){void reader.cancel();return error('Limit is 64 KiB',413)}
      body+=decoder.decode(value,{stream:true})
    }
    data=JSON.parse(body+decoder.decode())
  }catch{return error('Invalid JSON',400)}
  return data
}
async function accountRoute(request,env,path){
  const owner=env.LOCAL_NODE?env.localOwner:request.headers.get('oai-authenticated-user-id')
  const db=env.DB
  if(path==='/api/session')return json({signedIn:Boolean(owner),hosted:!env.LOCAL_NODE,storage:owner&&db?'account':'browser'})
  if(!owner)return error('Sign in to access saved reviews.',401)
  if(!db)return error('Account storage unavailable.',503)
  if(request.method==='GET'){
    const rows=await db.prepare('SELECT payload FROM reviews WHERE owner=? ORDER BY id DESC LIMIT 100').bind(owner).all()
    return json({rows:rows.results.map(r=>JSON.parse(r.payload))})
  }
  if(request.method!=='POST')return error('Use GET or POST.',405)
  const legacyAllowed=!env.STRICT_REVIEW_HEADERS&&!new URL(request.url).pathname.startsWith('/api/v1/')
  const marker=request.headers.get('x-triagefinch')??(legacyAllowed&&request.headers.get('x-issuelens'))
  if(marker!=='review'||request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')return error('Missing review headers.',403)
  const data=await bodyJSON(request)
  if(data instanceof Response)return data
  if(data?.operation==='clear'){
    await db.prepare('DELETE FROM reviews WHERE owner=?').bind(owner).run()
    return json({cleared:true})
  }
  const labels=[...nb.labels,'Uncertain']
  if(!valid(data?.title)||!labels.includes(data.label)||!labels.includes(data.suggested)||!valid(data.repo)||data.repo.length>160||!Number.isSafeInteger(data.number)||data.number<1)return error('Invalid review.',422)
  const {title,label,suggested,repo,number}=data
  const row={title,label,suggested,repo,number,date:new Date().toISOString()}
  await db.batch([
    db.prepare('INSERT INTO reviews (owner,payload) VALUES (?,?)').bind(owner,JSON.stringify(row)),
    db.prepare('DELETE FROM reviews WHERE owner=? AND id NOT IN (SELECT id FROM reviews WHERE owner=? ORDER BY id DESC LIMIT 100)').bind(owner,owner)
  ])
  return json({row},201)
}
}
