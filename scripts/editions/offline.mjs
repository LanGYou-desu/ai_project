// Exercise the shipped HTML extensions in isolation. No installer or desktop game is launched.
import { chromium } from '../../website/node_modules/playwright-core/index.mjs';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

const extracts = execFileSync(process.env.PYTHON || 'python',['-c',String.raw`
import json, zipfile, pathlib, os
root = pathlib.Path(os.environ.get('BUILD','.deploy/finish'))
selected = os.environ.get('EDITION_IDS','').split()
cases = {}
for w in json.loads((root/'projects.json').read_text(encoding='utf8'))['works']:
    if '-archive-' in w['download']: continue
    if selected and w['id'] not in selected: continue
    if w['id'] in ('aoTaiTrail','caveEcho','fieldArchive'): continue
    with zipfile.ZipFile(root/'downloads'/w['download']) as z:
        entries = [f for f in z.namelist() if f.endswith('.html') and b'installEdition(' in z.read(f)]
        if w['id'] not in ['viceBayHorizon','neonVice']:
            assert entries, w['id']
        if not w['demo']:
            html = z.read(entries[0]).decode('utf8')
            cases[w['id']] = html.split('<script>\n(()=>{')[-1].split('</script>')[0]
print(json.dumps(cases))
`],{encoding:'utf8'});
const browser = await chromium.launch(process.env.BROWSER_PATH ? {executablePath:process.env.BROWSER_PATH} : {channel:'msedge'});
try {
  for (const [id,code] of Object.entries(JSON.parse(extracts))) {
    const page = await browser.newPage({viewport:{width:390,height:650},reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.setDefaultTimeout(4000);
    await page.route('http://localhost/**',route=>route.fulfill({contentType:'text/html;charset=UTF-8',body:'<main id="chapters">name@example.org http://example.org</main>'}));
    await page.goto('http://localhost/');
    if(id==='aiCompiler') await page.evaluate(()=>{
      window.editor = {
        getModel:()=>({getLinesContent:()=>['line one','// TODO verify','// FIXME hidden']}),
        setPosition:({lineNumber})=>window.selected=lineNumber,
        revealLineInCenter:()=>{},focus:()=>{}
      };
    });
    await page.addScriptTag({content:'(()=>{'+code});
    const host = page.locator('#archive-edition');
    if(!await host.locator('dialog').isVisible()) await host.locator('.tab').click();
    await host.locator('dialog[open]').waitFor();
    if (id==='shitMover'){
      await host.locator('input').setInputFiles({name:'example.json',mimeType:'application/json',
        buffer:Buffer.from(JSON.stringify({processed:{test:{sampled:10,at_comments:3,status:'done'}}}))});
      await host.getByText(/30\.00%/).waitFor();
    } else if (id==='historyReader'){
      await host.getByText('遮蔽网址与邮箱').click();
      assert.equal(await host.locator('textarea').inputValue(),'[邮箱] [链接]');
    } else if (id==='aiCompiler'){
      await host.getByText('扫描 TODO / FIXME / HACK').click();
      await host.getByText(/TODO verify/).click();
      assert.equal(await page.evaluate(()=>window.selected),2);
    } else {
      for(let i=0;i<3;i++){
        await host.locator('main>button').first().click();
        await host.locator('main>button').last().click();
      }
      await host.getByText('再玩一轮').click();
      await page.keyboard.press('F1');
      assert(!await host.locator('dialog').isVisible());
    }
    assert.deepEqual(errors,[]);
    console.log(id,'ok');
    await page.close();
  }
} finally {await browser.close();}
