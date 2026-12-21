import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const workerPath = resolve(projectRoot, "dist/server/index.js");
const manifestPath = resolve(projectRoot, "dist/.openai/hosting.json");

const [source, manifest] = await Promise.all([
  readFile(workerPath, "utf8"),
  readFile(manifestPath, "utf8"),
]);
JSON.parse(manifest);

// A data URL forces ESM parsing even though the generated output has no package.json.
const moduleUrl = `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
const workerModule = await import(moduleUrl);
assert.equal(
  typeof workerModule.default?.fetch,
  "function",
  `${pathToFileURL(workerPath)} must export default.fetch`,
);

console.log("Artifact is valid ESM and exports default.fetch");
const local=(await import('../worker/index.js')).default
for(const [path,body] of [['api/v1/triage',{text:'Export failed',candidates:['Failed export']}],['api/model'],['app.js'],['style.css'],['']]){
  const request=()=>new Request('https://test/'+path,body?{method:'POST',body:JSON.stringify(body),headers:{'content-type':'application/json'}}:{})
  const deployed=await workerModule.default.fetch(request())
  assert.equal(deployed.status,200)
  assert.equal(await deployed.text(),await (await local.fetch(request())).text())
}
console.log('Bundled predictions, metrics and web assets match Node')
