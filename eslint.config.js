export default [{
 files:['*.js','web/*.js','worker/*.js','scripts/*.mjs'],
 ignores:['dist/**'],
 rules:{'no-duplicate-case':'error','no-dupe-keys':'error','no-unreachable':'error','no-constant-condition':['error',{checkLoops:false}],'no-unused-vars':['error',{args:'none'}],'no-eval':'error','no-fallthrough':'error','no-unsafe-finally':'error','no-undef':'error'},
 languageOptions:{globals:Object.fromEntries('Uint8Array Float64Array Buffer URL Request Response AbortSignal TextDecoder fetch process console document window location indexedDB confirm setTimeout clearTimeout Blob'.split(' ').map(k=>[k,'readonly']))}
}]
