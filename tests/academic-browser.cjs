// Offline synthetic responses at the manifest URLs, no live university traffic.
const {chromium} = require('playwright');
const {index,detail,courses} = require('./fixtures/academic.cjs');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const origin = 'https://qalam.nust.edu.pk';
async function run() {
  const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'qp-cards-'));
  const ext=path.join(tmp,'extension');
  let ctx;
  try {
    await fs.cp(path.resolve(__dirname,'../extension'),ext,{recursive:true});
    const js=path.join(ext,'academic.js');
    await fs.writeFile(js,(await fs.readFile(js,'utf8')).replace(/mode:\s*'closed'/g,"mode:'open'"));
    // Page clock mocks do not reach the extension's isolated execution world.
    const math=path.join(ext,'academic-math.js');
    await fs.writeFile(math,(await fs.readFile(math,'utf8')).replace('now = new Date()', "now = new Date('2030-05-10T13:00:00Z')"));
    ctx=await chromium.launchPersistentContext(path.join(tmp,'profile'),{
      executablePath:process.env.BRAVE||'/usr/bin/brave-browser',headless:true,offline:true,
      ignoreDefaultArgs:['--disable-extensions'],viewport:{width:1320,height:900},
      args:['--disable-background-networking','--disable-sync','--no-first-run',
        '--host-resolver-rules=MAP * ~NOTFOUND','--disable-extensions-except='+ext,'--load-extension='+ext]
    });
    const requests=[], errors=[];
    let mode='', releaseHistory;
    const historyGate = new Promise(resolve=>{releaseHistory=resolve;});
    await ctx.route('**/*',async route=>{
      const req=route.request(), u=new URL(req.url()), key=u.pathname;
      if(req.method()!=='GET'||u.origin!==origin) {errors.push('unexpected request');return route.abort();}
      requests.push(key);
      let html;
      const main=key.match(/^\/student\/(results|attendance|dashboard)\/?$/);
      const sub=key.match(/^\/student\/course\/(attendance|gradebook)\/(\d+)$/);
      if(main){
        html=index(main[1],mode==='dynamic'?courses.slice(0,1):courses);
        if(mode==='badmatch'&&main[1]==='results') html=html.replace('Spring 2030','Spring 2031');
        if(mode==='foreign')html=html.replace('/student/course/gradebook/1','https://example.invalid/student/course/gradebook/1');
      }else if(sub){
        if(sub[1]==='attendance' && mode==='delayed')await historyGate;
        if(sub[1]==='attendance' && mode==='limited')return route.fulfill({status:429,body:'Busy'});
        if(mode==='expired')return route.fulfill({status:302,headers:{location:'/web/login'}});
        html=detail(sub[1],courses.find(c=>c[0]===+sub[2]),mode==='boundary');
        if(mode==='upper' && sub[1]==='gradebook')html=html.replaceAll('-Lab)', '-LAB)').replaceAll('-Lecture)','-LECTURE)');
        if(mode==='bad'){
          html=html.replace('>Present<','>Excused<').replace('>Class Average<','>Unknown<');
        }
        if(mode==='empty' && sub[1]==='gradebook')html=html.replace(/<tbody>[\s\S]*?<\/tbody>/g,'<tbody></tbody>');
        if(mode==='missing')html=html.replace('<td>6</td>','<td></td>');
        if(mode==='partial' && sub[1]==='gradebook')html=html.replace('<td>6</td><td>40</td></tr>',
          '<td>6</td><td>40</td></tr><tr class="table-child-row"><td>Quiz 2</td><td>30</td><td>0</td><td>0</td><td>0</td></tr>');
        if(!req.isNavigationRequest())html+='<img src="/unexpected"><script>document.body.innerHTML="injected"</script>';
      }else {errors.push('unknown path');return route.abort();}
      return route.fulfill({contentType:'text/html; charset=utf-8',body:html});
    });
    const p=await ctx.newPage();
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(4500);
    const host=p.locator('qalam-academic-card');
    const first=host.first();
    const goto=async (name,scenario='')=>{
      mode=scenario;requests.length=0;
      await p.goto(origin+'/student/'+name);
      await first.waitFor({state:'attached'});
      await p.waitForFunction(()=>[...document.querySelectorAll('qalam-academic-card')].every(n=>
        n.hasAttribute('data-empty') || (n.shadowRoot?.textContent && !n.shadowRoot.textContent.includes('Loading'))));
    };
    const shot=async name=>{
      if(process.env.QP_OUTPUT)await p.screenshot({path:path.join(process.env.QP_OUTPUT,name+'.png'),fullPage:true});
    };
    const text=n=>host.nth(n).evaluate(el=>el.shadowRoot.textContent);
    const seen=async (n,re)=>assert.match(await text(n),re);
    const fit=async()=>assert.ok(await host.evaluateAll(nodes=>nodes.every(h=>
      h.scrollWidth<=h.clientWidth+1 && h.parentElement.getBoundingClientRect().bottom>=h.getBoundingClientRect().bottom)));
    await goto('dashboard');
    assert.equal(await host.count(),4);
    await seen(0,/Can miss2 lectures or 10 labs82\.5% weighted/);
    await seen(0,/\+4 pp/);await seen(1,/-9\.33 pp/);
    await seen(2,/40% weight/);await seen(3,/\+8 pp/);
    assert.equal(requests.length,11);
    assert.equal(new Set(requests).size,11);
    assert.equal(await p.locator('button').count(),0);
    assert.equal(await p.locator('.card').first().evaluate(c=>c.closest('a').getAttribute('href')),'/student/course/info/1');
    await fit();await shot('dashboard');
    console.log('PASS compact links, course allowance, combined delta, partial weight, no duplicate requests');
    await goto('attendance');
    await seen(0,/82.5%/);await seen(0,/67.5 of 75 points/);await seen(0,/Can miss 2 lectures or 10 labs/);
    await seen(1,/80%/);await seen(1,/66.67 points/);
    await seen(0,/Last classToday/);await seen(0,/Last class5 days ago/);
    await seen(0,/7.5 pp above 75%/);
    const contribution=first.getByText('67.5 of 75 points',{exact:true});
    assert.equal(await contribution.isVisible(),false);
    await shot('attendance');
    await first.locator('summary').click();
    assert.equal(await contribution.isVisible(),true);
    await first.getByLabel('Lecture Miss',{exact:true}).fill('2');
    await first.getByLabel('Lab Miss',{exact:true}).fill('1');
    await seen(0,/Projected 75%Target met/);
    await first.getByLabel('Target %',{exact:true}).fill('80');
    await seen(0,/Projected 75%Attend 13 lectures or 9 labs/);
    await first.getByLabel('Lab Attend',{exact:true}).fill('9');
    await seen(0,/Projected 80.11%Target met/);
    assert.equal(requests.length,6);
    await fit();await shot('attendance-expanded');
    await p.setViewportSize({width:365,height:790});
    await fit();
    await p.setViewportSize({width:1320,height:900});
    console.log('PASS weighted course eligibility, calendar ages, date duplicates, simulator and 3-credit split');
    await goto('results/');
    const semester=p.locator('qalam-semester');
    await semester.waitFor();
    assert.match(await semester.locator('.semester').innerText(),/\+2\.04 pp/);
    assert.match(await semester.locator('.semester').innerText(),/3 above/);
    assert.match(await semester.locator('.semester').innerText(),/1 below/);
    await seen(0,/70%Class66%/);
    await seen(2,/You80%Class60%/);
    await seen(3,/You74%Class66%/);
    assert.equal(await host.locator('details').count(),0);
    assert.equal(await host.locator('.comparison').count(),4);
    assert.equal(await host.nth(1).locator('.bar.negative').count(),1);
    for (let i=0;i<4;i++)assert.doesNotMatch(await text(i),/Lecture|Lab|weight|insufficient|calculated|N\/A/);
    assert.equal(requests.length,5);
    await fit();await shot('results');
    await p.setViewportSize({width:365,height:790});
    await p.emulateMedia({colorScheme:'dark'});
    assert.ok(await semester.evaluate(h=>h.scrollWidth<=h.clientWidth+1));
    await fit();await shot('academic-mobile');
    const glass = async()=>assert.ok(await first.evaluate(h=>{
      const css=getComputedStyle(h.shadowRoot.firstElementChild);
      return css.colorScheme==='light' && css.backgroundImage.includes('gradient') &&
        css.backdropFilter.includes('blur');
    }));
    await glass();
    await p.setViewportSize({width:1680,height:820});
    await goto('course/gradebook/1');
    assert.equal(await host.count(),1);
    await seen(0,/Class comparison · est.70%\+4 pp/);
    await first.getByText('Attendance history').waitFor();
    await seen(0,/Attendance historyLecture10 May 2030 · Today/);
    await seen(0,/5 May 2030 · 5 days ago/);
    assert.deepEqual(await first.locator('h3').allTextContents(),
      ['Class comparison · est.','Score simulator','Attendance history']);
    assert.equal(await first.locator('.threshold,.scenario,input[type=number]').count(),0);
    assert.ok(await first.evaluate(h=>h.previousElementSibling.matches('.md-card')));
    const table=p.locator('table.table_tree').first();
    const toggles=table.locator('.js-toggle-children-row');
    const rowGaps=table.locator('.table-child-row qalam-mark-gap');
    const groupGaps=table.locator('.table-parent-row qalam-mark-gap');
    assert.equal(await groupGaps.count(),4);
    assert.equal(await rowGaps.count(),4);
    assert.equal(await table.locator('.table-child-row th qalam-mark-gap').count(),0);
    assert.ok((await groupGaps.first().getAttribute('title')).includes('-8 pp in lab'));
    assert.ok((await groupGaps.first().getAttribute('title')).includes('-2 pp across the course'));
    assert.ok((await rowGaps.first().getAttribute('title')).includes('-2 marks vs class'));
    assert.equal(await rowGaps.first().evaluate(e=>e.parentNode.textContent),'4');
    assert.equal(await rowGaps.first().evaluate(e=>e.parentNode.parentNode.cells.length),5);
    assert.equal(await rowGaps.first().isVisible(),false);
    for (let k=0;k<4;k++)await toggles.nth(k).click();
    assert.equal(await table.locator('qalam-mark-gap:visible').count(),8);
    await shot('gradebook');
    await toggles.first().click();
    assert.equal(await rowGaps.first().isVisible(),false);
    const scoreInput=first.getByLabel('Hypothetical category score');
    await scoreInput.fill('100');
    await seen(0,/Projected 76%/);
    await p.setViewportSize({width:365,height:790});
    await fit();
    await p.setViewportSize({width:1680,height:820});
    assert.equal(requests.length,4);
    await table.locator('.table-child-row td').nth(3).evaluate(e=>e.textContent='7');
    await p.waitForFunction(()=>document.querySelector('.table-child-row qalam-mark-gap')?.title.includes('-3 marks'));
    assert.equal(await rowGaps.count(),4);
    assert.equal(await groupGaps.count(),4);
    assert.equal(await first.locator('.scenario,.threshold').count(),0);
    assert.equal(requests.length,4,'Changing a mark should only reparse the open page');
    assert.equal(await first.locator('.history').count(),2);
    await goto('course/gradebook/1','delayed');
    await scoreInput.fill('100');
    await seen(0,/Projected 76%/);
    assert.equal(await first.locator('.history').count(),0);
    releaseHistory();
    await first.getByText('Attendance history').waitFor();
    await seen(0,/Projected 76%/);
    assert.equal(await scoreInput.inputValue(),'100');
    await p.evaluate(()=>{
      const link=document.querySelector('h3 a');
      link.setAttribute('href','/student/course/gradebook/99');
    });
    await p.locator('qalam-mark-gap').first().waitFor({state:'detached'});
    assert.equal(await first.locator('.history').count(),0);
    await seen(0,/verify gradebook structure/);
    assert.equal(requests.length,4);
    await goto('course/gradebook/1','limited');
    await first.getByText(/Qalam is busy/).waitFor();
    assert.equal(await p.locator('qalam-mark-gap').count(),0);
    assert.equal(requests.length,4);
    await goto('course/gradebook/1','upper');
    await first.getByText('Attendance history').waitFor();
    await seen(0,/Class comparison · est.70%\+4 pp/);
    console.log('PASS independent history, preserved scenario, changed course link, rate limit and upper-case components');
    await goto('course/gradebook/1','badmatch');
    assert.deepEqual(await first.locator('h3').allTextContents(),['Class comparison · est.','Score simulator']);
    assert.doesNotMatch(await text(0),/Attendance/);
    await goto('course/gradebook/3');
    assert.equal(await p.locator('qalam-mark-gap').count(),2);
    await goto('course/gradebook/1','partial');
    await seen(0,/Weighted gap\+5\.5 pts92\.5%/);
    await seen(0,/\+5\.95 pp/);
    await seen(0,/Lab-0\.5 pts/);
    assert.match(await groupGaps.first().getAttribute('title'),/-2 pp in lab · -0\.5 pp across the course/);
    await goto('results/','partial');
    await seen(0,/\+5\.95 pp/);
    assert.match(await first.locator('.comparison').getAttribute('title'),/\+5\.5 pts · 92\.5%/);
    await goto('results/','badmatch');
    assert.equal(await semester.count(),0);
    console.log('PASS partial item weights, combined course points, semester totals and mixed-term guard');
    await goto('course/attendance/1');
    assert.ok(await first.evaluate(h=>h.nextElementSibling.matches('.md-card')));
    assert.equal(requests.length,3);
    await seen(0,/Can miss 2 lectures or 10 labs/);
    await seen(0,/Projected 82.5%Target met/);
    assert.deepEqual(await first.locator('h3').allTextContents(),['Attendance','Attendance simulator','Attendance history']);
    await shot('register');
    await first.getByLabel('Lecture Miss').fill('2');
    await seen(0,/Projected 76.36%/);
    await p.setViewportSize({width:365,height:790});
    await fit();
    console.log('PASS internal course placements, date labels, light glass in dark OS, local grade and attendance scenarios');
    console.log('PASS Grade Book keeps history only when matched, Attendance retains its planner and compact details');
    console.log('PASS Results chart only, native table gaps, row expansion, dynamic replacement and zero placeholders');
    await goto('course/attendance/1','boundary');
    await seen(0,/75%At 75% minimum/);
    await seen(0,/Can miss 0 lectures or all remaining labs/);
    await first.getByLabel('Lab Miss').fill('12');
    await seen(0,/Projected 75%Target met/);
    await first.getByLabel('Lecture Miss').fill('1');
    await seen(0,/Projected 71.43%Attend 4 labs/);
    await goto('course/attendance/2','boundary');
    await seen(0,/66.67%8.33 pp below/);
    await seen(0,/Attend 4 labs/);
    assert.equal(await first.locator('.threshold.low').count(),1);
    assert.equal(await first.locator('.total.negative').count(),1);
    console.log('PASS 100% lecture with 0% lab shows 75% for 4 credits and 66.67% for 3');
    await goto('dashboard','badmatch');await seen(0,/Class gap · est.N\/A/);
    assert.ok(!requests.includes('/student/course/gradebook/1'));
    await goto('dashboard','foreign');await seen(0,/Class gap · est.N\/A/);
    await goto('dashboard','bad');await seen(0,/AttendanceN\/A/);await seen(0,/Class gap · est.N\/A/);
    await goto('results/','missing');
    assert.match(await first.locator('.comparison').getAttribute('title'), /90% represented/);
    await goto('results/','empty');
    assert.equal(await semester.count(),0);
    assert.equal(await host.locator('.comparison').count(),0);
    assert.equal(await p.locator('qalam-academic-card[data-empty]').count(),4);
    assert.equal(await p.locator('.md-card-hover a').count(),4);
    await goto('results/','expired');await seen(0,/session/);
    assert.equal(await semester.count(),0);
    assert.ok(!requests.includes('/web/login'));
    console.log('PASS mismatches, foreign links, unexpected statuses, missing average, changed columns and expired session');
    await goto('dashboard');
    const originalCount=requests.length;
    await p.evaluate(()=>{
      const grid=document.querySelector('.hierarchical_show2');
      grid.append(grid.firstElementChild);
      const counter=document.createElement('span');
      document.body.append(counter);
      for(let i=0;i<200;i++)counter.textContent=String(i);
    });
    await p.waitForFunction(()=>document.querySelector('qalam-academic-card').shadowRoot.textContent.includes('-9.33 pp'));
    await new Promise(resolve=>setTimeout(resolve,250));
    assert.equal(requests.length,originalCount);
    await p.evaluate(()=>document.querySelector('.card').closest('a').setAttribute('href','https://example.invalid/'));
    await p.waitForFunction(()=>document.querySelectorAll('qalam-academic-card').length===3);
    assert.equal(await p.locator('.card').first().locator('qalam-academic-card').count(),0);
    await p.waitForFunction(()=>[...document.querySelectorAll('qalam-academic-card')].every(n=>!n.shadowRoot.textContent.includes('Loading')));
    console.log('PASS reorder without rereading, unrelated changes and invalidated Dashboard link');
    await goto('results/','dynamic');
    const replacement=index('results',courses.slice(0,2));
    await p.evaluate(html=>{document.querySelector('#page_content_inner').replaceWith(
      new DOMParser().parseFromString(html,'text/html').querySelector('#page_content_inner'));},replacement);
    await host.nth(1).waitFor();
    await host.nth(1).getByText('Class gap · est.').waitFor();
    await semester.waitFor();
    assert.equal(await semester.count(),1);
    assert.equal(await host.count(),2);
    assert.deepEqual(errors,[]);
    console.log('PASS dynamic replacement, no duplicates or active content from inert pages');
  } finally {
    await ctx?.close();
    await fs.rm(tmp,{recursive:true,force:true});
  }
}
run().catch(e=>{console.error(e);process.exitCode=1});
