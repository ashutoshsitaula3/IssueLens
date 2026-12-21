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
const learned={"sources":["pandas-dev/pandas","microsoft/TypeScript","cli/cli","fastapi/typer"],"train":1080,"test":80,"features":[["between",[5,2,4,1]],["numpy",[6,4,1,5]],["pyarrow",[18,2,3,5]],["timedelta",[6,0,3,1]],["dtypes",[6,1,1,1]],["period",[3,0,0,2]],["timestamp",[4,0,2,0]],["freq",[1,0,1,2]],["datetime",[10,6,5,4]],["unexpected",[7,0,0,6]],["change",[2,4,2,1]],["precision",[2,1,0,1]],["support",[4,29,5,7]],["requires",[2,0,0,0]],["tzdata",[2,0,2,0]],["package",[2,4,0,3]],["keyerror",[3,0,0,0]],["mixed",[4,0,0,0]],["unit",[2,0,0,0]],["slice",[2,2,1,0]],["where",[4,1,3,0]],["incorrectly",[4,1,2,0]],["float",[13,1,0,3]],["nan",[12,1,1,3]],["inconsistency",[4,0,1,3]],["bool",[4,0,0,1]],["list",[12,10,8,2]],["only",[5,4,1,1]],["can",[7,2,4,8]],["while",[2,1,0,1]],["reading",[4,2,1,1]],["values",[13,8,9,5]],["more",[1,5,4,1]],["files",[5,2,1,11]],["validation",[2,0,0,1]],["merge",[5,3,1,0]],["arguments",[3,1,4,5]],["left",[3,1,0,0]],["right",[4,1,0,0]],["improvement",[1,0,3,0]],["bug",[4,2,1,2]],["api",[3,5,8,1]],["json",[4,9,2,5]],["non",[8,3,3,3]],["nano",[2,1,0,0]],["timedeltaindex",[2,0,0,0]],["deprecation",[2,0,2,0]],["option",[4,8,6,14]],["context",[4,1,0,4]],["have",[5,0,2,6]],["incorrect",[6,2,5,2]],["not",[40,10,34,39]],["write",[3,0,4,2]],["trying",[3,0,0,0]],["add",[4,43,24,3]],["object",[9,6,2,11]],["but",[12,1,10,5]],["loc",[7,2,1,1]],["row",[4,2,1,3]],["fails",[15,5,3,7]],["string",[11,8,2,7]],["indexing",[2,0,2,0]],["negative",[2,0,0,0]],["after",[6,1,1,2]],["str",[7,1,5,3]],["split",[2,3,0,2]],["inconsistent",[9,1,4,4]],["behavior",[6,0,3,5]],["latest",[3,1,0,0]],["implementation",[2,1,0,2]],["different",[4,1,2,5]],["units",[2,0,0,0]],["typeerror",[4,0,1,5]],["subclasses",[2,0,0,0]],["ndarray",[2,0,0,2]],["comparison",[2,0,0,1]],["accept",[1,3,2,0]],["equal",[4,3,0,0]],["labels",[2,1,0,0]],["inconsistently",[2,0,0,0]],["reorders",[2,0,0,0]],["multiindex",[5,2,5,0]],["wrong",[4,0,4,4]],["results",[6,2,3,2]],["rolling",[5,0,1,3]],["arrow",[2,2,0,0]],["reduction",[2,0,0,0]],["returns",[6,1,6,4]],["instead",[8,2,0,4]],["new",[7,2,3,4]],["doesn",[6,0,4,10]],["nat",[2,0,1,0]],["columns",[9,10,2,5]],["cannot",[6,0,4,9]],["some",[3,1,0,3]],["unix",[2,0,0,0]],["undefined",[4,0,0,1]],["symbol",[3,0,0,0]],["building",[1,0,2,0]],["custom",[2,3,1,4]],["installation",[1,0,4,0]],["array",[4,1,2,2]],["works",[2,1,0,3]],["contains",[2,0,2,3]],["strings",[6,1,1,3]],["number",[2,4,1,1]],["preserve",[2,0,0,0]],["case",[3,2,0,1]],["type",[22,21,5,25]],["return",[8,4,4,2]],["expected",[1,0,0,2]],["normalize",[2,0,1,0]],["has",[8,1,5,8]],["accepts",[1,0,4,1]],["combinations",[2,0,0,0]],["max",[3,0,1,0]],["column",[10,7,3,8]],["none",[1,0,2,4]],["sql",[2,6,1,4]],["server",[2,1,0,1]],["table",[1,2,4,1]],["raises",[4,1,0,0]],["item",[2,0,1,1]],["converts",[2,0,0,0]],["objects",[5,1,3,2]],["concat",[3,1,0,0]],["empty",[4,1,0,2]],["dtype",[18,6,8,3]],["windows",[2,0,4,0]],["crash",[2,0,0,1]],["time",[5,0,0,2]],["dst",[2,0,0,0]],["over",[3,0,1,1]],["scalar",[1,0,2,1]],["level",[2,2,0,0]],["parquet",[3,5,1,2]],["passing",[2,0,2,1]],["remote",[2,2,1,0]],["function",[6,12,3,8]],["even",[4,1,2,0]],["deprecated",[3,0,2,2]],["produces",[3,1,0,1]],["invalid",[4,0,2,0]],["int",[6,2,3,3]],["false",[5,4,2,6]],["numeric",[5,0,3,0]],["null",[1,3,0,2]],["entry",[1,0,2,0]],["handle",[3,0,1,1]],["well",[1,2,0,0]],["sort",[4,0,0,0]],["positive",[3,0,0,0]],["chainedassignmenterror",[2,0,0,0]],["mask",[3,0,1,0]],["arrowdtype",[2,2,0,0]],["value",[4,4,7,10]],["drops",[2,0,1,1]],["rows",[1,4,3,3]],["orient",[1,2,0,0]],["boolean",[1,0,0,4]],["operations",[2,3,0,2]],["large",[5,1,0,5]],["file",[5,3,4,11]],["skipping",[2,0,0,0]],["double",[1,1,0,3]],["ignores",[3,0,0,1]],["calling",[2,0,0,1]],["key",[5,3,1,1]],["main",[2,1,0,1]],["branch",[4,4,4,1]],["assignment",[3,0,1,1]],["dictionary",[2,1,0,0]],["check",[1,5,1,0]],["certain",[3,1,0,1]],["default",[3,10,6,6]],["optional",[2,5,1,4]],["preservation",[0,2,0,0]],["via",[2,3,0,1]],["metadata",[0,3,1,0]],["should",[4,20,4,0]],["typed",[2,2,0,1]],["prefix",[0,3,1,0]],["auto",[1,3,1,4]],["parameters",[2,6,0,1]],["argument",[1,6,6,7]],["update",[2,3,8,0]],["testing",[2,1,0,2]],["assert",[3,4,0,1]],["frame",[1,5,0,2]],["message",[1,5,2,2]],["arithmetic",[0,2,0,0]],["make",[0,9,2,2]],["format",[0,2,2,7]],["improve",[0,2,9,0]],["integer",[3,1,0,1]],["counts",[0,3,0,0]],["same",[6,2,1,1]],["latex",[0,1,0,2]],["method",[1,9,6,5]],["multi",[1,6,0,2]],["header",[0,2,0,2]],["engine",[3,3,0,1]],["kwargs",[2,3,1,0]],["adding",[2,6,2,3]],["end",[0,2,0,2]],["output",[1,5,1,5]],["describe",[0,3,0,0]],["sorting",[0,4,0,0]],["library",[0,1,1,3]],["compression",[1,2,0,0]],["zstd",[0,2,0,0]],["tolerance",[1,1,2,0]],["interface",[1,2,0,2]],["equivalent",[0,2,0,1]],["date",[1,1,5,3]],["performance",[0,2,1,2]],["appending",[0,1,0,2]],["extension",[0,2,0,0]],["git",[1,3,5,0]],["like",[2,6,3,6]],["control",[0,2,0,0]],["consistent",[0,2,0,2]],["name",[7,11,4,4]],["property",[4,2,0,1]],["remove",[1,11,3,0]],["side",[0,2,0,0]],["printing",[0,1,0,2]],["floats",[1,2,0,0]],["such",[0,1,1,2]],["they",[0,2,1,3]],["information",[2,1,5,1]],["subclass",[0,2,1,0]],["deep",[0,2,0,1]],["rename",[0,3,0,1]],["top",[0,2,0,0]],["mode",[0,3,3,2]],["messages",[0,2,1,1]],["missing",[5,4,12,7]],["out",[1,2,4,1]],["options",[0,2,1,9]],["line",[3,4,0,2]],["callback",[0,1,0,4]],["per",[0,2,1,1]],["cells",[0,2,0,0]],["head",[0,2,1,0]],["fields",[2,1,0,2]],["callable",[0,2,0,1]],["sep",[0,2,0,0]],["shift",[0,1,2,0]],["hint",[1,2,2,0]],["compatibility",[0,2,0,1]],["proposal",[0,5,1,1]],["quick",[3,2,0,1]],["diagnostics",[0,2,0,0]],["behaviour",[1,1,4,3]],["ignore",[1,4,0,0]],["trusted",[0,2,0,0]],["append",[0,2,1,1]],["create",[1,7,5,5]],["types",[6,9,3,10]],["allow",[1,16,2,1]],["text",[0,2,1,1]],["implement",[0,2,0,0]],["ability",[0,2,0,0]],["levels",[0,1,3,0]],["expand",[0,2,1,1]],["set",[1,5,1,6]],["axis",[3,2,4,1]],["mapper",[0,2,0,0]],["forward",[0,2,0,0]],["access",[2,2,1,0]],["backed",[0,1,0,2]],["map",[0,3,2,1]],["automatic",[0,2,0,0]],["feature",[0,2,1,2]],["request",[1,3,1,0]],["exists",[0,2,0,1]],["prompt",[0,1,0,2]],["bring",[0,2,0,0]],["any",[4,1,1,4]],["valid",[2,3,0,0]],["itself",[0,0,2,0]],["storage",[0,0,3,0]],["docs",[1,0,21,0]],["expression",[2,0,1,0]],["examples",[0,0,5,0]],["sum",[0,0,2,5]],["don",[2,0,3,2]],["reindex",[0,0,2,0]],["sequence",[0,0,3,0]],["runtime",[0,2,1,0]],["backend",[0,1,2,1]],["could",[0,0,3,1]],["use",[1,4,5,12]],["find",[1,0,3,4]],["release",[1,1,7,1]],["explain",[0,0,3,0]],["how",[0,1,4,32]],["other",[0,0,3,2]],["documented",[0,0,7,0]],["small",[0,0,2,0]],["mistake",[0,0,2,0]],["class",[4,1,1,6]],["also",[0,1,3,0]],["documentation",[0,1,24,2]],["invert",[0,0,2,0]],["doc",[0,0,9,0]],["docstrings",[0,0,4,0]],["install",[2,0,4,3]],["hdf",[0,0,2,1]],["clarify",[0,0,9,0]],["failed",[0,0,1,3]],["build",[1,1,7,7]],["alias",[0,0,3,0]],["confusing",[0,0,2,0]],["note",[0,0,5,0]],["setup",[1,0,2,0]],["contributing",[0,0,3,0]],["enum",[1,1,2,4]],["which",[0,0,2,2]],["documents",[0,0,3,0]],["usage",[0,0,7,1]],["constructor",[3,0,1,2]],["astype",[0,1,2,1]],["core",[0,0,2,2]],["lines",[0,1,3,3]],["sphinx",[0,0,4,0]],["parallel",[0,0,3,0]],["html",[3,3,5,1]],["code",[4,5,9,0]],["provided",[0,1,3,1]],["used",[0,1,3,3]],["docstring",[0,0,7,1]],["repo",[3,5,9,1]],["section",[0,0,3,0]],["readme",[0,0,6,0]],["fix",[0,1,4,1]],["changes",[2,0,2,2]],["says",[0,1,2,0]],["link",[0,1,7,0]],["issues",[4,0,2,0]],["specified",[1,2,1,0]],["dark",[0,0,2,0]],["navigation",[0,0,2,0]],["typo",[1,0,2,0]],["within",[0,0,2,4]],["self",[5,0,1,1]],["https",[3,4,1,0]],["pydata",[0,0,2,0]],["org",[0,0,2,0]],["work",[3,1,3,10]],["join",[2,1,1,0]],["dev",[0,0,2,1]],["community",[0,0,3,0]],["broken",[2,0,5,2]],["setitem",[1,0,2,0]],["warn",[0,2,1,0]],["about",[1,2,5,1]],["apply",[2,0,2,4]],["description",[1,0,9,0]],["take",[0,1,3,0]],["limit",[1,2,3,0]],["dropdown",[0,0,2,0]],["working",[1,0,1,4]],["cheat",[0,0,2,0]],["shows",[2,0,1,1]],["extensions",[1,0,2,1]],["fill",[0,1,2,0]],["just",[0,1,2,0]],["many",[0,0,2,1]],["getting",[0,0,2,0]],["started",[0,0,2,0]],["enh",[0,1,2,0]],["see",[0,0,2,1]],["param",[0,0,2,0]],["misleading",[0,0,4,1]],["clarification",[0,0,2,0]],["guide",[0,0,3,0]],["page",[0,1,6,1]],["extra",[0,0,2,0]],["tables",[1,0,2,0]],["skipna",[0,0,0,2]],["reuse",[0,0,0,2]],["group",[1,0,0,3]],["due",[4,1,1,4]],["possible",[0,1,1,4]],["depending",[0,0,0,2]],["writing",[0,2,0,1]],["multiple",[3,5,3,9]],["single",[3,2,0,3]],["import",[6,7,0,11]],["longer",[1,0,0,3]],["always",[0,1,2,1]],["specific",[1,0,0,2]],["why",[0,0,1,9]],["character",[0,0,0,2]],["input",[1,2,3,5]],["what",[0,0,3,2]],["design",[0,0,0,2]],["decision",[0,0,0,2]],["present",[0,4,0,1]],["one",[1,0,1,3]],["unique",[2,1,0,2]],["weird",[0,0,0,2]],["field",[1,2,0,2]],["futurewarning",[0,0,1,2]],["will",[0,0,2,4]],["become",[1,0,0,2]],["required",[0,0,1,6]],["dependency",[0,0,2,3]],["checking",[0,1,0,2]],["converted",[0,0,0,2]],["feedback",[0,0,2,1]],["seem",[0,0,0,2]],["importing",[1,0,0,2]],["process",[0,0,1,2]],["adds",[0,0,0,2]],["into",[0,2,1,7]],["stack",[2,0,0,1]],["roadmap",[0,0,0,2]],["combine",[0,2,0,2]],["installing",[0,0,0,3]],["display",[0,0,2,4]],["dayfirst",[0,0,0,2]],["aws",[0,0,1,2]],["hash",[1,0,2,1]],["convert",[6,0,0,4]],["way",[0,2,0,8]],["future",[2,0,0,1]],["get",[1,2,0,6]],["style",[1,0,0,3]],["modulenotfounderror",[0,0,0,2]],["module",[0,7,0,10]],["named",[0,1,0,2]],["valueerror",[2,0,0,1]],["size",[1,0,1,2]],["sample",[1,2,0,1]],["cast",[2,1,0,2]],["start",[1,1,0,2]],["being",[0,1,1,2]],["unable",[2,0,1,3]],["static",[4,0,0,0]],["generic",[9,2,0,3]],["mapped",[2,0,0,0]],["sibu",[2,0,0,0]],["elless",[2,0,0,0]],["jsdoc",[5,2,0,1]],["causes",[4,2,0,1]],["failing",[2,0,0,0]],["sometimes",[2,0,0,1]],["edit",[3,1,2,0]],["inline",[1,3,0,1]],["exported",[2,0,0,0]],["properties",[6,2,0,2]],["comments",[2,4,2,0]],["project",[3,1,0,4]],["items",[2,1,0,0]],["github",[3,5,4,0]],["com",[4,6,1,0]],["computed",[2,0,0,0]],["script",[1,0,2,1]],["before",[2,0,0,0]],["declaration",[2,0,0,4]],["show",[2,3,1,4]],["overload",[2,0,0,0]],["template",[3,0,0,0]],["tags",[2,0,1,0]],["clone",[2,1,2,0]],["macos",[3,0,1,0]],["forks",[2,0,0,0]],["repositories",[2,1,0,0]],["match",[2,2,2,0]],["await",[2,0,0,1]],["intellisense",[2,1,0,2]],["did",[4,0,0,0]],["mean",[1,0,2,0]],["shouldn",[2,2,0,1]],["report",[3,1,0,0]],["flag",[1,3,4,2]],["tuple",[3,0,0,1]],["pattern",[1,0,2,1]],["export",[2,2,0,4]],["wildcard",[2,0,0,0]],["recursive",[2,0,0,0]],["through",[2,0,1,0]],["exporting",[2,0,0,0]],["state",[2,0,0,0]],["search",[4,3,4,1]],["current",[1,3,0,2]],["declarations",[3,0,0,0]],["merged",[2,0,0,0]],["resolution",[1,3,0,3]],["typeof",[2,0,0,0]],["references",[1,0,2,2]],["there",[1,2,2,8]],["fork",[2,0,2,0]],["info",[3,0,1,1]],["verbosity",[2,0,0,0]],["partial",[2,0,0,1]],["outer",[2,0,0,0]],["erroneously",[2,0,0,0]],["chained",[2,0,0,1]],["condition",[2,0,0,0]],["throws",[3,0,1,0]],["dynamic",[1,0,0,3]],["literals",[2,0,0,0]],["private",[2,0,1,0]],["expect",[2,1,0,0]],["correctly",[2,0,1,3]],["reviewer",[2,0,0,0]],["assignee",[2,0,0,0]],["need",[1,0,0,3]],["loop",[1,0,1,2]],["back",[2,2,0,0]],["agent",[2,1,0,0]],["task",[2,0,0,0]],["division",[2,0,0,0]],["inference",[2,5,0,4]],["inplace",[2,0,0,0]],["args",[1,0,0,3]],["cause",[1,3,0,1]],["mismatching",[2,0,0,0]],["result",[4,0,0,3]],["action",[2,0,0,0]],["interval",[1,0,1,2]],["leads",[2,0,1,1]],["infinite",[2,0,0,0]],["recursion",[2,0,0,0]],["conditional",[4,0,0,0]],["jsx",[1,2,0,0]],["syntax",[2,0,0,2]],["place",[1,0,2,0]],["ghost",[2,0,0,0]],["triggered",[2,0,0,1]],["help",[1,0,11,7]],["inferred",[1,0,0,2]],["breaks",[2,0,0,0]],["lib",[1,2,0,3]],["break",[3,0,0,0]],["never",[1,1,0,2]],["checks",[1,1,3,0]],["directory",[1,2,0,0]],["imports",[2,6,0,4]],["automatically",[2,0,0,0]],["readonly",[2,0,0,0]],["position",[1,1,0,2]],["inherits",[2,0,0,0]],["base",[2,2,0,0]],["browse",[1,3,4,0]],["triggers",[2,0,0,0]],["parsing",[3,1,0,3]],["compiler",[1,3,0,1]],["node",[2,2,0,5]],["pass",[1,0,0,2]],["may",[2,0,0,0]],["attribute",[1,0,0,4]],["exports",[1,2,0,0]],["status",[1,3,0,0]],["pull",[1,3,0,0]],["checkout",[2,2,0,0]],["auth",[1,2,5,0]],["http",[1,0,3,0]],["config",[1,0,4,0]],["dates",[2,0,1,0]],["actions",[2,2,1,0]],["modules",[1,1,0,2]],["linux",[2,0,2,0]],["runner",[2,0,0,1]],["run",[1,2,4,2]],["gmail",[1,2,0,0]],["sub",[1,1,0,2]],["esm",[1,1,0,2]],["setting",[1,0,3,1]],["detect",[1,2,0,0]],["two",[1,0,0,2]],["functionality",[0,2,0,0]],["target",[0,3,0,1]],["ecmascript",[0,2,0,0]],["deprecate",[0,6,0,0]],["amd",[0,2,0,0]],["oracle",[0,2,0,0]],["decorator",[0,2,0,0]],["command",[0,3,6,14]],["tsconfig",[0,2,0,3]],["upstream",[0,2,1,0]],["repository",[0,1,2,0]],["extends",[0,2,0,0]],["download",[0,2,0,0]],["secret",[0,2,1,0]],["repeated",[0,1,2,1]],["based",[0,3,1,1]],["sica",[0,2,0,0]],["rap",[0,2,0,0]],["observed",[0,2,0,0]],["cases",[0,3,0,2]],["define",[0,2,0,1]],["narrowing",[0,3,0,1]],["subset",[0,2,0,0]],["typing",[0,2,1,0]],["resolve",[0,1,0,3]],["host",[0,2,2,0]],["consider",[0,2,0,0]],["location",[0,2,0,0]],["token",[0,1,2,0]],["review",[0,3,0,0]],["commands",[0,1,2,7]],["matching",[0,2,0,0]],["owner",[0,2,0,0]],["something",[0,2,0,0]],["comma",[0,2,0,1]],["pick",[0,1,0,3]],["tsserver",[0,2,0,0]],["provide",[0,4,1,1]],["moduleresolution",[0,3,0,0]],["public",[0,3,2,0]],["formatting",[0,1,3,0]],["autocompletion",[0,1,0,3]],["needed",[0,1,3,0]],["paths",[0,1,0,2]],["easy",[0,2,0,0]],["struct",[0,2,0,0]],["definition",[0,2,0,1]],["members",[0,2,0,0]],["repos",[0,1,2,0]],["extend",[0,1,0,2]],["area",[0,2,0,0]],["ffill",[0,2,0,0]],["bfill",[0,2,0,0]],["suggestion",[0,2,0,0]],["commit",[0,1,3,0]],["their",[0,2,0,0]],["showing",[0,1,0,2]],["profile",[0,2,0,0]],["native",[0,1,0,2]],["open",[0,1,0,2]],["instructions",[0,0,5,0]],["listed",[0,0,4,0]],["generate",[0,0,2,0]],["pages",[0,0,3,0]],["seems",[0,0,2,0]],["document",[0,0,16,1]],["codespace",[0,0,2,0]],["selecting",[0,0,2,0]],["example",[0,0,6,1]],["notes",[0,0,2,0]],["failure",[0,0,2,1]],["clear",[0,0,4,0]],["manually",[0,0,2,0]],["web",[0,0,3,0]],["terminal",[0,0,1,2]],["theme",[0,0,2,0]],["manual",[0,0,6,0]],["hosts",[0,0,3,0]],["despite",[0,0,2,1]],["sidebar",[0,0,2,0]],["graphql",[0,0,2,0]],["whatsnew",[0,0,2,0]],["pivot",[0,0,2,0]],["users",[0,0,2,0]],["man",[0,0,2,0]],["exist",[0,0,2,2]],["mention",[0,0,3,0]],["website",[0,0,2,0]],["spaces",[0,0,2,0]],["defined",[0,0,1,2]],["login",[0,0,3,0]],["preview",[0,0,2,0]],["still",[0,0,1,2]],["scopes",[0,0,2,0]],["our",[0,0,2,0]],["better",[0,0,2,2]],["environment",[0,0,3,0]],["subcommand",[0,0,0,3]],["question",[0,0,0,2]],["click",[0,0,0,6]],["narrow",[0,0,0,2]],["dynamically",[0,0,0,2]],["maintained",[0,0,0,2]],["been",[0,0,0,2]],["understanding",[0,0,0,2]],["because",[0,0,0,2]],["monorepo",[0,0,0,3]],["workspace",[0,0,0,2]],["packages",[0,0,0,2]],["considered",[0,0,0,2]],["attributeerror",[0,0,0,2]],["returning",[0,0,0,3]],["err",[0,0,0,2]],["sqlalchemy",[0,0,0,2]],["raising",[0,0,0,2]],["iteration",[0,0,0,3]],["plan",[0,0,0,4]],["must",[0,0,0,2]],["would",[0,0,0,2]],["declared",[0,0,0,2]],["relative",[0,0,0,2]],["globally",[0,0,0,2]]],"correct":[27,52]}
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
async function repositoryIssues(repo,token){
  if(!repo || !/^[a-z0-9][a-z0-9-]{0,38}\/[a-z0-9_.-]{1,100}$/i.test(repo)||/\/\.{1,2}$/.test(repo))return error('Enter a public repository as owner/name.',422)
  if(!token&&cache.get(repo)?.until>Date.now())return json(cache.get(repo).value)
  try{
    if(token){
      const meta=await fetch('https://api.github.com/repos/'+repo,{headers:{Authorization:'Bearer '+token,'User-Agent':'TriageFinch-triage'},redirect:'manual'})
      if(!meta.ok||(await meta.json()).private!==false)return error('Public repository unavailable.',404)
    }
    const response=await fetch('https://api.github.com/repos/'+repo+'/issues?state=open&per_page=50',{
      headers:{Accept:'application/vnd.github+json','User-Agent':'TriageFinch-triage',...(token?{Authorization:'Bearer '+token}:{})},redirect:'manual'
    })
    if(response.status===404)return error('Public repository not found.',404)
    if([403,429].includes(response.status))return error('GitHub limited requests. Paste titles manually or retry later.',429)
    if(!response.ok)return error('GitHub returned HTTP '+response.status+'.',502)
    const rows=await response.json()
    const issues=rows.filter(r=>!r.pull_request&&valid(r.title)&&Number.isInteger(r.number)).map(r=>({
      number:r.number,title:r.title.replace(/[\r\n]+/g,' ').trim(),label:classify(r.title).label
    }))
    const value={repository:repo,issues}
    if(!token){
      if(cache.size>=32)cache.delete(cache.keys().next().value)
      cache.set(repo,{until:Date.now()+60000,value})
    }
    return json(value)
  }catch(e){return error('GitHub unavailable ('+e.name+'). Paste titles manually or retry later.',502)}
}
export default {async fetch(request,env={}){
  const res=await route(request,env)
  res.headers.set('X-Content-Type-Options','nosniff')
  res.headers.set('Referrer-Policy','no-referrer')
  res.headers.set('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self' https://api.github.com; frame-ancestors 'none'; object-src 'none'; base-uri 'none'")
  return res
}}
async function route(request,env){
  const path=new URL(request.url).pathname
  if(path==='/api/session'||path==='/api/history')return accountRoute(request,env,path)
  if(request.method==='GET'){
    if(path==='/')return new Response(page,{headers:{'content-type':'text/html;charset=utf-8'}})
    if(path==='/app.js')return new Response(client,{headers:{'content-type':'text/javascript;charset=utf-8'}})
    if(path==='/finch.svg')return new Response(finch,{headers:{'content-type':'image/svg+xml'}})
    if(path==='/style.css')return new Response(css,{headers:{'content-type':'text/css;charset=utf-8'}})
    if(path==='/api/model')return json({...report,release:'6.0',intent:evaluation,retrieval,legacy:{source:learned.sources.join(', '),evaluationSource:'pandas-dev/pandas',training:learned.train,evaluation:learned.test,baselineCorrect:learned.correct[0],correct:learned.correct[1],terms:evidence.size}})
    if(path==='/api/issues')return repositoryIssues(new URL(request.url).searchParams.get('repo'),env.GITHUB_TOKEN)
    if(path==='/health')return json({status:'ok'})
  }
  if(!['/api/scan','/api/classify','/api/similar','/api/triage','/api/review'].includes(path))return error('Unknown route',404)
  if(request.method!=='POST')return error('Use POST',405)
  if(request.headers.get('content-type')?.split(';')[0].trim()!=='application/json')return error('Expected application/json',415)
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
  if(path==='/api/classify')return json(classify(text))
  if(!Array.isArray(candidates)||candidates.length>50||!candidates.every(valid)||(path==='/api/similar'&&!candidates.length))return error('Provide up to 50 nonblank candidates, each at most 4000 characters. Similarity requires at least one.',422)
  const matches=similar(text,candidates)
  return json(path==='/api/similar'?{matches}:{...classify(text),review:review(text),matches})
}

async function bodyJSON(request){
  let data
  try{
    const reader=request.body.getReader(),decoder=new TextDecoder()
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
  if((request.headers.get('x-triagefinch')??request.headers.get('x-issuelens'))!=='review'||!request.headers.get('content-type')?.startsWith('application/json'))return error('Missing review headers.',403)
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
