import {readFileSync} from 'node:fs'
import app from '../worker/index.js'

export async function suggest(title){
 const res=await app.fetch(new Request('https://local/api/review',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({text:title})}))
 if(!res.ok)throw Error('Invalid issue title')
 const review=await res.json()
 return 'triage: '+(review.uncertain?'needs review':review.label.toLowerCase())
}

export async function applyLabel(repo,number,label,token,send=fetch){
 if(!/^[\w.-]+\/[\w.-]+$/.test(repo)||!Number.isSafeInteger(number)||number<1||!token)throw Error('Invalid event')
 const post=(path,body)=>send('https://api.github.com/repos/'+repo+path,{
  method:'POST',redirect:'error',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',Accept:'application/vnd.github+json'},body:JSON.stringify(body)
 })
 const create=await post('/labels',{name:label,color:'BCE8D7',description:'TriageFinch suggestion for maintainer review'})
 if(!create.ok&&create.status!==422)throw Error('Cannot create label: '+create.status)
 const add=await post('/issues/'+number+'/labels',{labels:[label]})
 if(!add.ok)throw Error('Cannot attach suggestion: '+add.status)
}

if(process.env.GITHUB_EVENT_NAME==='issues'&&process.env.TRIAGEFINCH_APPLY==='yes'){
 const event=JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'))
 if(event.action==='opened'&&!event.issue.pull_request&&event.repository.full_name===process.env.GITHUB_REPOSITORY){
  const label=await suggest(event.issue.title)
  await applyLabel(event.repository.full_name,event.issue.number,label,process.env.GITHUB_TOKEN)
  console.log('Applied',label)
 }
}
