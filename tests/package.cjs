// Smoke-test the exact unpacked build, including the closed shadow root.
// The browser is offline. Every test document is fulfilled from the fixture directory.
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const { index, detail, courses } = require('./fixtures/academic.cjs');
const { chromium } = require('playwright');

async function smoke() {
  const ext = path.resolve(process.env.QP_EXTENSION || path.join(__dirname, '../extension'));
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'qp-unpacked-'));
  let ctx;
  try {
    ctx = await chromium.launchPersistentContext(tmp, {
      executablePath: process.env.BRAVE || '/usr/bin/brave-browser',
      headless: true,
      offline: true,
      ignoreDefaultArgs: ['--disable-extensions'],
      args: [
        '--disable-background-networking', '--disable-sync', '--no-first-run',
        '--host-resolver-rules=MAP * ~NOTFOUND',
        '--disable-extensions-except=' + ext, '--load-extension=' + ext,
      ],
    });
    const manifest = JSON.parse(await fs.readFile(path.join(ext, 'manifest.json'), 'utf8'));
    const worker=ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker',{timeout:8000});
    assert.equal(await worker.evaluate(()=>chrome.runtime.getManifest().version),manifest.version);
    const listURL = manifest.content_scripts[0].matches[0].slice(0, -1);
    const html = await fs.readFile(path.join(__dirname, 'fixtures/list.html'), 'utf8');
    const origin = new URL(listURL).origin;
    await ctx.route('**/*', route => {
      const req = route.request();
      const u = new URL(req.url());
      if (u.protocol==='chrome-extension:' && u.host===new URL(worker.url()).host) return route.continue();
      if (req.method() !== 'GET' || u.origin !== origin) return route.abort();
      let body;
      if (req.url() === listURL) body = html;
      if (u.pathname === '/student/attendance') body = index('attendance',[courses[0]]);
      if (u.pathname === '/student/course/attendance/1') body = detail('attendance',courses[0]);
      if (u.pathname === '/student/results/') body = index('results',courses.slice(0,2));
      if (u.pathname === '/student/course/gradebook/1') body = detail('gradebook',courses[0]);
      if (u.pathname === '/student/course/gradebook/2') body = detail('gradebook',courses[1]);
      return body ? route.fulfill({contentType:'text/html; charset=utf-8',body}) : route.abort();
    });
    const page = await ctx.newPage();
    await page.goto(new URL(manifest.action.default_popup,worker.url()).href);
    await page.locator('input[value=dark]:checked').waitFor({state:'attached',timeout:5000});
    assert.equal(await page.locator('#icons').inputValue(),'initials');
    await page.goto(listURL);
    assert.equal(await page.title(), 'Sanitized QA Feedback');
    await page.waitForSelector('html > div', {state:'attached',timeout:6000});
    assert.equal(await page.locator('html > div').evaluate(host => host.shadowRoot), null);
    // Keyboard traversal reaches the launcher after the fixture links.
    for(let i=0;i<20;i++) {
      await page.keyboard.press('Tab');
      if(await page.evaluate(()=>document.activeElement.matches('html > div')))break;
    }
    assert.ok(await page.evaluate(()=>document.activeElement.matches('html > div')));
    await page.keyboard.press('Enter');
    await page.waitForFunction(()=>document.activeElement.matches('html > div') && !document.querySelector('body:focus-within'), null, {timeout:3000});
    if(process.env.QP_OUTPUT)await page.screenshot({path:path.join(process.env.QP_OUTPUT,'unpacked.png')});
    await page.goto(origin + '/student/results/');
    await page.waitForFunction(()=>document.querySelector('qalam-academic-card')?.offsetHeight>100,null,{timeout:5000});
    const strip=page.locator('qalam-semester');
    await strip.waitFor({state:'visible',timeout:5000});
    assert.equal(await strip.evaluate(e=>e.shadowRoot),null);
    assert.equal(await page.locator('qalam-academic-card').count(),2);
    const host=page.locator('qalam-academic-card').first();
    assert.equal(await host.evaluate(e=>e.shadowRoot),null);
    assert.ok(await host.evaluate(e=>e.parentElement.offsetHeight>e.offsetHeight));
    console.log('PASS closed Results card and auto-height in original package');
    await page.goto(origin + '/student/course/gradebook/1');
    const badges=page.locator('qalam-mark-gap');
    await badges.first().waitFor({state:'visible', timeout:5000});
    assert.equal(await badges.count(),16);
    assert.equal(await badges.first().evaluate(e=>e.shadowRoot),null);
    assert.match(await badges.first().getAttribute('title'),/-8 pp in lab/);
    console.log('PASS closed inline comparison badges on both gradebook tabs');
    console.log('PASS unmodified unpacked Brave build '+manifest.version+' loaded with offline fixture');
  } finally {
    if(ctx)await ctx.close();
    await fs.rm(tmp,{recursive:true,force:true});
  }
}
smoke().catch(e=>{console.error(e);process.exitCode=1;});
