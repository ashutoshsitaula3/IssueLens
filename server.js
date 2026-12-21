import {connect} from './database.js'
import {timingSafeEqual} from 'node:crypto'
import http from 'node:http'
import app from './worker/index.js'
const host=process.env.HOST || '127.0.0.1'
const port = Number(process.env.PORT || 3000)
const DB=connect(process.env.DATABASE_PATH||'reviews.sqlite')
function localIdentity(req){
 const key=process.env.TRIAGEFINCH_LOCAL_TOKEN??process.env.ISSUELENS_LOCAL_TOKEN
 if(!key||key.length<32)return null
 const received=Buffer.from(req.headers.authorization||'')
 const expected=Buffer.from('Bearer '+key)
 return received.length===expected.length&&timingSafeEqual(received,expected)?'local':null
}
http.createServer(async (req,res)=>{
  try {
    const init={method:req.method,headers:req.headers}
    if(!['GET','HEAD'].includes(req.method)) Object.assign(init,{body:req,duplex:'half'})
    const result=await app.fetch(new Request('http://localhost'+req.url,init),{LOCAL_NODE:true,DB,localOwner:localIdentity(req),GITHUB_TOKEN:host==='127.0.0.1'?process.env.GITHUB_TOKEN:undefined})
    res.writeHead(result.status,Object.fromEntries(result.headers))
    res.end(Buffer.from(await result.arrayBuffer()))
  } catch {
    res.writeHead(400).end()
  }
}).listen(port,host,()=>console.log('TriageFinch on port '+port))
