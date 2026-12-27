(() => {
  const all = (root, selector) => [...root.querySelectorAll(selector)];
  function check(ok) {
    if (!ok) throw Error('Unrecognized Qalam data');
  }
  function one(root, selector) {
    const found = all(root, selector);
    check(found.length === 1);
    return found[0];
  }
  const text = e => e.textContent.trim().replace(/\s+/g, ' ');
  const number = s => /^\d+(?:\.\d+)?$/.test(s) && Number.isFinite(+s) ? +s : null;
  const cells = row => [...row.children].map(text);
  const heading = (row, names) => check(row && cells(row).join('|') === names);

  function link(a, route) {
    const u = new URL(a.getAttribute('href'), location.origin);
    check(u.origin === location.origin && !u.search && !u.hash && !u.username && !u.password);
    const id = u.pathname.split('/').pop();
    check(/^\d+$/.test(id) && u.pathname === '/student/course/' + route + '/' + id);
    return { id, path: u.pathname };
  }

  function cards(doc, view) {
    const home = view === 'dashboard', grade = view === 'results';
    const root = one(doc, '#page_content_inner');
    const selector = home ? '.card' :
      '#tabs_anim1 > li:first-child .hierarchical_show2 .md-card-hover';
    const list = [];
    for (const card of all(root, selector)) {
      try {
        const a = home ? card.closest('a') : one(card, ':scope > a');
        const route = home ? 'info' : grade ? 'gradebook' : 'attendance';
        const { id, path } = link(a, route);
        const code = text(one(card, home ? '.card-body .sub-heading' : 'a .sub-heading'));
        check(code.length && code.length < 160);
        let credits = null;
        if (grade || home) {
          const label = one(card, home ? '.card-text b.uk-text-small' : 'b.uk-text-small');
          check(text(label).replace(/\s*:\s*$/, '') === (home ? 'Credits' : 'Credit Hours'));
          credits = number(text(one(label.parentElement, 'span.md-list-heading')));
        }
        const term = text(one(card, home ? '.card-body > div.uk-text-small span.uk-text-small' :
          ':scope > .uk-badge'));
        check(term);
        list.push({ node: card, id, path, code, term, credits, view });
      } catch { /* Leave unknown or unrelated cards alone. */ }
    }
    const counts = new Map();
    for (const c of list) counts.set(c.id,(counts.get(c.id) || 0) + 1);
    return list.filter(c => counts.get(c.id) === 1);
  }

  function matches(a, b) {
    if (!a || !b || a.id !== b.id || a.term !== b.term) return false;
    const full = a.view === 'attendance' ? a.code : b.code;
    const short = a.view === 'attendance' ? b.code : a.code;
    return full === short || ([a.view, b.view].includes('attendance') && full.startsWith(short + '-'));
  }

  function panels(doc, card, label, read) {
    const root = one(doc, '#page_content_inner');
    const nav = all(root, 'h3 a').filter(a => text(a) === label);
    const route = label === 'Attendance' ? 'attendance' : 'gradebook';
    check(nav.length === 1 && link(nav[0], route).path === card.path);
    const tabs = all(root, 'ul.uk-tab > li:not(.uk-tab-responsive) > a').map(text);
    const panes = all(root, '#tabs_anim1 > li');
    check(panes.length && panes.length === tabs.length && panes.length <= 2);
    const parts = panes.map((p, i) => read(p, tabs[i], panes.length));
    check(new Set(parts.map(p => p.name)).size === parts.length);
    return parts;
  }

  function readAttendance(doc, card) {
    return panels(doc, card, 'Attendance', (pane, name) => {
      check(['Lecture', 'Lab'].includes(name));
      const data = new Map();
      for (const row of all(pane, '.md-card-list li')) {
        const key = text(one(row, 'b')).replace(/\s*:$/, '');
        check(!data.has(key));
        data.set(key, text(one(row, 'span')));
      }
      const code = data.get('Course Code');
      check((code === card.code || code === card.code + '-' + name) &&
        data.get('Academic Term') === card.term);
      const t = number(data.get('Number of classes Conducted'));
      const a = number(data.get('Number of classes Attended'));
      const pct = number(data.get('Attendance Percentage')?.replace(/\s*%$/, ''));
      const record = QPA.attendance(a, t);
      if (!record) return { name, record: null };
      const table = one(pane, 'table.uk-table');
      heading(one(table, 'thead tr'), 'Sr. no|Date|Status|Fine');
      const rows = all(table, 'tbody tr').map(cells);
      const valid = pct !== null && Math.abs(record.rate - pct) < 0.011 &&
        rows.length === t && rows.filter(r => r[2] === 'Present').length === a &&
        rows.every(r => r.length === 4 && ['Present','Absent'].includes(r[2]) &&
          /^\d{4}-\d\d-\d\d$/.test(r[1])) && new Set(rows.map(r => r[0])).size === t;
      const history = valid ? rows.sort((x,y) => x[1].localeCompare(y[1])).map(r => ({ date:r[1], status:r[2] })) : [];
      return { name, record: valid ? record : null, history };
    });
  }

  function gradeRows(table) {
    heading(one(table, 'thead tr'), 'Assessment Type|Obtained Percentage');
    const rows = all(table, 'tbody > tr');
    // Only the open Grade Book needs cell handles for inline badges. A handle
    // from an inert response would otherwise retain the entire detached page.
    const inline = table.isConnected;
    const groups = [];
    let index = 0;
    while (index < rows.length) {
      const parent = rows[index++];
      check(parent.matches('.table-parent-row') && parent.children.length === 2);
      const title = one(parent, 'a.js-toggle-children-row');
      const badge = text(one(title, '.uk-badge'));
      const name = text(title).replace(badge, '').trim();
      const weight = number(badge.replace(/\s*%$/, ''));
      const published = number(text(parent.children[1]));
      heading(rows[index++], 'Assessment|Max Mark|Obtained Marks|Class Average|Percentage');
      const items = [];
      while (rows[index]?.matches('.table-child-row')) {
        const row = rows[index++];
        check(row.children.length === 5 && !row.querySelector('th'));
        const [title, ...nums] = cells(row);
        const [max, mine, average, pct] = nums.map(number);
        const stats = QPA.marks(mine, average, max);
        const consistent = Boolean(title && stats?.me != null && pct != null &&
          Math.abs(stats.me - pct) <= 0.005001);
        items.push({ title, max, mine, average, stats, consistent, cell:inline ? row.children[2] : null });
      }
      if (!items.length && weight === 0) continue;
      check(name && badge.endsWith('%') && weight !== null && !groups.some(g => g.name === name));
      if (new Set(items.map(r => r.title)).size !== items.length) {
        for (const item of items) item.consistent = false;
      }
      const group = QPA.category({ name, weight, published, rows: items });
      if (inline) group.cell = parent.children[1];
      groups.push(group);
    }
    return groups;
  }

  function readResults(doc, card) {
    return panels(doc, card, 'Grade Book', (pane, tab, count) => {
      const code = tab.match(/\(([^()]+)\)$/)?.[1];
      check(code?.startsWith(card.code + '-'));
      const suffix = code.slice(code.lastIndexOf('-')+1).toLowerCase();
      const name = suffix === 'lab' ? 'Lab' : suffix === 'lecture' ? 'Lecture' : 'Course';
      check(count === 1 || name !== 'Course');
      const groups = gradeRows(one(pane, 'table.table_tree'));
      return { name, groups, score: QPA.component(groups) };
    });
  }

  Object.assign(QPA, { cards, matches, readAttendance, readResults });
})();
