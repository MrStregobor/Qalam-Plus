// Only the temporary test profile is reused. No real portal requests are allowed.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');
const { dashboard, roster } = require('./fixtures/dashboard.cjs');
const { index, detail } = require('./fixtures/academic.cjs');
const origin = 'https://qalam.nust.edu.pk';
const ext = path.resolve(process.env.QP_EXTENSION || path.join(__dirname,'../extension'));
async function run() {
  const profile = await fs.mkdtemp(path.join(os.tmpdir(),'qp-lifecycle-'));
  let ctx;
  const errors = [];
  try {
    for (const enabled of [true,false]) {
      const args = ['--disable-background-networking','--disable-sync','--no-first-run','--host-resolver-rules=MAP * ~NOTFOUND'];
      if (enabled) args.push('--disable-extensions-except='+ext,'--load-extension='+ext);
      else args.push('--disable-extensions');
      ctx = await chromium.launchPersistentContext(profile,{
        executablePath:process.env.BRAVE || '/usr/bin/brave-browser',headless:true,offline:true,
        viewport:{width:1240,height:840},ignoreDefaultArgs:enabled?['--disable-extensions']:[],args
      });
      const reads=[];
      await ctx.route('**/*',route=>{
        const req=route.request(), u=new URL(req.url());
        if (u.origin!==origin || req.method()!=='GET') {errors.push('unexpected request');return route.abort();}
        let html;
        if (u.pathname==='/student/dashboard') html=dashboard();
        if (u.pathname==='/student/attendance') html=index('attendance',roster);
        if (u.pathname==='/student/results/') html=index('results',roster);
        const hit=u.pathname.match(/^\/student\/course\/(gradebook|attendance)\/(\d+)$/);
        if (hit) html=detail(hit[1],roster.find(c=>c[0]===Number(hit[2])));
        if (!html) {errors.push('unknown path');return route.abort();}
        if (!req.isNavigationRequest()) reads.push(u.pathname);
        return route.fulfill({contentType:'text/html',body:html});
      });
      const p=await ctx.newPage();
      p.setDefaultTimeout(6000);
      p.on('pageerror',e=>errors.push(e.message));
      await p.goto(origin+'/student/dashboard');
      if (!enabled) {
        await p.waitForLoadState('networkidle');
        assert.equal(await p.locator('qalam-appearance,qalam-academic-card,qalam-course-icon,#qp-aurora,html[data-qp-skin]').count(),0);
        assert.equal(await p.locator('.card-header').first().evaluate(n=>n.style.getPropertyPriority('background-color')),'important');
        assert.equal(reads.length,0);
        console.log('PASS same temporary profile restarted with extensions disabled, native layout and zero background reads');
      } else {
        const worker=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker');
        await p.waitForFunction(()=>document.querySelectorAll('qalam-academic-card').length===6 &&
          [...document.querySelectorAll('qalam-academic-card')].every(n=>n.offsetHeight>=75));
        await p.bringToFront();
        for (const factor of [1.25,1.5,1]) {
          const actual=await worker.evaluate(async zoom=>{
            const [tab]=await chrome.tabs.query({active:true,lastFocusedWindow:true});
            await chrome.tabs.setZoom(tab.id,zoom);
            return chrome.tabs.getZoom(tab.id);
          },factor);
          assert.ok(Math.abs(actual-factor)<0.01);
          await p.waitForFunction(zoom=>Math.abs(devicePixelRatio-zoom)<0.01 &&
            document.documentElement.scrollWidth<=innerWidth+1,factor);
          assert.equal(await p.locator('qalam-appearance').count(),1);
          assert.ok(await p.locator('qalam-academic-card').evaluateAll(list=>list.every(n=>n.scrollWidth<=n.clientWidth+1)));
        }
        assert.deepEqual(await worker.evaluate(async()=>Object.keys(await chrome.storage.local.get(null))),[]);
        assert.equal(reads.length,14);
        console.log('PASS 125% and 150% tab zoom, one menu, no additional course reads or stored academic data');
      }
      await ctx.close();ctx=null;
    }
    assert.deepEqual(errors,[]);
  } finally {await ctx?.close();await fs.rm(profile,{recursive:true,force:true});}
}
run().catch(e=>{console.error(e);process.exitCode=1});
