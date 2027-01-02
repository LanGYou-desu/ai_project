'use strict'
const assert=require('node:assert/strict')
const path=require('node:path'),{pathToFileURL}=require('node:url')
const {chromium}=require(require.resolve('playwright-core',{paths:[path.resolve(__dirname,'../../../website')]}))
const game=require('../js/world.js'), lore=require('../js/lore.js')
;(async()=>{
  const browser=await chromium.launch(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{channel:'msedge'})
  try{
    const p=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('requestfailed',r=>{if(r.failure().errorText!=='net::ERR_ABORTED')errors.push(r.url())})
    p.setDefaultTimeout(8000)
    await p.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href)
    const loaded=()=>p.locator('#loading').waitFor({state:'hidden'})
    const press=k=>p.keyboard.press(k)
    const click=k=>p.locator('[data-do="'+k+'"]:visible').first().click()
    const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('daySea.save.1')))
    const jump=async id=>{
      const q=game.sites[id]
      // pagehide saves the old state, so seed only the upcoming document.
      const save=await state()
      save.x=q.x;save.y=q.y+q.w*.56
      await p.evaluate(s=>sessionStorage.setItem('arrival',JSON.stringify(s)),save)
      await p.reload()
      await loaded()
      await p.waitForTimeout(140)
      await press('e')
      await p.waitForSelector('#panel header')
    }
    await p.addInitScript(()=>{
      const tmp=sessionStorage.getItem('arrival')
      if(tmp){localStorage.setItem('daySea.save.1',tmp);sessionStorage.removeItem('arrival')}
    })
    await loaded()
    await p.mouse.click(980,260)
    await p.locator('#act').filter({hasText:'白帆港'}).waitFor()
    await press('e')
    await click('vista')
    await p.waitForSelector('#panel.landscape')
    await press('Escape');await click('trade');await click('buy')
    assert.deepEqual((await state()).hold,[0])
    await click('sell');await click('close')
    await press('m')
    const map=await p.locator('#chart').boundingBox()
    await p.mouse.click(map.x+map.width*.526,map.y+map.height*.495)
    await click('return:0')
    await click('go:1');await p.locator('#boost').click()
    await p.locator('#act').filter({hasText:'绯枝庭'}).waitFor({timeout:30000})
    await press('e')
    for(const id of [1,2,3,4]){
      if(id!==1)await jump(id)
      await click('code');await click('try');await click('hint')
      for(const [i,n] of lore.seals[id][3].entries())for(let j=0;j<n;j++)await click('turn:'+i)
      await click('try');assert.equal((await state()).keys.length,id)
      if(id!==3){await click('trade');await click('buy')}
      await click('close')
    }
    await jump(5);await click('final')
    assert.equal(await p.locator('[data-do="end:2"]').isDisabled(),true)
    for(const id of [0,1]){
      await click('end:'+id)
      assert.equal((await state()).end,id)
    }
    await click('close')
    for(const id of [6,7,9]){
      await jump(id);await click('help');await click('close')
    }
    for(let i=12;i<20;i++){await jump(i);await click('close')}
    await jump(5);await click('final');await click('end:2');await click('close')
    assert.equal((await state()).end,2)
    await jump(36);await click('race');await press('Escape');await click('cancel')
    await p.setViewportSize({width:390,height:844})
    await press('h');assert.equal(await p.locator('#hud').isVisible(),false)
    await p.tap('#ocean');assert.equal(await p.locator('#hud').isVisible(),true)
    await press('Escape');await click('scenic');await press('Escape')
    await p.tap('nav [data-do="map"]');await p.tap('#chart');await click('close')
    await press('j');await click('journal:1');await click('journal:2');await click('journal:3');await click('journal:4')
    assert.equal(await p.locator('article h3').count(),2)
    assert.equal(await p.locator('#panel').evaluate(el=>el.scrollWidth<=el.clientWidth),true)
    await click('close');await press('Escape');await click('reset');await click('erase')
    assert.deepEqual((await state()).visits,[])
    const mobile=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:3,hasTouch:true})
    await mobile.goto(p.url())
    await mobile.locator('#loading').waitFor({state:'hidden'})
    const scale=await mobile.locator('#ocean').evaluate(c=>{
      const tr=c.getContext('2d').getTransform()
      return [tr.a,tr.d,c.width/innerWidth,c.height/innerHeight]
    })
    assert.deepEqual(scale,[2,2,2,2])
    await mobile.tap('#ocean',{position:{x:330,y:400}})
    await mobile.locator('#act').filter({hasText:'白帆港'}).tap()
    await mobile.tap('.expand')
    await mobile.waitForSelector('#panel.landscape')
    await mobile.close()
    assert.deepEqual(errors,[])
    console.log('桌面、触屏、航线、集市、解契、委托、遗闻、终章、读档与重开通过')
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
