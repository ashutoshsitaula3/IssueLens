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
function similar(text,candidates){
  const vector=s=>counts(words(s).filter(w=>!stop.has(w)).map(w=>w === 'crashes' ? 'crash' : w))
  const norm=m=>Math.hypot(...m.values())
  const q=vector(text)
  return candidates.map((candidate,i)=>{
    const v=vector(candidate)
    const shared=[...v.keys()].filter(w=>q.has(w))
    const dot=shared.reduce((sum,w)=>sum+q.get(w)*v.get(w),0)
    return {index:i,text:candidate,similarity:+(dot/(norm(q)*norm(v)||1)).toFixed(4),shared}
  }).sort((a,b)=>b.similarity-a.similarity)
}
const json=(data,status=200)=>Response.json(data,{status,headers:{'cache-control':'no-store'}})
const error=(message,status)=>json({error:message},status)
const valid=s=>typeof s==='string'&&s.trim()&&s.length<=4000
async function repositoryIssues(repo){
  if(!repo || !/^[a-z0-9][a-z0-9-]{0,38}\/[a-z0-9_.-]{1,100}$/i.test(repo)||/\/\.{1,2}$/.test(repo))return error('Enter a public repository as owner/name.',422)
  try{
    const response=await fetch('https://api.github.com/repos/'+repo+'/issues?state=open&per_page=50',{
      headers:{Accept:'application/vnd.github+json','User-Agent':'IssueLens-triage'},redirect:'manual'
    })
    if(response.status===404)return error('Public repository not found.',404)
    if([403,429].includes(response.status))return error('GitHub limited requests. Paste titles manually or retry later.',429)
    if(!response.ok)return error('GitHub returned HTTP '+response.status+'.',502)
    const rows=await response.json()
    const issues=rows.filter(r=>!r.pull_request&&valid(r.title)&&Number.isInteger(r.number)).map(r=>({
      number:r.number,title:r.title.replace(/[\r\n]+/g,' ').trim(),label:classify(r.title).label
    }))
    return json({repository:repo,issues})
  }catch(e){return error('GitHub unavailable ('+e.name+'). Paste titles manually or retry later.',502)}
}
export default {async fetch(request){
  const path=new URL(request.url).pathname
  if(request.method==='GET'){
    if(path==='/')return new Response(page,{headers:{'content-type':'text/html;charset=utf-8'}})
    if(path==='/api/model')return json({source:learned.sources.join(', '),evaluationSource:'pandas-dev/pandas',training:learned.train,evaluation:learned.test,baselineCorrect:learned.correct[0],correct:learned.correct[1],terms:evidence.size})
    if(path==='/api/issues')return repositoryIssues(new URL(request.url).searchParams.get('repo'))
    if(path==='/health')return json({status:'ok'})
  }
  if(!['/api/classify','/api/similar','/api/triage'].includes(path))return error('Unknown route',404)
  if(request.method!=='POST')return error('Use POST',405)
  if(request.headers.get('content-type')?.split(';')[0].trim()!=='application/json')return error('Expected application/json',415)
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
  if(!valid(data?.text))return error('Enter 1–4000 characters of issue text.',422)
  const {text,candidates=[]}=data
  if(path==='/api/classify')return json(classify(text))
  if(!Array.isArray(candidates)||candidates.length>50||!candidates.every(valid)||(path==='/api/similar'&&!candidates.length))return error('Provide up to 50 nonblank candidates, each at most 4000 characters. Similarity requires at least one.',422)
  const matches=similar(text,candidates)
  return json(path==='/api/similar'?{matches}:{...classify(text),matches})
}}
const page=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>IssueLens · Triage</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f7f7f3;color:#202422;font:15px system-ui,sans-serif}header,nav,section,.row,footer{display:flex;align-items:center;justify-content:space-between;gap:12px}header{height:76px;border-bottom:1px solid #dadbd5;padding:0 6%;background:white}strong{font-size:21px;letter-spacing:-1px}svg{vertical-align:middle;margin-right:8px}main{max-width:1140px;margin:auto;padding:50px 28px}h1{font-size:clamp(34px,5vw,54px);letter-spacing:-.06em;margin:0}p{color:#606762;line-height:1.55;margin:7px 0 24px}button,select{cursor:pointer;background:white;color:inherit;font:600 14px system-ui;border:1px solid #d5d7d2;border-radius:9px;padding:10px 15px}button:hover,select:hover{background:#efefeb}section{align-items:stretch;gap:20px}article{background:white;border:1px solid #dcded8;border-radius:18px;padding:25px;flex:1;min-width:0;box-shadow:0 3px 5px #27332206}h2{font-size:20px;letter-spacing:-.6px;margin:0}label,h3,small,footer,code{font:12px ui-monospace,monospace;color:#636c65}label,h3{display:block;text-transform:uppercase;letter-spacing:1px;margin:26px 0 10px}textarea{font:15px/1.55 system-ui;width:100%;resize:vertical;height:126px;border:1px solid #d6dad4;border-radius:10px;padding:14px;background:#fafbf9;color:inherit}textarea:focus{outline:2px solid #db592b}#run{width:100%;margin-top:21px;background:#ee5122;color:white;border:0;padding:15px;font-size:16px}#run:hover{background:#d94317}#status{color:#237751}#tag{color:#ae3918;background:#ffebe2;padding:6px 12px;border-radius:8px;font-weight:650}.bar{height:7px;background:#eeefeb;border-radius:9px;overflow:hidden}.bar div{height:100%;background:#ef592c}.score{display:grid;grid-template-columns:115px 1fr 44px;align-items:center;gap:10px;margin:13px 0;font-size:14px}.score span:last-child{text-align:right;font:13px monospace}.match{display:flex;align-items:center;gap:14px;padding:14px 0;border-top:1px solid #eee;overflow-wrap:anywhere}.match b{font:600 14px monospace;color:#216450;background:#e4f3eb;padding:7px;border-radius:7px}.match small{display:block;margin-top:5px}#signals{overflow-wrap:anywhere}footer{margin:24px 0}dialog{border:0;border-radius:16px;width:min(650px,94vw);padding:26px}dialog::backdrop{background:#131a1880}pre{background:#202924;color:#def4e6;white-space:pre-wrap;overflow-wrap:anywhere;padding:18px;border-radius:10px;font-size:13px}#error{color:#b22}#error:empty{display:none}button:disabled{opacity:.6}
@media(max-width:780px){section{display:block}article{margin-bottom:16px;padding:18px}main{padding:28px 14px}#status{display:none}header{height:64px}.score{grid-template-columns:105px 1fr 42px}footer{flex-wrap:wrap}}
#repo{flex:1;min-width:0;padding:12px;border:1px solid #ccd0ca;border-radius:9px;font:14px monospace}#imported{display:block;margin-top:8px}#imported a,main a{color:#22624b}#historyList button{display:block;width:100%;margin:8px 0;overflow-wrap:anywhere;text-align:left}footer{flex-wrap:wrap}#matches{max-height:420px;overflow:auto}#save{background:#203c32;color:white}#save:disabled{background:#ddd;color:#555}dialog{overflow-wrap:anywhere}#saved{display:block;margin-bottom:15px}#matches a{display:block;margin-top:6px}#repoBox{margin:12px 0}summary{cursor:pointer;font-weight:600;font-size:14px}#repoBox .row{margin-top:10px}#historyList:empty{display:none} @media(max-width:480px){header{padding:0 3%}button,select{padding:9px;font-size:13px}h2{font-size:17px}}
</style>
<header><strong><svg width="34" height="34" viewBox="0 0 34 34"><rect width="34" height="34" rx="10" fill="#ed5123"/><g fill="none" stroke="white" stroke-width="2.6"><circle cx="15" cy="15" r="8"/><path d="M21 21L28 28M11 15h8M15 11v8"/></g></svg>IssueLens</strong><nav><small id="status"></small><button id="docs">API docs ↗</button></nav></header>
<main><h1>Issue triage</h1><p>Suggest a label and check for similar reports before opening a new issue.</p>
<section><article><div class="row"><h2>New issue</h2><select id="sample" aria-label="Load example"><option>Bug example</option><option>Feature example</option><option>Docs example</option><option>Question example</option><option>Clear inputs</option></select></div>
<label for="issue">Issue description</label><textarea id="issue" maxlength="4000" placeholder="What happened?"></textarea>
<label for="list">Existing issues</label><details id="repoBox" open><summary>Import from GitHub</summary><div class="row"><input id="repo" aria-label="Public GitHub repository" placeholder="owner/repository" value="NaturalNode/natural"><button id="pull">Load issues</button></div><small id="imported" role="status">Replaces the list with recent open issues.</small></details><textarea id="list" placeholder="Paste issue titles here"></textarea><small>One per line · Up to 50 issues</small>
<button id="run">Analyze issue &nbsp; →</button><p role="alert" id="error"></p></article>
<article aria-live="polite"><div class="row"><h2>Suggested label</h2><span id="tag">—</span></div><h3>Model weights</h3><div id="scores"></div><small id="signals"></small><h3>Similar issues · word overlap</h3><div id="matches"></div></article></section>
<footer><button id="save" disabled>Save analysis</button><button id="history">History</button><button id="model">Model results</button><button id="raw">View JSON &nbsp; { }</button></footer><small id="saved" role="status">Saved analyses stay in this browser. Only enter non-sensitive reports.</small><a href="https://github.com/ashutoshsitaula3/IssueLens" target="_blank" rel="noopener noreferrer">Source code on GitHub ↗</a></main>
<dialog><div class="row"><h2 id="title"></h2><button id="close">Close</button></div><div id="info"></div><div id="historyList"></div><pre></pre></dialog>
<script>
const $=id=>document.getElementById(id),modal=document.querySelector('dialog')
const examples=[
['App crashes when exporting a large CSV file. The screen freezes and the export fails.','App crashes when exporting a CSV file','Large uploads freeze the screen','Add dark mode to settings'],
['Please add support for dark mode in settings.','Add a dark mode toggle','Settings page fails on mobile','New color theme options'],
['The README installation guide has an outdated example.','Update README installation instructions','Add an example project','Login fails on Safari'],
['How can I configure a custom domain?','Custom domain setup','Configure email alerts','How to change the theme?']]
let result,version=0,links=[],importVersion=0
function resetImport(){
 links=[];importVersion++;$('pull').disabled=false;$('imported').textContent='Replaces the list with recent open issues.'
}
$('pull').onclick=async()=>{
 const repo=$('repo').value.trim(),token=++importVersion
 $('pull').disabled=true;$('imported').textContent='Loading open issues…'
 try{
  const response=await fetch('/api/issues?repo='+encodeURIComponent(repo))
  let data=await response.json()
  if([429,502].includes(response.status)){
   const direct=await fetch('https://api.github.com/repos/'+repo+'/issues?state=open&per_page=50',{credentials:'omit'})
   if(direct.ok){
    const rows=await direct.json()
    data={issues:rows.filter(r=>!r.pull_request).map(r=>({number:r.number,title:r.title.replace(/[\\r\\n]+/g,' ').trim()}))}
   }
  }
  if(token!==importVersion)return
  if(data.error)throw Error(data.error)
  if(!data.issues.length)throw Error('No open issues among the latest 50 entries.')
  links=data.issues.map(i=>'https://github.com/'+repo+'/issues/'+i.number)
  $('list').value=data.issues.map(i=>i.title).join('\\n')
  $('imported').textContent='Loaded '+links.length+' issues from '+repo+'.'
  if($('issue').value.trim())run();else clearOutput()
 }catch(e){if(token===importVersion)$('imported').textContent=e.message}
 finally{if(token===importVersion)$('pull').disabled=false}
}
$('repo').oninput=resetImport
function historyStore(change){
 return new Promise((resolve,reject)=>{
  const open=indexedDB.open('issuelens',1)
  open.onupgradeneeded=()=>open.result.createObjectStore('saved')
  open.onerror=()=>reject(open.error)
  open.onsuccess=()=>{
   const db=open.result,tx=db.transaction('saved','readwrite'),store=tx.objectStore('saved'),read=store.get('entries')
   let entries
   read.onsuccess=()=>{entries=read.result||[];if(change){entries=change(entries);store.put(entries,'entries')}}
   tx.oncomplete=()=>{db.close();resolve(entries)}
   tx.onabort=()=>{db.close();reject(tx.error)}
  }
 })
}
$('save').onclick=async()=>{
 if(!result)return
 const entry={date:new Date().toLocaleString(),issue:$('issue').value,list:$('list').value,label:result.label,links}
 try{await historyStore(items=>[entry,...items].slice(0,20));$('saved').textContent='Saved in this browser. History keeps the latest 20 analyses.'}
 catch{$('saved').textContent='Browser storage unavailable.'}
}
$('history').onclick=async()=>{
 try{
 const items=await historyStore()
 show('Saved analyses',items.length?'Select an entry to run it again.':'No saved analyses in this browser.','')
 for(const item of items){
  add($('historyList'),'button',item.label+' · '+item.date+' — '+item.issue.slice(0,90)).onclick=()=>{
   resetImport();$('issue').value=item.issue;$('list').value=item.list;links=item.links;modal.close();run()
  }
 }
 if(items.length)add($('historyList'),'button','Clear history').onclick=async()=>{
  if(confirm('Delete all saved analyses in this browser?')){await historyStore(()=>[]);modal.close();$('saved').textContent='History cleared.'}
 }
 }catch{$('saved').textContent='Browser storage unavailable.'}
}
function clearOutput(){
 version++;result=null;$('save').disabled=true;$('raw').disabled=true;$('run').disabled=false
 for(const id of ['scores','signals','matches','error'])$(id).replaceChildren()
 $('tag').textContent='—';$('scores').textContent='Analyze to refresh results.'
}
function add(parent,tag,value,cls){
 const el=document.createElement(tag);el.textContent=value;if(cls)el.className=cls;parent.append(el);return el
}
const pct=n=>Math.round(n*100)+'%'
async function run(){
 clearOutput();const revision=version;$('run').disabled=true
 try{
 const body={text:$('issue').value,candidates:$('list').value.split('\\n').map(x=>x.trim()).filter(Boolean)}
 const response=await fetch('/api/triage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 const data=await response.json()
 if(revision!==version)return
 if(!response.ok)throw Error(data.error)
 result=data;$('save').disabled=false;$('raw').disabled=false;$('tag').textContent=data.label;$('scores').replaceChildren()
 for(const s of data.scores){
 const row=add($('scores'),'div','','score');add(row,'span',s.label)
 add(add(row,'div','','bar'),'div','').style.width=pct(s.weight);add(row,'span',pct(s.weight))
 }
 $('signals').textContent=data.signals.length?'Signals: '+data.signals.join(', '):'No familiar label terms. Review manually.'
 for(const m of data.matches){
 const row=add($('matches'),'div','','match');add(row,'b',pct(m.similarity));const el=add(row,'div',m.text)
 if(links[m.index]?.startsWith('https://github.com/')){
  const link=add(el,'a','Open issue ↗');link.href=links[m.index];link.target='_blank';link.rel='noopener noreferrer'
 }
 if(m.shared.length)add(el,'small','Shared: '+m.shared.join(', '))
 }
 if(!data.matches.length)$('matches').textContent='No comparison issues supplied.'
 }catch(e){if(revision===version)$('error').textContent=e.message}
 finally{if(revision===version)$('run').disabled=false}
}
function load(){
 resetImport()
 const [text,...items]=examples[$('sample').selectedIndex]||['']
 $('issue').value=text;$('list').value=items.join('\\n');clearOutput();if(text)run()
}
$('issue').oninput=clearOutput;$('list').oninput=()=>{resetImport();clearOutput()};$('sample').onchange=load;$('run').onclick=run
function show(title,info,code){$('historyList').replaceChildren();$('title').textContent=title;$('info').textContent=info;document.querySelector('pre').textContent=code;modal.showModal()}
$('close').onclick=()=>modal.close()
$('docs').onclick=()=>show('API reference','Send JSON to the same origin. Try this in the browser console on this page.','GET /health\\nGET /api/issues?repo=NaturalNode/natural   public issue titles and labels\\nGET /api/model       evaluation summary\\nPOST /api/classify   text → label, signals, scores\\nPOST /api/similar    text + candidates → matches\\nPOST /api/triage     text + optional candidates → both\\n\\nfetch("/api/triage", {\\n  method: "POST",\\n  headers: {"Content-Type":"application/json"},\\n  body: JSON.stringify({text:"Export fails", candidates:["CSV export fails"]})\\n}).then(r => r.json()).then(console.log)\\n\\nLimit: 4000 characters per string, 50 candidates, 64 KiB total. Weights are uncalibrated. Word overlap does not prove duplication.')
$('model').onclick=async()=>{
 try{
 const m=await (await fetch('/api/model')).json()
 show('Model results','Trained on '+m.training+' labeled issue titles from '+m.source+'. Tested on '+m.evaluation+' separate pandas titles, equally split across four labels.',
 'Correct labels on held-out titles\\n\\nOriginal classifier   '+m.baselineCorrect+' / '+m.evaluation+'\\nUpdated classifier    '+m.correct+' / '+m.evaluation+'\\n\\nThe classifier combines hand-written keywords with '+m.terms+' terms learned from GitHub issues. Common label prefixes were stripped before training and testing.\\n\\nThis measures one project. Review suggestions manually. Model weights are not accuracy estimates. Duplicate rankings use word overlap and were not evaluated here.')
 }catch{show('Model results','Could not load results.','Try again shortly.')}
}
$('raw').onclick=()=>show('API response','POST /api/triage',JSON.stringify(result,null,2))
fetch('/health').then(r=>r.json()).then(d=>{if(d.status==='ok')$('status').textContent='● API online'}).catch(()=>{})
load()
</script></html>`
