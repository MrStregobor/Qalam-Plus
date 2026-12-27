(() => {
  // Only these extra menu destinations were observed with the student shell.
  const services = new Set([
    '/load/page', '/load/rating', '/odoocms_security_refund/security_refund',
    '/fee/installments/form', '/scholarship/refund/requests'
  ]);
  function pageKind() {
    const path = location.pathname.replace(/\/$/,'');
    if (path.startsWith('/survey/')) return 'survey';
    if (services.has(path)) return 'service';
    if (!path.startsWith('/student/')) return null;
    if (path === '/student/update/record') return 'personal';
    if (path.startsWith('/student/course/')) return 'course';
    return path.match(/^\/student\/(dashboard|attendance|results)$/)?.[1] || 'student';
  }
  const system = matchMedia('(prefers-color-scheme: dark)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const original = new Map();
  let state, art, stamp, timer, menu, revision=0;
  const course = '.hierarchical_show2 a > .card, .hierarchical_show2 .md-card-hover';
  const survey = '.o_survey_start,.o_survey_finished,.o_survey_print,form[data-questions-layout="one_page"] .js_question-wrapper';
  const supportsIcons = kind => ['dashboard','attendance','results'].includes(kind);
  const props = ['--qp-blur','--qp-opacity','--qp-size'];
  function restore() {
    const root = document.documentElement;
    if (root) {
      if (supportsIcons(root.dataset.qpPage)) {
        document.querySelectorAll(course).forEach(card => QPCourseIcon.update(card,'off'));
      }
      delete root.dataset.qpPage;
      delete root.dataset.qpSkin;
      delete root.dataset.qpCompact;
      delete root.dataset.qpContrast;
      delete root.dataset.qpAccent;
      delete root.dataset.qpRows;
      delete root.dataset.qpMotion;
      for (const key of props) root.style.removeProperty(key);
    }
    art?.remove();
    stamp?.remove();
    clearTimeout(timer);
    for (const [header, color] of original) {
      if (!header.style.backgroundColor) header.style.setProperty('background-color',color,'important');
    }
    original.clear();
  }

  // A decorative mesh drawn locally, with no page data or external assets.
  function backdrop() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.id = 'qp-aurora';
    svg.setAttribute('viewBox','0 0 1500 950');
    svg.setAttribute('preserveAspectRatio','none');
    svg.setAttribute('aria-hidden','true');
    svg.setAttribute('fill','none');
    for (let i=0; i<38; i++) {
      const path = document.createElementNS(svg.namespaceURI,'path');
      path.setAttribute('d',`M -30 ${170+i*14} C 290 ${-145+i*14} 620 ${470-i*7} 985 ${170+i*2} S 1390 ${-35+i*12} 1560 ${-55+i*9}`);
      path.setAttribute('stroke-width','.75');
      svg.append(path);
    }
    return svg;
  }
  function updateStamp() {
    clearTimeout(timer);
    const date = new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Karachi',weekday:'long',
      day:'numeric',month:'long',year:'numeric'}).format(new Date());
    if (stamp.textContent !== date) stamp.textContent = date;
    const day = 86400000;
    timer = setTimeout(updateStamp,day - (Date.now() + 5 * 3600000) % day + 100);
  }
  function apply() {
    if (!state || !document.documentElement) return;
    const root = document.documentElement;
    const kind = pageKind();
    if (root.dataset.qpSkin && (kind !== root.dataset.qpPage || state.mode === 'original')) restore();

    const content = document.querySelector('#page_content_inner,#page_content > .page_content_inner') ||
      (kind === 'personal' && document.querySelector('#page_content > form#nationality_form')) ||
      (kind === 'service' && document.querySelector('#page_content > :is(#inner-page,#page_content) .md-card'));
    const bar = document.querySelector('#page_content > #top_bar');
    const ready = kind === 'survey' ? document.querySelector(survey) :
      kind && content && bar?.querySelector('#breadcrumbs') && document.querySelector('#header_main .uk-navbar') &&
      document.querySelector('#sidebar_main .menu_section') &&
      (kind !== 'dashboard' || content.querySelector(':scope > .md-card > .md-card-content h3.heading_a'));
    if (ready && kind !== 'survey') {
      menu ??= QPAppearance.createMenu();
      if (menu.host.parentElement !== bar) bar.append(menu.host);
      menu.show(state);
    } else {
      menu?.host.remove();
      menu = null;
    }
    if (!ready || state.mode === 'original') {
      if (root.dataset.qpSkin) restore();
      return;
    }
    root.dataset.qpPage = kind;
    const dark = state.mode === 'system' ? system.matches : state.mode === 'dark';
    root.dataset.qpSkin = dark ? 'dark' : 'light';
    root.toggleAttribute('data-qp-compact',state.compact);
    root.toggleAttribute('data-qp-contrast',state.contrast);
    root.dataset.qpAccent = state.accent;
    root.dataset.qpRows = state.rows;
    root.toggleAttribute('data-qp-motion',state.reducedMotion || reduce.matches);
    root.style.setProperty('--qp-blur',state.blur + 'px');
    root.style.setProperty('--qp-opacity',state.opacity + '%');
    root.style.setProperty('--qp-size',state.scale / 100);
    if (kind === 'survey') return;
    // Qalam sets an inline !important fill. Preserve it exactly for Original.
    for (const node of original.keys()) if (!node.isConnected) original.delete(node);
    if (kind === 'dashboard') for (const node of content.querySelectorAll('.hierarchical_show2 a > .card > .card-header.bg-primary')) {
      if (node.style.getPropertyPriority('background-color') !== 'important') continue;
      original.set(node,node.style.backgroundColor);
      node.style.removeProperty('background-color');
    }
    if (supportsIcons(kind)) content.querySelectorAll(course).forEach(card => QPCourseIcon.update(card,state.icons));
    if (!state.lines || state.contrast) art?.remove();
    else if (!art?.isConnected) {
      art = backdrop();
      document.body.append(art);
    }
    if (!state.date || !supportsIcons(kind) || bar.querySelector('#breadcrumbs li:nth-child(3)')) {
      stamp?.remove();
      clearTimeout(timer);
    } else if (stamp?.parentElement !== bar) {
      stamp?.remove();
      stamp = document.createElement('span');
      stamp.id = 'qp-today';
      updateStamp();
      bar.append(stamp);
    }
  }

  const structural = '#page_content,#page_content_inner,#header_main,#sidebar_main,#top_bar,#breadcrumbs,' +
    '#inner-page,#nationality_form,.md-card,.menu_section,.uk-navbar,.page_content_inner,.md-card-content,.heading_a,.hierarchical_show2,.card-header,.md-card-hover,' +
    '.o_survey_start,.o_survey_finished,.o_survey_print,.js_question-wrapper,form[data-questions-layout="one_page"]';
  const observer = new MutationObserver(records => {
    if (document.documentElement?.dataset.qpPage && pageKind() !== document.documentElement.dataset.qpPage) return apply();
    // Never rescan the portal in response to our own badges, panels or artwork.
    for (const record of records) {
      if (record.type !== 'childList') continue;
      for (const nodes of [record.addedNodes,record.removedNodes]) {
        for (const n of nodes) {
          if (n.nodeType !== 1 || n.id === 'qp-aurora' || n.id === 'qp-today') continue;
          if (n.localName === 'qalam-appearance') {
            if (nodes === record.removedNodes && menu?.host === n && !n.isConnected) return apply();
            continue;
          }
          if (n.localName.startsWith('qalam-')) continue;
          if (n.matches(structural) || (n.firstElementChild && n.querySelector(structural))) return apply();
        }
      }
    }
    if (!supportsIcons(document.documentElement?.dataset.qpPage)) return;
    // A semester switch can reuse an existing card and replace just its text.
    const affected = new Set();
    for (const r of records) {
      const node = r.target.nodeType === 1 ? r.target : r.target.parentElement;
      if (!node?.closest?.('.card-header,.card-text,h6,.md-card-hover > a')) continue;
      if (r.type === 'childList' && [...r.addedNodes,...r.removedNodes].every(n=>n.localName === 'qalam-course-icon')) continue;
      const card = node.closest(course);
      if (card) affected.add(card);
    }
    affected.forEach(card => QPCourseIcon.update(card,state.icons));
  });
  function start() {
    observer.observe(document,{childList:true,subtree:true,characterData:true});
    const current = ++revision;
    QPDisplay.read().then(value => {
      if (current !== revision) return;
      state = value;
      apply();
    }).catch(()=>{if(current === revision) restore();});
  }
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes[QPDisplay.key]) return;
    revision++;
    state = QPDisplay.normalize(changes[QPDisplay.key].newValue);
    apply();
  });
  system.addEventListener('change',apply);
  reduce.addEventListener('change',apply);
  window.addEventListener('popstate',apply);
  window.addEventListener('pagehide',()=>{observer.disconnect();clearTimeout(timer);});
  window.addEventListener('pageshow',e=>{if(e.persisted){start();if(stamp?.isConnected)updateStamp();}});
  start();
})();
