(() => {
  const paths = {
    '/student/dashboard': 'dashboard',
    '/student/attendance': 'attendance',
    '/student/results/': 'results',
    '/student/results': 'results',
  };
  const path = location.pathname;
  const detail = path.match(/^\/student\/course\/(gradebook|attendance)\/(\d+)$/);
  const view = detail?.[1] === 'gradebook' ? 'book' : detail ? 'register' : paths[path];
  if (!view || globalThis.qpAcademicMounted) return;
  globalThis.qpAcademicMounted = true;
  const mounted = new Map();
  let gradeBadges = [], semesterHost;
  let session, timer, previous, midnight, currentDetail, sheet;
  const concurrency = 3;
  function removeBadges() {
    for (const badge of gradeBadges) badge.remove();
    gradeBadges = [];
  }

  // Parse in an inert template. Never adopt nodes, scripts or URLs from the response.
  async function read(url, signal) {
    const response = await fetch(location.origin + url, {
      mode:'same-origin', credentials:'same-origin', redirect:'manual',
      cache:'no-store', referrerPolicy:'no-referrer',
      signal:AbortSignal.any([signal, AbortSignal.timeout(25000)]),
    });
    if (response.type === 'opaqueredirect' || [401,403].includes(response.status))
      throw Error('session');
    if (response.status === 429) throw Error('limit');
    if (!response.ok || response.url !== location.origin + url ||
        !/^text\/html\b/i.test(response.headers.get('content-type') || '')) throw Error('page');
    const html = await response.text();
    signal.throwIfAborted();
    const template = document.createElement('template');
    template.innerHTML = html;
    if (!template.content.querySelector('#page_content_inner')) throw Error('session');
    return template.content;
  }

  function mount(card) {
    const host = document.createElement('qalam-academic-card');
    host.dataset.page = view;
    const root = host.attachShadow({mode:'closed'});
    root.adoptedStyleSheets = [sheet];
    if (view === 'register') card.node.querySelector(':scope > .md-card').before(host);
    else card.node.append(host);
    const data = { credits:card.credits };
    const update = patch => {
      Object.assign(data, patch);
      if (host.isConnected && location.pathname === path) QPA.render(root, view, data);
    };
    mounted.set(card.node, { host, root, update });
    update({});
    return update;
  }

  // Revalidate the native course link, components, codes and rows every time.
  // Only matching metadata for this exact mounted document is reused.
  function refreshDetail() {
    const { grade, record, match, node } = currentDetail;
    const { update } = mounted.get(node);
    removeBadges();
    if (view === 'book') {
      let results = null;
      try { results = QPA.readResults(document,grade); } catch { /* unavailable */ }
      currentDetail.valid = Boolean(results);
      if (results) gradeBadges = QPA.annotate(results, grade.credits, sheet);
      update({results, attendance:results ? currentDetail.history : null, credits:grade.credits});
      return;
    }
    let attendance = null;
    try { attendance = QPA.readAttendance(document,record); } catch { /* unavailable */ }
    update({attendance, credits:match ? grade.credits : null});
  }

  async function populate(cards, controller) {
    const signal = controller.signal;
    const updates = cards.map(mount);
    function halt(e) {
      if (signal.aborted || !['session','limit'].includes(e.message)) return;
      controller.abort();
      removeBadges();
      currentDetail = null;
      const error = e.message === 'limit' ? 'N/A · Qalam is busy. Try later.' :
        'N/A · check your Qalam session and refresh.';
      updates.forEach(update => update({error}));
    }
    // Dashboard cards link to course info. Resolve detail URLs from the actual
    // Attendance and Results index links, never by rewriting the course URL.
    async function index(kind) {
      if (view === kind) return new Map(cards.map(c=>[c.id,c]));
      try {
        const url = kind === 'results' ? '/student/results/' : '/student/attendance';
        const doc = await read(url,signal);
        // Drop detached DOM references as soon as the list is validated.
        return new Map(QPA.cards(doc,kind).map(({node,...item})=>[item.id,item]));
      } catch(e) { halt(e); return new Map(); }
    }
    const [att, grades] = await Promise.all([
      view === 'results' ? new Map() : index('attendance'), index('results')
    ]);
    if (signal.aborted || location.pathname !== path) return;
    if (detail) {
      // Restrict the internal panel to the same active course across both lists.
      const id = detail[2];
      const grade = grades.get(id), record = att.get(id);
      const update = updates[0];
      if ((view === 'book' ? grade : record)?.path !== path) {
        update({error:'Course details unavailable. Check that this course is active.'});
        return;
      }
      const match = QPA.matches(record, grade);
      const {node,tabs} = cards[0];
      if (!node.isConnected || !tabs.isConnected) return;
      currentDetail = {node, tabs, grade, record, match, history:null};
      refreshDetail();
      if (view === 'book' && match) {
        try {
          const doc = await read(record.path,signal);
          if (signal.aborted || location.pathname !== path || !tabs.isConnected) return;
          const history = QPA.readAttendance(doc,record);
          currentDetail.history = history;
          const { root } = mounted.get(node);
          if (currentDetail.valid) QPA.appendHistory(root,history);
        } catch(e) { halt(e); }
      }
      return;
    }
    const jobs = [], courses = [];
    function queue(card,i,kind,sources,parse) {
      const update = updates[i];
      const source = sources.get(card.id);
      const grade = grades.get(card.id);
      const credits = QPA.matches(card,grade) && (view !== 'dashboard' || grade.credits === card.credits)
        ? grade.credits : null;
      if (!QPA.matches(card,source)) return update({[kind]:null,credits});
      jobs.push(async () => {
        let value = null;
        try {
          const doc = await read(source.path,signal);
          value = parse(doc,source);
          if (view === 'results' && QPA.shares(value,credits)) {
            courses.push({id:card.id,term:card.term,credits,score:QPA.subject(value,credits)});
          }
        } catch(e) { halt(e); }
        if (!signal.aborted) update({[kind]:value,credits});
      });
    }
    // Give the first visible row its attendance, then its grades. Workers keep
    // pulling jobs without waiting for a slow response in the previous row.
    for (let i=0;i<cards.length;i+=concurrency) {
      const group = cards.slice(i,i+concurrency);
      if (view !== 'results') group.forEach((c,j)=>queue(c,i+j,'attendance',att,QPA.readAttendance));
      if (view !== 'attendance') group.forEach((c,j)=>queue(c,i+j,'results',grades,QPA.readResults));
    }
    let next = 0;
    async function worker() {
      while (next < jobs.length && !signal.aborted && location.pathname === path) await jobs[next++]();
    }
    await Promise.all(Array.from({length:Math.min(concurrency,jobs.length)},worker));
    if (view === 'results' && !signal.aborted && location.pathname === path && courses.length === cards.length) {
      const pane = cards[0].node.closest('#tabs_anim1 > li:first-child');
      if (!pane?.isConnected || pane.querySelectorAll('.hierarchical_show2 .md-card-hover').length !== courses.length ||
          !cards.every(c => pane.contains(c.node))) return;
      const summary = QPA.semester(courses);
      if (!summary) return;
      semesterHost = document.createElement('qalam-semester');
      const root = semesterHost.attachShadow({mode:'closed'});
      root.adoptedStyleSheets = [sheet];
      root.append(QPA.semesterView(summary));
      pane.prepend(semesterHost);
    }
  }

  function clear() {
    session?.abort();
    semesterHost?.remove();
    semesterHost = null;
    currentDetail = null;
    removeBadges();
    for (const {host} of mounted.values()) host.remove();
    mounted.clear();
    previous = null;
  }
  function refresh() {
    if (location.pathname !== path) return clear();
    let cards;
    if (detail) {
      const node = document.querySelector('#page_content_inner');
      const panel = node?.querySelector(':scope > .md-card');
      const tabs = panel?.querySelector('#tabs_anim1');
      if (!tabs) return clear();
      if (mounted.get(node)?.host.parentNode === node && previous === tabs) {
        if (currentDetail && !session.signal.aborted) refreshDetail();
        return;
      }
      cards = [{node,tabs,id:detail[2]}];
    } else {
      try { cards = QPA.cards(document,view); } catch { return clear(); }
    }
    const fingerprint = detail ? cards[0].tabs : JSON.stringify(cards.map(c => [c.id,c.code,c.term,c.credits]).sort());
    if (previous === fingerprint && cards.every(c => mounted.get(c.node)?.host.parentNode === c.node)) return;
    clear();
    previous = fingerprint;
    if (!cards.length) return;
    session = new AbortController();
    populate(cards,session);
  }
  function schedule(mutations) {
    if (Array.isArray(mutations) && !mutations.some(relevant)) return;
    // Coalesce a burst without postponing refresh indefinitely on a busy page.
    if (timer == null) timer = setTimeout(()=>{ timer = null; refresh(); },40);
  }
  const watched = detail ? '#tabs_anim1,.uk-tab,h3' :
    view === 'dashboard' ? '.card,a:has(> .card)' : '#tabs_anim1';
  function relevant(m) {
    const target = m.target.nodeType === 1 ? m.target : m.target.parentElement;
    const changed = [...m.addedNodes,...m.removedNodes];
    if (changed.length && changed.every(n=>n.localName?.startsWith('qalam-') || n.id === 'qp-aurora' || n.id === 'qp-today'))
      return [...m.removedNodes].some(n=>n.localName==='qalam-academic-card');
    if (changed.some(n=>n.nodeType === 1 &&
        (n.id === 'page_content_inner' || n.matches(watched) || (n.firstElementChild && n.querySelector(watched))))) return true;
    if (!target?.closest('#page_content_inner')) return false;
    return Boolean(target.closest(watched));
  }
  const observer = new MutationObserver(schedule);
  // Pakistan observes UTC+05:00. Update calendar labels without losing input or reloading data.
  function updateAges() {
    clearTimeout(midnight);
    for (const {root} of mounted.values()) QPA.refreshDates(root);
    const day = 86400000;
    midnight = setTimeout(updateAges, day - (Date.now() + 5 * 3600000) % day + 100);
  }
  // Feature switches stop the associated page reads, including work in flight.
  const feature = { dashboard:'dashboardCards', attendance:'attendanceCards', register:'attendanceCards',
    results:'resultCards', book:'resultCards' }[view];
  let active = false, visible = true, revision = 0;
  function setActive(next) {
    if (active === next) return;
    active = next;
    if (!active) {
      observer.disconnect();
      clearTimeout(midnight);
      clearTimeout(timer);
      timer = null;
      window.removeEventListener('popstate',schedule);
      clear();
      return;
    }
    if (!sheet) {
      sheet = new CSSStyleSheet();
      sheet.replaceSync(QPA.style);
    }
    updateAges();
    observer.observe(document.body, {childList:true,subtree:true,characterData:true,
      attributes:true,attributeFilter:['href']});
    window.addEventListener('popstate',schedule);
    refresh();
  }
  async function readPreference() {
    const current = ++revision;
    const settings = await QPDisplay.read().catch(()=>null);
    if (visible && current === revision && settings) setActive(settings[feature]);
  }
  chrome.storage.onChanged.addListener((changes,area)=>{
    if (area !== 'local' || !changes[QPDisplay.key]) return;
    revision++;
    if (visible) setActive(QPDisplay.normalize(changes[QPDisplay.key].newValue)[feature]);
  });
  document.addEventListener('visibilitychange', () => {
    if (active && !document.hidden) updateAges();
  });
  window.addEventListener('pagehide', () => {visible=false;setActive(false);});
  window.addEventListener('pageshow', e => {if(e.persisted){visible=true;readPreference();}});
  readPreference();
})();
