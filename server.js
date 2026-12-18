import http from 'node:http'
import app from './worker/index.js'
const port = Number(process.env.PORT || 3000)
http.createServer(async (req,res)=>{
  try {
    const init={method:req.method,headers:req.headers}
    if(!['GET','HEAD'].includes(req.method)) Object.assign(init,{body:req,duplex:'half'})
    const result=await app.fetch(new Request('http://localhost'+req.url,init))
    res.writeHead(result.status,Object.fromEntries(result.headers))
    res.end(Buffer.from(await result.arrayBuffer()))
  } catch {
    res.writeHead(400).end()
  }
}).listen(port,process.env.HOST || '127.0.0.1',()=>console.log('IssueLens on port '+port))
