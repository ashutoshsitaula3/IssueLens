import transferRanking from '../ml/transfer-ranking.json' with {type:'json'}
import {createService} from './runtime.js'
import learned from '../ml/legacy-v3.json' with {type:'json'}
import retrieval from '../ml/retrieval.json' with {type:'json'}
import evaluation from '../ml/intent-results.json' with {type:'json'}
import intent from '../ml/intent-v6.json' with {type:'json'}
import semantic from '../ml/semantic-v5.json' with {type:'json'}
import nb from '../ml/nb-v4.json' with {type:'json'}
import logistic from '../ml/logistic-v4.json' with {type:'json'}
import report from '../ml/report.json' with {type:'json'}
import {readFileSync} from 'node:fs'
const readAsset=file=>readFileSync(new URL('../web/'+file,import.meta.url),'utf8')
const finch=readAsset('finch.svg')
const page=readAsset('index.html'),css=readAsset('style.css'),client=readAsset('app.js')
export default createService({transferRanking,retrieval,evaluation,intent,semantic,nb,logistic,report,learned,finch,page,css,client})
