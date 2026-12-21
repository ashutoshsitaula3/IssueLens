import {readFileSync,writeFileSync} from 'node:fs'
const read=path=>readFileSync(path,'utf8')
const inputs={retrieval:'ml/retrieval.json',evaluation:'ml/intent-results.json',intent:'ml/intent-v6.json',finch:'web/finch.svg',semantic:'ml/semantic-v5.json',nb:'ml/nb-v4.json',logistic:'ml/logistic-v4.json',report:'ml/report.json',page:'web/index.html',css:'web/style.css',client:'web/app.js'}
const header=Object.entries(inputs).map(([name,path])=>'const '+name+'='+JSON.stringify(path.endsWith('.json')?JSON.parse(read(path)):read(path))+';').join('\n')
const source=read('worker/index.js')
writeFileSync('dist/server/index.js',header+'\n'+source.slice(source.indexOf('// Match the offline')))
