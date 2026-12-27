(() => {
  const { questions, ratings, generate, prepare, Batch } = QP;
  const paths = {
    logo: 'M15 16l4 4 M17 11a7 7 0 1 1-7-7 M18 2v8m-4-4h8',
    close: 'M6 6l12 12M6 18L18 6',
    arrow: 'M4 12h16m-6-6 6 6-6 6',
    back: 'M20 12H4m6 6-6-6 6-6',
    open: 'M6 18 18 6M7 6h11v11',
    edit: 'm4 16 12-12 4 4L8 20H4v-4Zm10-10 4 4',
    sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
    moon: 'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z',
    search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
    book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
    user: 'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21a8 6 0 0 1 16 0',
    check: 'm5 12 5 5L20 6',
    refresh: 'M20 10a8 8 0 1 0-2 8M20 4v6h-6',
    trash: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  };
  function icon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const path = document.createElementNS(svg.namespaceURI, 'path');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    for (const [k, v] of Object.entries({
      d: paths[name],
      stroke: 'currentColor',
      fill: 'none',
      'stroke-width': 1.8,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    }))
      path.setAttribute(k, v);
    svg.append(path);
    return svg;
  }
  function el(tag, cls, ...children) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    node.append(...children.filter(v => v !== null && v !== undefined));
    return node;
  }
  const div = (cls, ...children) => el('div', cls, ...children);
  const small = t => el('small', '', t);
  function label(node, name) {
    node.setAttribute('aria-label', name);
    return node;
  }
  function button(copy, action, cls = '', glyph) {
    const b = el('button', cls, copy, glyph ? icon(glyph) : null);
    b.type = 'button';
    b.onclick = action;
    return b;
  }
  function tool(name, action, glyph) {
    const b = label(button('', action, 'icon', glyph), name);
    b.title = name;
    return b;
  }
  function select(name, empty, value, onchange) {
    const s = label(el('select'), name);
    s.append(new Option(empty, ''), ...ratings.map(r => new Option(r, r)));
    s.value = value;
    s.onchange = () => onchange(s.value);
    return s;
  }
  function check(name, checked, action) {
    const c = label(el('input'), name);
    c.type = 'checkbox';
    c.checked = checked;
    c.onchange = () => action(c.checked);
    return c;
  }
  const describe = d => d.type + ' · ' + d.course + ' · ' + d.teacher;
  const identify = d =>
    div('', el('h2', '', d.teacher || 'N/A'), small((d.course || 'N/A') + ' · ' + d.type + ' Feedback'));
  // Drafting is local. Even a blank-status card must pass live inspection
  // and a new review before any write can be sent to its linked tab.
  const enabled = d => QP.canInspect(d) && !d.locked;

  QP.mount = async (root, api) => {
    let drafts = [],
      tab = 'All',
      query = '',
      mode = 'list',
      busy = false,
      scroll = 0,
      activeBatch;
    const phrases = new Map();
    // Retain only anonymous guards when drafts are cleared. The stale
    // list DOM can still say Pending after a different tab has submitted.
    const guards = new WeakMap();
    // Retain start guards for this list even if a linked tab reloads or closes.
    const attempted = new WeakSet();
    const dialog = label(el('dialog', 'shell'), 'Qalam+ feedback assistant');
    const launch = button(
      'Qalam+',
      () => {
        if (!dialog.open) {
          showList();
          dialog.showModal();
        }
      },
      'launch',
      'logo'
    );
    const toast = el('div', 'toast');
    toast.setAttribute('role', 'status');
    const warn = message => {
      toast.textContent = message;
    };
    root.append(el('style', '', QP.css), launch, dialog);
    // Do not let portal keyboard shortcuts interpret an edit in the panel.
    for (const event of ['keydown', 'keyup', 'keypress'])
      dialog.addEventListener(event, e => e.stopPropagation());
    dialog.addEventListener('cancel', e => {
      if (busy) e.preventDefault();
    });
    dialog.dataset.theme = 'dark';
    try {
      if ((await api.storage.read()) === 'light') dialog.dataset.theme = 'light';
    } catch {}
    const selected = () => drafts.filter(d => enabled(d) && d.selected);
    function frame(title, subtitle, section, footer, side = null, filters = null) {
      const dark = dialog.dataset.theme === 'dark';
      const theme = tool(
        'Toggle theme',
        () => {
          dialog.dataset.theme = dialog.dataset.theme === 'dark' ? 'light' : 'dark';
          theme.replaceChildren(icon(dialog.dataset.theme === 'dark' ? 'sun' : 'moon'));
          api.storage
            .save(dialog.dataset.theme)
            .catch(() => warn('Could not save the appearance preference.'));
        },
        dark ? 'sun' : 'moon'
      );
      const close = tool('Close panel', () => dialog.close(), 'close');
      const clear = tool('Clear extension data', clearView, 'trash');
      close.disabled = clear.disabled = busy;
      const top = div(
        'top',
        div('brand', div('mark', icon('logo')), 'Qalam+', small('Feedback assistant')),
        div('cluster', clear, theme, close)
      );
      const heading = el('h1', '', title);
      heading.tabIndex = -1;
      const bar = div('bar', div('', heading, el('p', 'muted', subtitle)), side);
      warn('');
      dialog.replaceChildren(top, bar, ...(filters ? [filters] : []), section, toast, footer);
      if (dialog.open) heading.focus({ preventScroll: true });
    }
    function clearView() {
      const erase = button(
        'Clear data',
        async () => {
          drafts = [];
          phrases.clear();
          query = '';
          tab = 'All';
          scroll = 0;
          await api.storage.clear();
          dialog.dataset.theme = 'dark';
          showList();
        },
        'primary'
      );
      frame(
        'Clear extension data',
        'Remove drafts, session phrases and appearance preferences.',
        div(
          'scroll content',
          div(
            'notice',
            'This also forgets linked tabs. Qalam records and open survey tabs will stay unchanged.'
          )
        ),
        div('bottom', button('Cancel', showList), erase)
      );
    }
    function sync() {
      const cards = api.list();
      drafts = cards.map(card => {
        const guard = guards.get(card.identity);
        if (guard && QP.canInspect(card))
          return { ...card, card, selected: false, locked: true, state: guard };
        const old = drafts.find(d => d.key === card.key && api.same(d.card, card));
        if (old && QP.canInspect(card) && QP.canInspect(old.card))
          return { ...old, card, state: old.locked ? old.state : card.state };
        return { ...card, card, selected: false, rating: '', comment: '', overrides: {}, custom: false };
      });
    }
    function regenerate(d) {
      d.comment = generate(
        d.rating,
        new Set(drafts.map(x => x.comment?.trim())),
        d.comment,
        phrases.get(d.rating)
      );
      d.custom = false;
    }
    function setRating(d, r) {
      if (r === d.rating && d.comment.trim()) return;
      d.rating = r;
      if (!d.custom || !d.comment.trim()) {
        if (r) regenerate(d);
        else d.comment = '';
      }
    }
    function ensureComments(chosen) {
      QP.completeComments(chosen, drafts, phrases);
    }
    function showList() {
      mode = 'list';
      let error = '';
      try {
        sync();
        ensureComments(selected());
      } catch (e) {
        error = e.message;
      }
      const area = div('scroll'),
        footer = div('bottom'),
        filters = div('filters'),
        tabs = div('tabs');
      const search = label(el('input'), 'Search instructors and courses');
      search.type = 'search';
      search.placeholder = 'Find an instructor or course';
      search.value = query;
      const done = drafts.filter(d => d.state === 'Completed').length;
      const ring = div('ring', el('b', '', icon('check')));
      ring.style.setProperty('--arc', (100 * done) / Math.max(1, drafts.length) + '%');
      const stat = div(
        'stat',
        ring,
        div('', el('strong', '', done + ' of ' + drafts.length), small('Completed'))
      );
      frame(
        'Prepare feedback',
        'Starting may record an attempt in Qalam. No answers are filled or submitted until you review them.',
        area,
        footer,
        error ? null : stat,
        filters
      );
      if (error) {
        area.append(div('content', div('notice', error), button('Check again', showList)));
        return;
      }
      filters.append(tabs, div('search', icon('search'), search));
      for (const name of ['All', 'Course', 'Teacher']) {
        const b = button(
          name + '  ' + drafts.filter(d => name === 'All' || d.type === name).length,
          () => {
            tab = name;
            scroll = 0;
            draw();
          },
          'tab'
        );
        b.dataset.tab = name;
        tabs.append(b);
      }
      function draw() {
        const focused = root.activeElement;
        const ref = focused?.getAttribute('aria-label');
        const shown = drafts.filter(
          d =>
            (tab === 'All' || tab === d.type) &&
            describe(d).toLowerCase().includes(query.trim().toLowerCase())
        );
        const available = shown.filter(enabled),
          chosen = selected();
        for (const b of tabs.children) b.setAttribute('aria-pressed', String(b.dataset.tab === tab));
        const master = check(
          'Select visible pending forms',
          !!available.length && available.every(d => d.selected),
          v => {
            available.forEach(d => (d.selected = v));
            if (v) ensureComments(available);
            draw();
          }
        );
        master.title =
          'Select all available forms shown, including direct questionnaires. Completed forms are skipped.';
        master.disabled = !available.length;
        master.indeterminate = !master.checked && available.some(d => d.selected);
        const head = div(
          'row head',
          master,
          ...['Instructor & course', 'Form', 'Rating', 'Comment', 'Status', 'Survey'].map(s =>
            el('span', '', s)
          )
        );
        area.replaceChildren(head);
        for (const d of shown) {
          const name = describe(d),
            live = enabled(d);
          const pick = check('Select ' + name, d.selected, v => {
            d.selected = v;
            if (v) ensureComments([d]);
            draw();
          });
          pick.disabled = !live;
          const avatar = div(
            'avatar',
            d.teacher
              .split(/\s+/)
              .slice(0, 2)
              .map(w => w.charAt(0))
              .join('')
              .toUpperCase()
          );
          const person = div(
            'person',
            avatar,
            div('', el('strong', '', d.teacher || 'N/A'), small(d.course || 'N/A'))
          );
          const type = div('type', icon(d.type === 'Course' ? 'book' : 'user'), d.type);
          const rate = live
            ? select('Rating for ' + name, 'Choose', d.rating, r => {
                setRating(d, r);
                if (r) d.selected = true;
                draw();
              })
            : el('span', 'dash muted', '—');
          const edit = live
            ? label(
                button(
                  el('span', '', d.comment || 'Preview / edit'),
                  () => editDraft(d),
                  'edit',
                  'edit'
                ),
                'Edit ' + name
              )
            : null;
          const dash = el('span', 'edit', '—');
          const status = div(
            'status' + (d.state === 'Completed' || d.filled ? ' ok' : ''),
            d.filled ? 'Filled' : d.state
          );
          const open = button(
            d.id ? 'View' : 'Open',
            async () => {
              open.disabled = true;
              try {
                const result = await api.request(d.card, d.id ? 'focus' : 'open', { id: d.id });
                if (!result?.id) {
                  d.id = null;
                  warn('Check the list and session. If the tab closed, open the form again.');
                } else {
                  d.id = result.id;
                  warn(
                    'If the questions are visible, return here and choose Preview All. Press Start Survey only if shown.'
                  );
                }
              } catch {
                warn('Cannot link this form. Check the portal and refresh the list.');
              }
              draw();
            },
            'open',
            'open'
          );
          open.disabled = !live;
          open.setAttribute('aria-label', (d.id ? 'View ' : 'Open ') + name);
          const row = div(
            'row ' + d.type.toLowerCase() + (d.selected ? ' selected' : ''),
            pick,
            person,
            type,
            rate,
            edit || dash,
            status,
            open
          );
          area.append(row);
        }
        if (!shown.length) area.append(div('box', 'No matching forms.'));
        const bulk = select('Set All Ratings', 'Set All Ratings', '', r => {
          if (r) chosen.forEach(d => setRating(d, r));
          draw();
        });
        bulk.disabled = !chosen.length;
        bulk.title = 'Changes selected forms only. Edited comments and overrides are kept.';
        const openBatch = startButton();
        openBatch.disabled = !chosen.length;
        const preview = button('Preview All', () => review(), '', 'arrow');
        preview.disabled = !chosen.length;
        footer.replaceChildren(
          div(
            'cluster',
            el('strong', '', chosen.length + ' selected'),
            bulk,
            small(
              chosen.filter(d => d.rating && d.comment.trim()).length +
                '/' +
                chosen.length +
                ' comments ready'
            )
          ),
          div('cluster', tool('Refresh', showList, 'refresh'), preview, openBatch)
        );
        area.scrollTop = scroll;
        if (ref && !focused.isConnected) {
          const restored = [...dialog.querySelectorAll('[aria-label]')].find(
            n => n.getAttribute('aria-label') === ref
          );
          restored?.focus({ preventScroll: true });
        }
      }
      search.oninput = () => {
        query = search.value;
        scroll = 0;
        draw();
      };
      area.onscroll = () => {
        if (mode === 'list' && area.isConnected) scroll = area.scrollTop;
      };
      draw();
    }

    function editDraft(d, verifiedPrompts) {
      mode = 'edit';
      const content = div('scroll content'),
        box = div('box', identify(d));
      const input = label(el('textarea'), 'Comment');
      input.value = d.comment;
      const hint = small('');
      const count = () => {
        hint.textContent = d.comment.length + ' characters' + (d.custom ? ' · Edited locally' : '');
      };
      const regen = button(
        'Regenerate Comment',
        () => {
          regenerate(d);
          input.value = d.comment;
          count();
        },
        '',
        'refresh'
      );
      const custom = button('Save phrase', () => {
        const t = d.comment.trim();
        if (!t || !d.rating) {
          warn('Choose a rating and enter a phrase.');
          return;
        }
        const existing = phrases.get(d.rating) || [];
        if (!existing.includes(t)) phrases.set(d.rating, [...existing, t]);
        warn('Available for this rating until this page closes.');
        updatePhrases();
      });
      const saved = div('line');
      function updatePhrases() {
        saved.replaceChildren();
        for (const phrase of phrases.get(d.rating) || [])
          saved.append(
            button(
              phrase,
              () => {
                d.comment = input.value = phrase;
                d.custom = true;
                count();
              },
              'flat'
            )
          );
      }
      input.oninput = () => {
        d.comment = input.value;
        d.custom = true;
        count();
      };
      const rate = select('Default rating', 'Choose rating', d.rating, r => {
        setRating(d, r);
        input.value = d.comment;
        regen.disabled = !r;
        count();
        updatePhrases();
        overrides();
      });
      regen.disabled = !d.rating;
      count();
      updatePhrases();
      box.append(
        div('line', rate, small('Code & component · N/A'), small('Deadline · ' + (d.deadline || 'N/A'))),
        el('p', '', 'General comment'),
        input,
        div('spread', hint, div('cluster', custom, regen)),
        saved
      );
      const qs = div('box');
      function overrides() {
        qs.replaceChildren(
          el('h2', '', questions[d.type].length + ' rating questions'),
          el(
            'p',
            'muted',
            verifiedPrompts ? 'Verified wording from the linked form.' :
              'Topic summaries. Preview All checks and shows the exact questions before filling.'
          )
        );
        (verifiedPrompts || questions[d.type]).forEach((prompt, i) =>
          qs.append(
            div(
              'question',
              el('span', '', prompt),
              select(
                'Override ' + (i + 1),
                d.rating ? 'Use ' + d.rating : 'Use default',
                d.overrides[i] || '',
                r => (d.overrides[i] = r)
              )
            )
          )
        );
      }
      overrides();
      content.append(box, qs);
      frame(
        'Edit feedback',
        'Edits stay in this list tab until you reload or clear it.',
        content,
        div(
          'bottom',
          button('Back', showList, 'flat', 'back'),
          button(
            'Done',
            () => {
              if (d.rating) d.selected = true;
              showList();
            },
            'primary',
            'check'
          )
        )
      );
    }
    function startButton() {
      const action = button(
        'Open & Start Selected',
        event => {
          if (event.isTrusted) review(true, true);
        },
        'primary',
        'open'
      );
      action.title =
        'Open selected tabs, start pending surveys and stop at review. Starting may record an attempt.';
      return action;
    }

    async function review(openMissing = false, autoStart = false) {
      if (busy) return;
      busy = true;
      mode = 'review';
      const chosen = selected(),
        packets = new Map(),
        replace = new Set();
      ensureComments(chosen);
      const message = div('notice');
      message.setAttribute('role', 'status');
      let stopped = false;
      const stop = button(autoStart ? 'Stop remaining' : 'Stop opening', () => {
        stopped = true;
        stop.disabled = true;
        warn('Finishing the current check. No more surveys will open or start.');
      });
      frame(
        autoStart
          ? 'Starting selected surveys'
          : openMissing
          ? 'Opening selected surveys'
          : 'Checking forms',
        autoStart
          ? 'Keep the tabs open. Starting a survey does not fill or submit feedback.'
          : 'This step does not start attempts, fill answers or submit feedback.',
        div('scroll content', message),
        div('bottom', openMissing ? stop : null)
      );
      let starts = 0;
      for (const [index, d] of chosen.entries()) {
        if (stopped) {
          packets.set(d, { state: 'stopped' });
          continue;
        }
        const progress = index + 1 + ' of ' + chosen.length + ' · ' + describe(d);
        message.textContent = 'Checking ' + progress;
        let result = { state: 'unopened' };
        try {
          if (d.id) result = await api.request(d.card, 'inspect', { id: d.id });
          if (openMissing && !stopped && (!d.id || result?.state === 'closed')) {
            const opened = await api.request(d.card, 'open', { background: true });
            if (opened?.id) {
              d.id = opened.id;
              result = await api.request(d.card, 'inspect', { id: d.id });
            } else result = opened || { state: 'unavailable' };
          }
          if (result?.state === 'start' && attempted.has(d.card.identity)) {
            result = { state: 'startUnknown' };
          }
          if (
            autoStart &&
            !stopped &&
            result?.state === 'start' &&
            result.nonce &&
            d.card.state === 'Pending'
          ) {
            message.textContent = 'Starting ' + progress;
            attempted.add(d.card.identity);
            try {
              result = await api.request(d.card, 'start', { id: d.id, nonce: result.nonce });
            } catch {
              result = { state: 'startUnknown' };
            }
            if (result?.state === 'ready') starts++;
            else if (!['completed', 'invalid'].includes(result?.state))
              result = { state: 'startUnknown' };
          }
        } catch {
          result = { state: 'unavailable' };
        }
        packets.set(d, result || { state: 'unavailable' });
        if (autoStart && !['ready', 'completed'].includes(result?.state)) stopped = true;
      }
      busy = false;
      function paint() {
        const plans = chosen.map(d => prepare(d, packets.get(d), replace.has(d)));
        const valid = plans.every(p => !p.issues.length);
        const count = plans.filter(p => !p.skipped).length;
        const content = div('scroll content'),
          footer = div('bottom');
        frame(
          'Review feedback',
          count + ' selected for processing · ' + (plans.length - count) + ' already complete',
          content,
          footer
        );
        if (autoStart) {
          const ready = chosen.filter(d => packets.get(d)?.state === 'ready').length;
          content.append(
            div(
              'notice',
              (stopped ? 'Stopped. ' : '') +
                starts +
                ' started · ' +
                ready +
                ' ready for review. No answers were filled or submitted.'
            )
          );
        }
        const unrated = chosen.filter(d => !d.rating && packets.get(d)?.state !== 'completed');
        if (unrated.length) {
          const rate = select('Rate unrated forms', 'Choose rating', '', rating => {
            if (!rating) return;
            unrated.forEach(d => setRating(d, rating));
            paint();
          });
          content.append(
            div(
              'box spread',
              el(
                'strong',
                '',
                'Choose a rating to generate comments for ' +
                  unrated.length +
                  ' unrated ' +
                  (unrated.length === 1 ? 'form' : 'forms') +
                  '.'
              ),
              rate
            )
          );
        }
        const unopened = chosen.some(d =>
          ['unopened', 'closed', 'stopped'].includes(packets.get(d)?.state)
        );
        const awaitingStart = chosen.some(
          d => d.card.state === 'Pending' && packets.get(d)?.state === 'start'
        );
        if (!autoStart && (unopened || awaitingStart)) {
          content.append(
            div(
              'notice spread',
              'Starting may record an attempt in Qalam. No answers will be sent.',
              div(
                'cluster',
                unopened ? button('Open Selected', () => review(true), '', 'open') : null,
                startButton()
              )
            )
          );
        }
        for (const [index, p] of plans.entries()) {
          const d = chosen[index];
          const card = div(
            'box',
            div(
              'spread',
              identify(p),
              button('Edit', () => editDraft(d, p.before?.prompts), 'flat', 'edit')
            )
          );
          content.append(card);
          if (p.skipped) {
            guards.set(d.card.identity, 'Completed');
            d.state = 'Completed';
            d.selected = false;
            d.locked = true;
            card.replaceChildren(identify(p), el('p', 'ok', 'Already complete · will skip'));
            continue;
          }
          for (const reason of p.issues) card.append(el('p', 'warn', reason));
          const state = packets.get(d)?.state;
          if (state === 'ready') {
            card.append(el('p', 'ok', 'Verified · ' + p.answers.length + ' questions and Comments'));
          } else if (state !== 'locked') {
            const reopen = !d.id || state === 'closed' || state === 'mismatch';
            const link = button(
              reopen ? (d.id ? 'Reopen survey' : 'Open survey') : 'View survey',
              async () => {
                link.disabled = true;
                try {
                  const result = await api.request(d.card, reopen ? 'open' : 'focus', { id: d.id });
                  if (result?.id) {
                    d.id = result.id;
                    packets.set(d, { state: 'unopened' });
                    warn('Return here when the questionnaire is visible, then choose Check again.');
                    link.textContent = 'Survey opened';
                    return;
                  }
                  warn('Check the current list and your sign-in, then choose Check again.');
                } catch {
                  warn('Check this card in Qalam before continuing.');
                }
                link.disabled = false;
              },
              '',
              'open'
            );
            card.append(div('line', link));
          }
          card.append(
            div(
              'line',
              el('strong', '', p.rating || 'No rating'),
              small(p.type + ' · ' + p.answers.length + ' questions')
            ),
            el('p', 'final-comment', p.text || 'Choose a rating to generate the required comment.')
          );
          const details = el(
            'details',
            '',
            el('summary', '', p.before ? 'View all answers' : 'View topic summaries')
          );
          (p.before?.prompts || questions[p.type]).forEach((q, i) => {
            const a = p.answers[i],
              old = p.before?.answers[i];
            const change = old && old !== a ? 'Was ' + old + ' → ' : '';
            details.append(
              div(
                'question',
                el('span', '', q),
                el('strong', a !== p.rating ? 'warn' : '', change + (a || '—'))
              )
            );
            if (a !== p.rating || change)
              card.append(el('p', 'warn', 'Question ' + (i + 1) + ' · ' + change + (a || '—')));
          });
          if (p.existing) {
            if (p.replace && p.before.text && p.before.text !== p.text)
              card.append(el('p', 'warn', 'Previous comment · ' + p.before.text));
            const keep = check('Replace existing answers for ' + describe(d), p.replace, on => {
              if (on) replace.add(d);
              else replace.delete(d);
              const y = content.scrollTop;
              paint();
              dialog.querySelector('.scroll').scrollTop = y;
            });
            card.append(
              el('label', 'check', keep, 'Replace existing answers on this form with my draft'),
              el(
                'p',
                'muted',
                p.replace
                  ? 'Review changes above.'
                  : 'Your existing answers take priority over the draft.'
              )
            );
          }
          card.append(details);
        }
        const fill = button(
          'Fill Only',
          event => event.isTrusted && execute(plans, false, ack.checked, false),
          ''
        );
        const submit = button(
          'Fill & Submit All',
          event => event.isTrusted && execute(plans, true, ack.checked, confirm.checked),
          'primary',
          'arrow'
        );
        const update = () => {
          fill.disabled = !ack.checked || !valid || !count;
          submit.disabled = fill.disabled || !confirm.checked;
        };
        const ack = check('Accept possible autosave', false, update);
        const confirm = check('Confirm irreversible submission', false, update);
        if (valid && count)
          content.append(
            div(
              'box',
              el('h3', 'warn', 'Qalam may save each answer immediately, even with Fill Only.'),
              el(
                'label',
                'check',
                ack,
                'I reviewed these answers and accept that filling may save them.'
              ),
              el(
                'label',
                'check',
                confirm,
                'I authorize submitting ' +
                  count +
                  ' reviewed form' +
                  (count === 1 ? '' : 's') +
                  '. Submission may be irreversible.'
              )
            )
          );
        else
          content.append(
            div(
              'notice',
              count ? 'Resolve each highlighted issue, then preview again.' : 'Nothing left to submit.'
            )
          );
        update();
        footer.append(
          button('Back to list', showList, 'flat', 'back'),
          div(
            'cluster',
            !valid ? button('Check again', () => review(), 'primary', 'refresh') : null,
            fill,
            submit
          )
        );
      }
      paint();
    }

    async function execute(plans, submit, acknowledged, confirmed) {
      if (busy || mode !== 'review' || !acknowledged || (submit && !confirmed)) return;
      mode = 'run';
      busy = true;
      activeBatch = new Batch(plans);
      const status = div('box');
      status.setAttribute('role', 'status');
      const stop = button('Stop remaining', () => {
        activeBatch.stop();
        stop.disabled = true;
        warn('Stopping after the current form.');
      });
      frame(
        submit ? 'Submitting feedback' : 'Filling feedback',
        'Keep this tab and all survey tabs open.',
        div('scroll content', status),
        div('bottom', stop)
      );
      const results = await activeBatch
        .run({
          submit,
          confirmed,
          acknowledged,
          progress(p, i) {
            const meter = label(el('progress'), 'Batch progress');
            meter.max = plans.length;
            meter.value = i;
            status.replaceChildren(
              identify(p),
              el('p', 'muted', 'Form ' + (i + 1) + ' of ' + plans.length),
              meter
            );
          },
          async send(p, approve) {
            const d = drafts.find(x => x.key === p.key);
            if (!d || !enabled(d) || d.id !== p.id || !d.selected) return 'failed';
            let live;
            try {
              live = await api.request(d.card, 'inspect', { id: p.id });
            } catch {
              return 'failed';
            }
            if (live?.state === 'completed') {
              guards.set(d.card.identity, 'Completed');
              d.state = 'Completed';
              d.selected = false;
              d.locked = true;
              return 'skipped';
            }
            if (
              live?.state !== 'ready' ||
              live.nonce !== p.nonce ||
              JSON.stringify(live.snapshot) !== JSON.stringify(p.before)
            )
              return 'failed';
            if (stop.disabled) return 'skipped';
            const response = await api.request(d.card, 'apply', { id: p.id, plan: p, submit: approve });
            return response?.state || 'uncertain';
          },
        })
        .catch(() => {
          // A failed coordinator cannot establish whether a write reached the portal.
          return plans.map(plan => ({ plan, state: plan.skipped ? 'skipped' : 'uncertain' }));
        });
      activeBatch = null;
      busy = false;
      mode = 'results';
      const summary = div('scroll content');
      for (const result of results) {
        const d = drafts.find(x => x.key === result.plan.key);
        if (result.state === 'uncertain' || result.state === 'completed' || result.plan.skipped) {
          d.locked = true;
          d.selected = false;
          d.filled = false;
          d.state = result.state === 'uncertain' ? 'Uncertain' : 'Completed';
          guards.set(d.card.identity, d.state);
        } else if (result.state === 'filled') d.filled = true;
      }
      for (const s of ['completed', 'filled', 'skipped', 'failed', 'uncertain']) {
        const items = results.filter(r => r.state === s);
        if (s === 'filled' && submit) continue;
        const box = div(
          'box',
          el(
            'h3',
            s === 'failed' || s === 'uncertain' ? 'warn' : '',
            s[0].toUpperCase() + s.slice(1) + ' · ' + items.length
          )
        );
        items.forEach(r => box.append(el('p', 'muted', describe(r.plan))));
        summary.append(box);
      }
      const problem = results.some(r => ['uncertain', 'failed'].includes(r.state));
      if (problem)
        summary.prepend(
          div(
            'notice',
            'Stopped. Check the survey tabs and session. Verify uncertain outcomes directly in Qalam before any further action. No automatic retries.'
          )
        );
      frame(
        'Feedback summary',
        submit
          ? 'Completion requires a Qalam receipt.'
          : 'Filled forms remain open for your review. No Submit button was clicked.',
        summary,
        div('bottom', button('Return to list', showList, 'primary', 'back'))
      );
    }
  };
})();
