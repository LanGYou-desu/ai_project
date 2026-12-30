'use strict';
const assert=require('node:assert/strict');
module.exports=async function morning(page,{portFirst=false,snap=async()=>{},replay=false}={}){
  const press=k=>page.keyboard.press(k);
  async function advance(n){
    for(let i=0;i<n;i++)await press('e');
  }
  const click=s=>page.locator('button:text-is("'+s+'")').first().click();
  const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('windFolio-v1')));
  async function walk(label){
    await press('g');await page.keyboard.down('Shift');
    await page.waitForFunction(text=>!document.querySelector('#act').hidden&&document.querySelector('#act').innerText.includes(text)&&document.querySelector('#target').innerText.includes('引路'),label,{timeout:14000}).catch(async err=>{console.log(await save(),await page.locator('body').innerText());throw err});
    await page.keyboard.up('Shift');await press('e');
  }
  await advance(3);await snap('morning');
  await press('e');await snap('bakery');
  await click(portFirst?'酸樱桃':'蜂蜜栗子');await click(portFirst?'先去东港':'先去磨坊');
  const route=portFirst?['引水员','磨坊主']:['磨坊主','引水员'];
  await walk(route[0]);await advance(4);
  if(!replay)assert.deepEqual((await save()).morning.signed,[Number(portFirst)]);
  if(portFirst){await page.reload();await page.locator('#begin').click()}
  await walk(route[1]);await advance(3);await snap('third');await press('e');
  await press('j');await snap('receipt');await press('Escape');
  await walk('交还送货图');await advance(4);
  if(!portFirst){await page.waitForTimeout(2500);await snap('noon')}
  await advance(4);if(replay)return;
  await snap('intro');await advance(3);
  const p=await save();
  assert.equal(p.morning.done,true);assert.equal(p.morning.flavor,portFirst?'酸樱桃':'蜂蜜栗子');
  assert.deepEqual(p.talk,[0]);assert.equal(p.track,'s0');
};
