// Exercise the real Node adapter and a fresh browser profile on localhost only.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {chromium} from 'playwright'
const origin='http://127.0.0.1:3145'
const server=spawn(process.execPath,['server.js'],{env:{...process.env,HOST:'127.0.0.1',PORT:'3145',DATABASE_PATH:':memory:'},stdio:'inherit'})
let browser
try{
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
  for(let i=0;i<30;i++){
    if(await fetch(origin+'/health').then(r=>r.ok).catch(()=>false))break
    await new Promise(resolve=>setTimeout(resolve,200))
  }
  const page=await browser.newPage()
  page.setDefaultTimeout(6500)
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  await page.goto(origin)
  await page.evaluate(()=>new Promise((resolve,reject)=>{
    const req=indexedDB.open('issuelens-review',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('reviews').put([{
      title:'Legacy guest fixture',label:'Bug',suggested:'Bug',date:'2026-01-01',repo:'Demo',number:100
    }],'items')
    req.onerror=()=>reject(req.error)
    req.onsuccess=()=>{req.result.close();resolve()}
  }))
  const click=name=>page.getByRole('button',{name,exact:true}).click()
  await click('History')
  await page.getByText('Legacy guest fixture',{exact:true}).waitFor()
  await click('Review')
  await page.locator('#theme').click()
  await page.locator('#repro summary').click()
  await page.locator('#notes').fill('Steps to reproduce: open the export panel. Expected: output file. Actual: crash. Node 22')
  await page.getByText('4 of 4 signals found').waitFor()
  await click('Scan queue')
  await page.locator('.pairTitle mark').first().waitFor()
  await page.locator('.pairTitle').first().click()
  await page.locator('#save').waitFor()
  await page.locator('#keys').check()
  await page.getByRole('heading',{name:'Review queue',exact:true}).click()
  await page.keyboard.press('1')
  await page.keyboard.press('s')
  await page.getByText(/1 of 10 reviewed/).waitFor()
  await click('History')
  await page.getByText('Legacy guest fixture',{exact:true}).waitFor()
  assert.equal(await page.locator('#saved .record').count(),2)
  page.once('dialog',d=>d.accept())
  await click('Clear')
  await page.getByText(/No saved decisions yet/).waitFor()
  await page.reload()
  await click('History')
  await page.getByText(/No saved decisions yet/).waitFor()
  await page.setViewportSize({width:390,height:844})
  for(const [tab,selector] of [['Model lab','#lab table'],['Scan','.pairTitle'],['Review','#analyze']]){
    await click(tab)
    await page.locator(selector).first().waitFor()
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),tab+' overflows')
  }
  assert.deepEqual(errors,[])
}finally{
  server.kill()
  await browser?.close()
}
