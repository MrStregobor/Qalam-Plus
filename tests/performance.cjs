// Timings are descriptive. Enforce request and rendering invariants instead of a wall-clock threshold.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { chromium } = require('playwright');
const { dashboard, roster } = require('./fixtures/dashboard.cjs');
const { detail, index } = require('./fixtures/academic.cjs');
const { wrap } = require('./fixtures/portal.cjs');
const origin = 'https://qalam.nust.edu.pk';
const ext = path.resolve(process.env.QP_EXTENSION || path.join(__dirname,'../extension'));
const samples = 5;
const pause = ms => new Promise(resolve => setTimeout(resolve,ms));
const median = values => Math.round([...values].sort((a,b)=>a-b)[Math.floor(values.length/2)]);
async function run() {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(),'qp-speed-'));
  const version = JSON.parse(await fs.readFile(path.join(ext,'manifest.json'),'utf8')).version;
  const pages = new Map([['/student/dashboard',dashboard()]]);
  for (const kind of ['attendance','results'])
    pages.set('/student/'+kind+(kind==='results'?'/':''),wrap(index(kind,roster),kind));
  for (const c of roster) for (const kind of ['gradebook','attendance'])
    pages.set('/student/course/'+kind+'/'+c[0],wrap(detail(kind,c),kind,c));
  const stats = {dashboard:[],book:[],change:[],changeReads:[]};
  let ctx, reads=0, active=0, peak=0;
  const errors=[];
  try {
    ctx=await chromium.launchPersistentContext(tmp,{
      executablePath:process.env.BRAVE || '/usr/bin/brave-browser',headless:true,offline:true,
      viewport:{width:1440,height:980},ignoreDefaultArgs:['--disable-extensions'],
      args:['--disable-background-networking','--disable-sync','--no-first-run',
        '--host-resolver-rules=MAP * ~NOTFOUND','--disable-extensions-except='+ext,'--load-extension='+ext]
    });
    await ctx.route('**/*',async route=>{
      const request=route.request(), url=new URL(request.url());
      if (url.origin!==origin || request.method()!=='GET' || !pages.has(url.pathname)){
        errors.push('unexpected request');return route.abort();
      }
      const bg=!request.isNavigationRequest();
      if(bg){
        reads++;peak=Math.max(peak,++active);
        await pause(url.pathname.startsWith('/student/course/attendance/')?220:80);
        active--;
      }
      await route.fulfill({contentType:'text/html',body:pages.get(url.pathname)});
    });
    const page=await ctx.newPage();
    page.setDefaultTimeout(6000);
    page.on('pageerror',e=>errors.push(e.message));
    for(let i=0;i<samples;i++){
      reads=0;
      await page.goto(origin+'/student/dashboard');
      // Count every response in the fixture server. Content-script requests are isolated
      // from the page's PerformanceResourceTiming entries. Wait for layout after delivery.
      while ((reads<14 || active) && await page.evaluate(()=>performance.now()<6000)) await pause(10);
      await page.waitForFunction(()=>document.querySelectorAll('qalam-academic-card').length===6 &&
        [...document.querySelectorAll('qalam-academic-card')].every(n=>n.offsetHeight>75));
      assert.equal(reads,14);
      stats.dashboard.push(await page.evaluate(()=>performance.now()));
      await page.goto(origin+'/student/course/gradebook/1');
      await page.waitForFunction(()=>document.querySelector('qalam-academic-card')?.offsetHeight>120 &&
        document.querySelectorAll('qalam-mark-gap').length===16);
      stats.book.push(await page.evaluate(()=>performance.now()));
      // Let the independent history read settle before changing the local synthetic row.
      await pause(350);
      const before=reads;
      await page.evaluate(()=>{
        performance.mark('local-change');
        document.querySelectorAll('.table-child-row td')[3].textContent='7';
      });
      await page.waitForFunction(()=>document.querySelector('.table-child-row qalam-mark-gap')?.title.includes('-3 marks'));
      stats.change.push(await page.evaluate(()=>performance.now()-performance.getEntriesByName('local-change')[0].startTime));
      await pause(300);
      stats.changeReads.push(reads-before);
      assert.equal(await page.locator('qalam-mark-gap').count(),16);
    }
    assert.deepEqual(errors,[]);
    assert.ok(peak<=3);
    if (!process.env.QP_BASELINE) assert.ok(stats.changeReads.every(n=>n===0));
    console.log(JSON.stringify({version,samples,peak,median:Object.fromEntries(Object.entries(stats).map(([k,v])=>[k,median(v)])),stats}));
  } finally {await ctx?.close();await fs.rm(tmp,{recursive:true,force:true});}
}
run().catch(e=>{console.error(e);process.exitCode=1});
