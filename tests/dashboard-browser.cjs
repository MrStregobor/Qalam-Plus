const {service,samples}=require('./fixtures/services.cjs');
const {wrap}=require('./fixtures/portal.cjs');
// Use the unmodified package and offline, invented records exclusively.
const {chromium}=require('playwright');
const {dashboard,roster}=require('./fixtures/dashboard.cjs');
const {detail,index}=require('./fixtures/academic.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const origin='https://qalam.nust.edu.pk';
const pkg=path.resolve(__dirname,'../extension');
async function run(){
  const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'qp-theme-'));
  let ctx;
  try {
    ctx=await chromium.launchPersistentContext(tmp,{
      executablePath:process.env.BRAVE||'/usr/bin/brave-browser',headless:true,offline:true,
      ignoreDefaultArgs:['--disable-extensions'],viewport:{width:1520,height:1170},
      args:['--disable-background-networking','--disable-sync','--no-first-run',
        '--host-resolver-rules=MAP * ~NOTFOUND','--disable-extensions-except='+pkg,'--load-extension='+pkg]
    });
    const errors=[];
    let backgroundReads=0;
    const worker=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker',{timeout:8000});
    const extensionURL=new URL(worker.url()).host;
    await ctx.route('**/*',async route=>{
      const request=route.request(), url=new URL(request.url());
      if(url.protocol==='chrome-extension:' && url.host===extensionURL)return route.continue();
      if(url.origin!==origin||request.method()!=='GET'){errors.push('external request');return route.abort()}
      const key=url.pathname, sub=key.match(/^\/student\/course\/(attendance|gradebook)\/(\d+)$/);
      if(!request.isNavigationRequest())backgroundReads++;
      let body=service(key);
      if(key==='/student/dashboard')body=dashboard();
      if(key==='/student/results')body=index('results',roster);
      if(key==='/student/results/')body=wrap(index('results',roster),'results');
      if(key==='/student/profile')body=dashboard('<div id="page_content_inner"><div id="user_profile"><form id="student_profile_update"><div class="md-card"><div class="user_heading">Example</div><div class="user_content"><input class="md-input" value="Sample" readonly><select class="md-input" disabled><option>Sample</option></select></div></div></form></div></div>','Profile');
      if(key==='/student/enrolled/courses')body=dashboard('<div id="page_content_inner"><div class="md-card md-card-hover"><div class="md-card-head"><span class="uk-badge uk-badge-danger">Sample</span></div></div></div>','Courses');
      if(key==='/student/qa/feedback'){
        const html=await fs.readFile(path.join(__dirname,'fixtures/list.html'),'utf8');
        body=dashboard('<div id="page_content_inner"><div class="md-card"><div class="md-card-content">'+html.slice(html.indexOf('<h1>'))+'</div></div></div>','QA Feedback');
      }
      if(key==='/student/notifications')body=dashboard('<div class="page_content_inner"><h1>Notifications</h1></div>','Notifications');
      if(key==='/survey/Course/5')body=await fs.readFile(path.join(__dirname,'fixtures/survey.html'),'utf8');
      if(key==='/extension/schema.js')return route.fulfill({contentType:'text/javascript',path:path.join(pkg,'schema.js')});
      if(key==='/student/attendance')body=wrap(index('attendance',roster),'attendance');
      if(sub){
        const course=roster.find(c=>c[0]===+sub[2]);
        body=detail(sub[1],course).replace(/2030-05-(\d\d)/g,(_,day)=>
          new Date(Date.now()+5*3600000-(10-Number(day))*86400000).toISOString().slice(0,10));
        body=wrap(body,sub[1],course);
      }
      if(!body){errors.push('unknown route');return route.abort()}
      return route.fulfill({contentType:'text/html',body});
    });
    const page=await ctx.newPage(),popup=await ctx.newPage();
    for(const p of [page,popup]){
      p.on('pageerror',e=>errors.push(e.message));
      p.setDefaultTimeout(5000);
    }
    const shot=async(name,target=page)=>{if(process.env.QP_OUTPUT)await target.screenshot({
      path:path.join(process.env.QP_OUTPUT,name+'.png'),fullPage:target===popup,animations:'disabled'})};
    const skin=mode=>page.locator('html[data-qp-skin="'+mode+'"]').waitFor({state:'attached'});
    const bar=async()=>{
      const colors=await page.evaluate(()=>{
        const css=s=>getComputedStyle(document.querySelector(s));
        return [css('#breadcrumbs').backgroundColor,css('#breadcrumbs li a').backgroundColor,
          css('#breadcrumbs .material-icons').color,css('#qp-today').color,css('#top_bar').backgroundColor];
      });
      assert.deepEqual(colors.slice(0,2),['rgba(0, 0, 0, 0)','rgba(0, 0, 0, 0)']);
      assert.equal(colors[2],colors[3]);
      assert.notEqual(colors[4],'rgb(255, 255, 255)');
    };
    const mode=async m=>{await popup.locator('[value="'+m+'"]').check();if(m==='original')
      await page.locator('html[data-qp-skin]').waitFor({state:'detached'});};
    const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1 &&
      [...document.querySelectorAll('.card,.user_heading_dash,.hierarchical_show2,qalam-academic-card')].every(n=>n.scrollWidth<=n.clientWidth+2)));
    await page.goto(origin+'/student/dashboard');
    await skin('dark');
    await bar();
    await page.waitForFunction(()=>document.querySelectorAll('qalam-academic-card').length===6 &&
      [...document.querySelectorAll('qalam-academic-card')].every(h=>h.offsetHeight>=75));
    assert.equal(await page.locator('.card-header.bg-primary span').count(),6);
    await page.locator('#sidebar_main_toggle').click();
    await page.locator('body.sidebar_main_active').waitFor();
    await page.mouse.move(0,0);
    await shot('dashboard-dark');await fit();
    assert.equal(await page.locator('#qp-aurora').count(),1);
    assert.equal(await page.locator('.card-header').first().evaluate(n=>n.style.backgroundColor),'');
    assert.equal(await page.locator('.card').first().evaluate(n=>n.closest('a').getAttribute('href')),'/student/course/info/1');
    await page.getByText('Enrollments',{exact:true}).click();
    assert.ok(await page.locator('.submenu_trigger.open ul').isVisible());
    await page.getByText('Enrollments',{exact:true}).click();
    await page.getByLabel('Account').click();
    assert.ok(await page.locator('.uk-dropdown.open').isVisible());
    await page.getByLabel('Account').click();
    await page.locator('#sidebar_main_toggle').click();
    await shot('dashboard-collapsed');
    console.log('PASS Dashboard navigation, original links, six closed-shadow courses and native menus');
    await popup.setViewportSize({width:342,height:520});
    await popup.goto('chrome-extension://'+extensionURL+'/appearance.html');
    await popup.locator('[value=dark]:checked').waitFor({state:'attached'});
    assert.ok(await popup.evaluate(()=>document.documentElement.scrollHeight<=600));
    assert.equal(await popup.locator('#icons').inputValue(),'initials');
    await shot('dashboard-settings',popup);
    const appearance=page.locator('#top_bar > qalam-appearance');
    const checkEntry=async()=>{
      await appearance.waitFor();
      assert.equal(await appearance.count(),1);
      assert.ok(await appearance.evaluate(el=>{
        const r=el.getBoundingClientRect();
        return r.width>=90 && r.right<=innerWidth && r.height>=28 &&
          document.querySelector('#breadcrumbs').getBoundingClientRect().right<=r.left &&
          document.elementFromPoint(r.left+8,r.top+8)===el;
      }));
    };
    await checkEntry();
    await appearance.click();
    const openMenu=page.locator('qalam-appearance[data-open]');
    await openMenu.waitFor();
    await page.mouse.move(0,0);
    await shot('appearance-menu');
    await page.keyboard.press('ArrowRight');await skin('light');
    await popup.locator('[value=light]:checked').waitFor({state:'attached'});
    await page.keyboard.press('Escape');await openMenu.waitFor({state:'detached'});
    await mode('original');await checkEntry();
    await page.reload();await checkEntry();
    await appearance.click();await openMenu.waitFor();
    await page.keyboard.press('ArrowRight');await skin('dark');
    await page.keyboard.press('Escape');await openMenu.waitFor({state:'detached'});
    await page.setViewportSize({width:360,height:740});
    await checkEntry();await appearance.click();await openMenu.waitFor();await shot('appearance-mobile');
    await page.keyboard.press('Escape');await openMenu.waitFor({state:'detached'});
    await page.evaluate(()=>document.querySelector('qalam-appearance').remove());
    await checkEntry();
    await page.setViewportSize({width:1520,height:1170});
    console.log('PASS in-page Appearance, popup sync, Original recovery, mobile fit and button replacement');
    await mode('light');await skin('light');
    await bar();
    await page.locator('#sidebar_main_toggle').click();await page.mouse.move(0,0);
    await shot('dashboard-light');await fit();
    await page.locator('#sidebar_main_toggle').click();
    await mode('system');
    await page.emulateMedia({colorScheme:'dark'});await skin('dark');
    await page.setViewportSize({width:390,height:928});
    await shot('dashboard-mobile');await fit();
    for (const card of await page.locator('.card').all()) {
      await card.evaluate(n=>n.scrollIntoView({block:'center'}));
      assert.ok(await card.evaluate(n=>{
        const r=n.getBoundingClientRect();
        return r.top>=88 && r.bottom<=innerHeight &&
          n.contains(document.elementFromPoint(r.left+24,r.top+22));
      }));
    }
    await shot('mobile-scroll');
    await page.evaluate(()=>scrollTo(0,0));
    await page.emulateMedia({colorScheme:'light',reducedMotion:'reduce'});await skin('light');
    console.log('PASS dark, light and system settings, open and closed navigation, mobile fit');
    await popup.locator('#contrast').check();await popup.locator('#compact').check();
    await popup.locator('#scale').fill('125');await popup.locator('#blur').fill('0');
    await popup.locator('#opacity').fill('90');
    await page.waitForFunction(()=>document.documentElement.hasAttribute('data-qp-contrast') &&
      document.documentElement.hasAttribute('data-qp-compact')&&document.documentElement.style.getPropertyValue('--qp-opacity')==='90%');
    await popup.reload();await popup.locator('#contrast:checked').waitFor();
    assert.equal(await popup.locator('#blur').inputValue(),'0');
    assert.equal(await popup.locator('#scale').inputValue(),'125');
    for(const width of [360,760,1024,1366,1920]){
      await page.setViewportSize({width,height:860});await fit();
    }
    await mode('original');
    assert.equal(await page.locator('#breadcrumbs').evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(255, 255, 255)');
    assert.equal(await page.locator('qalam-course-icon').count(),0);
    assert.equal(await page.locator('#qp-today,#qp-aurora').count(),0);
    assert.equal(await page.locator('.card-header').first().evaluate(n=>n.style.getPropertyPriority('background-color')),'important');
    await popup.getByText('Reset appearance').click();await skin('dark');
    await bar();
    const icons=page.locator('qalam-course-icon');
    const sets=()=>icons.evaluateAll(nodes=>nodes.map(n=>[n.dataset.shape,n.closest('.card').style.getPropertyValue('--qp-tile')]));
    const initial=await sets();
    assert.deepEqual(initial.map(x=>x[0]),['DS','AG','VC','RM','CC','SM']);
    await page.evaluate(()=>{
      const grid=document.querySelector('.card').closest('.hierarchical_show2');
      grid.append(grid.firstElementChild);
    });
    assert.deepEqual(await sets(),initial.slice(1).concat([initial[0]]));
    const choice=popup.locator('#icons');
    await choice.selectOption('geometry');
    await page.waitForFunction(()=>document.querySelectorAll('qalam-course-icon svg').length===6);
    await choice.selectOption('off');
    await icons.first().waitFor({state:'detached'});
    await popup.reload();
    await popup.waitForFunction(()=>document.querySelector('#icons').value==='off');
    await choice.selectOption('initials');
    await icons.first().waitFor();
    await page.evaluate(()=>{document.querySelector('.card-header>span').firstChild.data='Optics and Wave Physics'});
    await page.waitForFunction(()=>document.querySelector('qalam-course-icon')?.dataset.initials==='OWP');
    assert.equal(await icons.count(),6);
    await page.evaluate(()=>{
      const grid=document.querySelector('.card').closest('.hierarchical_show2');
      const extra=grid.firstElementChild.cloneNode(true);
      extra.querySelector('a').setAttribute('href','#sample');
      extra.querySelector('.card-header span').textContent='History of Science and Technology';
      extra.querySelector('.sub-heading').textContent='NEW-700';
      extra.querySelector('qalam-academic-card')?.remove();
      grid.append(extra);
    });
    await page.waitForFunction(()=>document.querySelectorAll('qalam-course-icon')[6]?.dataset.initials==='HST');
    assert.equal(await icons.count(),7);
    await page.evaluate(()=>document.querySelector('.card').closest('.hierarchical_show2').lastElementChild.remove());
    console.log('PASS white breadcrumb regression, title updates, reordered and extra courses, popup sizing and icon settings');
    await page.evaluate(()=>{const c=document.querySelector('.card-header');const clone=c.cloneNode(true);
      clone.style.setProperty('background-color','#112b4f','important');c.replaceWith(clone)});
    await page.waitForFunction(()=>!document.querySelector('.card-header').style.backgroundColor);
    assert.equal(await page.locator('#qp-today').count(),1);
    console.log('PASS high contrast, text scaling, glass controls, persistence, restoration and replacement');
    const resize=width=>page.setViewportSize({width,height:940});
    for(const kind of ['attendance','results']){
      await resize(1440);
      await page.goto(origin+'/student/'+kind+(kind==='results'?'/':''));
      await skin('dark');await bar();await checkEntry();
      await page.waitForFunction(()=>document.querySelectorAll('qalam-academic-card').length===6 &&
        [...document.querySelectorAll('qalam-academic-card')].every(h=>h.offsetHeight>70));
      if(kind==='results')await page.locator('qalam-semester').waitFor();
      assert.deepEqual(await icons.evaluateAll(list=>list.map(n=>n.dataset.initials)),initial.map(x=>x[0]));
      assert.equal(await page.locator('.md-card-hover').first().evaluate(n=>n.style.getPropertyValue('--qp-tile')),initial[0][1]);
      const host=page.locator('qalam-academic-card').first();
      assert.equal(await host.evaluate(n=>getComputedStyle(n).colorScheme),'dark');
      await shot(kind+'-dark');await fit();
      await page.locator('.uk-tab a').last().click();
      assert.ok(!await host.isVisible());
      await page.locator('.uk-tab a').first().click();
      assert.ok(await host.isVisible());
      await resize(365);await fit();await shot(kind+'-mobile');
      await choice.selectOption('off');await icons.first().waitFor({state:'detached'});await fit();
      await choice.selectOption('initials');await icons.first().waitFor();
      await mode('light');await skin('light');await resize(1340);await shot(kind+'-light');
      assert.equal(await host.evaluate(n=>getComputedStyle(n).colorScheme),'light');
      await mode('original');
      assert.equal(await icons.count(),0);
      assert.equal(await page.locator('.md-card-hover h6').first().evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(23, 46, 80)');
      await mode('dark');await skin('dark');
      console.log('PASS '+kind+' shell, matching icons, native tabs, light, dark, Original and mobile');
    }
    await page.locator('.md-card-hover a').first().click();
    await skin('dark');
    await page.locator('qalam-mark-gap').first().waitFor();
    const row=page.locator('.js-toggle-children-row').first();
    await row.click();await page.locator('.table-child-row.expanded').first().waitFor();
    await page.mouse.move(0,0);await resize(1440);
    await shot('gradebook-dark');
    assert.equal(await page.locator('#qp-today').count(),0);
    await resize(365);await fit();await checkEntry();await shot('gradebook-mobile');
    const scroll=page.locator('.uk-overflow-container').first();
    assert.ok(await scroll.evaluate(n=>{n.scrollLeft=n.scrollWidth;return n.scrollLeft>0}));
    await mode('light');await skin('light');await resize(1440);await shot('gradebook-light');
    assert.ok(await page.locator('.table-child-row.expanded').first().isVisible());
    await row.click();
    assert.equal(await page.locator('.table-child-row.expanded').count(),0);
    await mode('dark');await skin('dark');
    await page.locator('a.md-btn[href*="/attendance/"]').click();
    await skin('dark');
    await page.waitForFunction(()=>document.querySelector('qalam-academic-card')?.offsetHeight>170);
    await page.mouse.move(0,0);await shot('register-dark');
    const records=page.locator('#tabs_anim1>li.uk-active tbody tr');
    assert.equal(await records.count(),10);
    assert.notEqual(await records.first().evaluate(n=>getComputedStyle(n).color),await records.last().evaluate(n=>getComputedStyle(n).color));
    await page.locator('.uk-tab a').nth(1).click();assert.equal(await records.count(),20);
    await popup.locator('#scale').fill('125');await popup.locator('#contrast').check();await popup.locator('#compact').check();
    await resize(365);await fit();await shot('register-mobile');
    await popup.getByText('Reset appearance').click();
    console.log('PASS course navigation, expandable Grade Book, attendance statuses, lab and lecture tabs');
    for(const [path,selector] of [['profile','.user_content'],['enrolled/courses','.md-card-head'],
      ['class/schedule','.cd-schedule__top-info span'],['qa/feedback','.classCards .md-list-heading']]){
      await page.goto(origin+'/student/'+path);await skin('dark');
      const expected=path==='class/schedule'?'rgb(190, 190, 198)':'rgb(247, 247, 248)';
      assert.equal(await page.locator(selector).first().evaluate(n=>getComputedStyle(n).color),expected,path);
      if(path==='profile'){
        await mode('light');await skin('light');
        assert.equal(await page.locator('input[readonly]').inputValue(),'Sample');
        assert.ok(await page.locator('select').isDisabled());
        await mode('dark');await skin('dark');
      }
    }
    console.log('PASS shared profile, enrollment, schedule and feedback surfaces');
    await page.goto(origin+'/student/notifications');await skin('dark');
    await page.locator('#sidebar_main').evaluate(n=>n.remove());
    await page.locator('html[data-qp-skin]').waitFor({state:'detached'});
    await page.goto(origin+'/survey/Course/5');await skin('dark');
    assert.equal(await appearance.count(),0);
    const matrix=page.locator('td.o_survey_matrix_btn');
    await matrix.first().click();
    const selectedColor=()=>matrix.first().evaluate(n=>getComputedStyle(n).backgroundColor);
    assert.equal(await selectedColor(),'rgb(201, 185, 248)');
    await page.mouse.move(0,0);
    assert.equal(await selectedColor(),'rgb(201, 185, 248)');
    await mode('light');await skin('light');await mode('original');
    assert.equal(await page.locator('input:checked').count(),1);
    assert.deepEqual(await page.evaluate(()=>[window.starts,window.submissions]),[0,0]);
    await mode('dark');await page.goto(origin+'/student/results');
    await page.locator('qalam-academic-card').first().waitFor({state:'attached'});
    assert.equal(await page.locator('html[data-qp-skin],#qp-today,#qp-aurora').count(),0);
    await resize(1260);
    await page.emulateMedia({reducedMotion:'no-preference'});
    await popup.locator('summary').click();
    for(const route of Object.keys(samples)){
      await page.goto(origin+route);
      await skin('dark');await checkEntry();
      const whites=await page.evaluate(()=>[...document.querySelectorAll('#page_content *, .uk-datepicker, .uk-datepicker a')]
        .filter(n=>n.getClientRects().length && getComputedStyle(n).backgroundColor==='rgb(255, 255, 255)')
        .map(n=>n.localName+'.'+n.className));
      assert.deepEqual(whites,[],route);
      if(route==='/student/invoices'){
        assert.equal(await page.locator('th').first().evaluate(n=>getComputedStyle(n).textAlign),'start');
        await shot('invoices');
        await page.locator('td a').first().click();
        await page.locator('.uk-modal').waitFor();
        assert.equal(await page.locator('.uk-modal-dialog').evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(17, 17, 19)');
        await page.locator('.uk-modal-close').click();
        const pad=()=>page.locator('td').first().evaluate(n=>getComputedStyle(n).paddingTop);
        await popup.locator('#rows').selectOption('tight');
        await page.locator('html[data-qp-rows=tight]').waitFor({state:'attached'});
        assert.equal(await pad(),'6px');
        await popup.locator('#rows').selectOption('roomy');
        await page.locator('html[data-qp-rows=roomy]').waitFor({state:'attached'});
        assert.equal(await pad(),'15px');
        await mode('original');
        assert.equal(await pad(),'12px');
        assert.equal(await page.locator('td a').first().evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(255, 255, 255)');
        await mode('dark');await skin('dark');
      }
      if(route==='/student/class/schedule'){
        assert.equal(await page.locator('.cd-schedule__name').evaluate(n=>getComputedStyle(n).color),'rgb(255, 255, 255)');
        assert.match(await page.locator('.cd-schedule__event a').evaluate(n=>getComputedStyle(n).backgroundImage),/gradient/);
      }
      if(route==='/load/rating'){
        await page.locator('textarea').fill('Synthetic draft');
        await mode('light');await skin('light');
        assert.equal(await page.locator('textarea').inputValue(),'Synthetic draft');
        assert.ok(await page.locator('select').isDisabled());
        await mode('dark');await skin('dark');
      }
    }
    console.log('PASS 11 service and student layouts, white surface audit, form preservation, modal and row spacing');
    await popup.locator('#accent').selectOption('mint');
    await popup.locator('#reducedMotion').check();
    await popup.locator('#lines').uncheck();await popup.locator('#date').uncheck();
    await popup.locator('#resultCards').uncheck();
    await popup.locator('#dashboardCards').uncheck();
    await popup.locator('#attendanceCards').uncheck();
    await popup.reload();await popup.locator('summary').click();
    assert.equal(await popup.locator('#accent').inputValue(),'mint');
    assert.equal(await popup.locator('#resultCards').isChecked(),false);
    assert.ok(await popup.evaluate(()=>getComputedStyle(document.body).backgroundRepeat.split(',').every(s=>s.trim()==='no-repeat')));
    await shot('more-settings',popup);
    for(const [path,flag] of [['results/','resultCards'],['dashboard','dashboardCards'],['attendance','attendanceCards']]){
      const before=backgroundReads;
      await page.goto(origin+'/student/'+path);await skin('dark');
      await page.locator('html[data-qp-motion][data-qp-accent=mint]').waitFor({state:'attached'});
      assert.equal(await page.locator('qalam-academic-card,#qp-aurora,#qp-today').count(),0);
      assert.equal(backgroundReads,before);
      assert.equal(await page.locator('#sidebar_main a').first().evaluate(n=>getComputedStyle(n).transitionDuration),'0s');
      await popup.locator('#'+flag).check();
      await page.locator('qalam-academic-card').first().waitFor({state:'attached'});
      await popup.locator('#'+flag).uncheck();
      await page.locator('qalam-academic-card').first().waitFor({state:'detached'});
    }
    await popup.getByText('Reset appearance').click();
    await page.locator('#qp-today').waitFor();
    await page.locator('qalam-academic-card').first().waitFor();
    assert.equal(await page.locator('#qp-aurora').count(),1);
    console.log('PASS accent, reduced motion, decorations, per-page academic read controls and reset');
    assert.deepEqual(errors,[]);
    console.log('PASS notifications, shell removal, survey selection preservation and unsupported layout guard');
  }finally{await ctx?.close();await fs.rm(tmp,{recursive:true,force:true})}
}
run().catch(e=>{console.error(e);process.exitCode=1});
