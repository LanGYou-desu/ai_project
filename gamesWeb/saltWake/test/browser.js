'use strict';
const {chromium}=require('../../../website/node_modules/playwright-core');
const {pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[];
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(25000);
 const file=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
 const shot=name=>page.screenshot({path:path.resolve(__dirname,'../../../output/salt'+name+'.jpg'),quality:94});
 const act=async a=>page.locator('button[data-act="'+a+'"]:visible').first().click();
 await page.goto(file);await shot('Home');await act('new');await shot('Intro');await act('close');await shot('Dry');
 await page.keyboard.press('m');await shot('Map');await act('close');
 await page.keyboard.press('f');
 await page.waitForFunction(()=>document.querySelector('#use').innerText.includes('回潮'),null,{timeout:80000});
 await page.keyboard.press('e');
 await page.waitForSelector('#scope:visible');await shot('Ocean');
 await page.waitForSelector('#focus span');await page.keyboard.press('Space');await page.waitForSelector('[data-act=reply0]');
 await act('reply0');await page.keyboard.press('j');await shot('Book');
 await act('close');await page.reload();await act('continue');await page.waitForSelector('#mission:visible');
 assert.match(await page.locator('#mission').innerText(),/1 封/);
 await page.setViewportSize({width:390,height:770});await shot('Phone');
 assert.deepEqual(errors,[]);console.log('PASS driving, sighting, mail, offline reload, narrow display')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
