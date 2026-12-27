(() => {
  const el = (tag, cls, ...children) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    node.append(...children);
    return node;
  };
  const box = (cls, ...children) => el('div', cls, ...children);
  const label = s => el('span', 'muted', s);
  const strong = s => el('strong', '', s);
  // Allow for floating-point noise at half-cent boundaries, only for display.
  const fmt = n => Number.isFinite(n) ?
    String(Math.sign(n) * Math.round(Math.abs(n) * 100 + 1e-10) / 100) : 'N/A';
  const pct = n => Number.isFinite(n) ? fmt(n) + '%' : 'N/A';
  const delta = n => Number.isFinite(n) ? (Number(fmt(n)) > 0 ? '+' : '') + fmt(n) : 'N/A';
  const pp = n => Number.isFinite(n) ? delta(n) + ' pp' : 'N/A';
  const tone = n => n > 0 ? 'positive' : n < 0 ? 'negative' : 'neutral';
  const gap = n => el('strong', 'pill ' + tone(Number(fmt(n))), pp(n));
  const points = n => delta(n) + ' pts';
  const weighted = score => 'Estimated course gap ' + points(score.weightedGap) +
    ' · ' + pct(score.coverage) + ' represented weight by listed maximum marks';
  const mismatch = parts => parts.some(p => p.groups.some(g => g.pair && !g.reconciled));
  const line = (...nodes) => box('line', ...nodes);
  const note = s => box('note', s);
  function meter(value, cls = '') {
    const bar = box('bar ' + cls);
    bar.style.width = Math.max(0, Math.min(100, value)) + '%';
    const track = box('track', bar);
    track.setAttribute('aria-hidden', 'true');
    return track;
  }
  function fold(title, ...content) {
    return el('details', '', el('summary', '', title), ...content);
  }
  const count = (value, name) => (value === Infinity ? 'all remaining' : value) +
    ' ' + name.toLowerCase() + (value === 1 ? '' : 's');

  function options(plan) {
    const choices = plan.options.filter(o => plan.eligible || o.recovery != null);
    const description = choices.map(o => count(plan.eligible ? o.leaves : o.recovery, o.name));
    if (!choices.length) return 'One component alone is insufficient';
    return description.join(' or ');
  }

  function compact({ attendance, results, credits }) {
    const plan = attendance && QPA.attendancePlan(attendance, credits);
    const left = box('stat', label('Attendance'));
    if (plan) {
      const action = plan.eligible ? 'Can miss' :
        plan.options.some(o => o.recovery != null) ? 'Attend to reach 75%' : 'Below 75%';
      left.replaceChildren(label(action), strong(options(plan)));
      if (attendance.length > 1) left.append(label(pct(plan.rate) + ' weighted'));
      if (!plan.eligible) left.classList.add('below');
    } else left.append(label(attendance === undefined ? 'Loading…' : 'N/A'));
    const score = results && QPA.subject(results, credits);
    const right = box('stat end', label('Class gap · est.'));
    if (score) {
      right.append(gap(score.gap));
      right.title = weighted(score);
      if (score.coverage < 99.999999) right.append(label(pct(score.coverage) + ' weight'));
    } else if (results?.some(p => p.score)) {
      for (const p of results.filter(p => p.score)) {
        right.append(box('pair', p.name, gap(p.score.gap)));
        if (p.score.coverage < 99.999999) right.append(label(pct(p.score.coverage) + ' weight'));
      }
    } else right.append(label(results === undefined ? 'Loading…' : 'N/A'));
    const summary = box('compact', left, right);
    if (attendance?.some(p => p.history?.length)) {
      const dates = box('dates');
      for (const p of attendance) dates.append(box('pair','Last ' + p.name.toLowerCase(),latest(p)));
      dates.title = 'Latest recorded classes';
      summary.append(dates);
    }
    summary.title = 'One 75% course target. Each option holds the other attendance rate fixed. ' +
      'The timetable may limit these estimates. Class gaps are estimated percentage points on matched work.';
    return summary;
  }

  function simulator(parts, credits) {
    function field(title, value, min, max) {
      const input = el('input');
      Object.assign(input, { type:'number', value, min, max, step:1, required:true });
      input.setAttribute('aria-label', title);
      return input;
    }
    const target = field('Target %', 75, 1, 100);
    const out = el('output');
    out.setAttribute('aria-live','polite');
    const form = box('scenario', line(strong('What if?'), el('label','target','Target %',target)));
    const controls = parts.map(({name}) => {
      const attend = field(name + ' Attend', 0, 0, 999);
      const miss = field(name + ' Miss', 0, 0, 999);
      form.append(box('fields', strong(name), el('label','','Attend',attend), el('label','','Miss',miss)));
      return { name, attend, miss };
    });
    function update() {
      const changes = {};
      for (const {name, attend, miss} of controls) {
        changes[name] = { attend:attend.valueAsNumber, miss:miss.valueAsNumber };
      }
      const projection = QPA.attendancePlan(parts,credits,changes,target.valueAsNumber);
      if (!projection) {
        out.classList.remove('negative');
        out.textContent = 'Enter whole classes (0–999) and a target of 1–100%.';
        return;
      }
      out.classList.toggle('negative',projection.rate < 75);
      const possible = projection.options.some(o => o.recovery !== null);
      const message = projection.eligible ? 'Target met' :
        possible ? 'Attend ' + options(projection) + ' to reach ' + target.value + '%' :
        target.valueAsNumber === 100 ? '100% is out of reach' : 'Try improving both components';
      out.replaceChildren(strong('Projected ' + pct(projection.rate)), el('span','',message));
    }
    form.addEventListener('input', update);
    update();
    form.append(out);
    return form;
  }

  const dateFormat = new Intl.DateTimeFormat('en-GB', {
    day:'numeric', month:'short', year:'numeric', timeZone:'UTC'
  });
  function refreshDates(root) {
    for (const time of root.querySelectorAll('time')) {
      const age = QPA.classAge(time.dateTime);
      const relative = age == null ? 'N/A' : age === 0 ? 'Today' : age === 1 ? 'Yesterday' : age + ' days ago';
      time.textContent = time.classList.contains('full') && age != null ?
        dateFormat.format(new Date(time.dateTime)) + ' · ' + relative : relative;
    }
  }
  function latest(part, full = false) {
    const date = part.history?.at(-1)?.date;
    if (!date) return label('N/A');
    const time = el('time',full ? 'full' : '');
    time.dateTime = date;
    time.title = 'Latest recorded class · ' + date + ' (Pakistan time)';
    return time;
  }

  function historyRow(part, limit = 10) {
    const marks = box('history');
    for (const { date, status } of (part.history || []).slice(-limit)) {
      const mark = el('span', status === 'Present' ? 'positive' : 'negative', status[0]);
      mark.title = date + ' · ' + status;
      mark.setAttribute('aria-label',mark.title);
      marks.append(mark);
    }
    return marks;
  }

  function courseHistory(parts) {
    const section = box('pane',el('h3','','Attendance history'));
    for (const part of parts) {
      section.append(box('part',line(strong(part.name),latest(part,true)),historyRow(part,12)));
    }
    section.append(note('P present · A absent'));
    return section;
  }

  function gradeScenario(parts, credits, score) {
    const entries = [];
    const select = el('select');
    select.setAttribute('aria-label','Assessment category');
    for (const part of parts.filter(p => p.score)) {
      for (const group of part.groups.filter(g => g.pair)) {
        const option = el('option','',part.name + ' · ' + group.name);
        option.value = String(entries.length);
        entries.push({part,group});
        select.append(option);
      }
    }
    const range = el('input');
    Object.assign(range, {type:'range', min:0, max:100, step:0.01});
    range.setAttribute('aria-label','Hypothetical category score');
    const value = strong('');
    const out = el('output');
    out.setAttribute('aria-live','polite');
    function update(reset) {
      const {part,group} = entries[select.selectedIndex];
      if (reset) range.value = String(group.pair.me);
      const p = QPA.scenario(parts,credits,part,group,range.valueAsNumber);
      value.textContent = pct(range.valueAsNumber);
      out.replaceChildren(line(strong('Projected ' + pct(p.me)),gap(p.gap)),
        label(pp(p.change) + ' from your current score'));
    }
    select.addEventListener('change',()=>update(true));
    range.addEventListener('input',()=>update(false));
    update(true);
    return box('pane',el('h3','','Score simulator'),select,
      line(label('Hypothetical score'), value), range, out,
      note('Marked work only · Class averages stay fixed.'));
  }

  function courseView(data, book) {
    if (book ? data.results === undefined : data.attendance === undefined) return note('Loading course details…');
    const { attendance, results, credits } = data;
    const layout = box('course');
    if (book && results) {
      const score = QPA.subject(results,credits);
      const summary = box('pane',el('h3','','Class comparison · est.'));
      if (score) {
        summary.append(line(el('strong','total',pct(score.me)),gap(score.gap)),
          scoreBars(score),line(strong('Weighted gap'),el('strong','pill ' +
            tone(Number(fmt(score.weightedGap))),points(score.weightedGap))),
          note(pct(score.coverage) + ' of course weight compared'));
        if (mismatch(results)) summary.append(note('Some Qalam totals differ from the listed marks.'));
      } else summary.append(note('Subject comparison N/A · incomplete matched work.'));
      const ratios = QPA.shares(results,credits);
      if (results.length > 1) results.forEach((part,i) => {
        const s = part.score;
        const contribution = s && ratios ? points(s.weightedGap * ratios[i]) : 'N/A';
        summary.append(box('part',line(strong(part.name),strong(contribution)),
          note(s ? 'You ' + pct(s.me) + ' · Class ' + pct(s.peer) + ' · ' + pp(s.gap) : 'No comparable marks')));
      });
      layout.append(summary);
      if (score) layout.append(gradeScenario(results,credits,score));
    } else if (book) layout.append(box('pane',el('h3','','Class comparison'),note('N/A · verify gradebook structure.')));
    if (book) {
      if (attendance?.some(p => p.history?.length)) layout.append(courseHistory(attendance));
      return layout;
    }
    if (attendance) {
      layout.append(box('pane',el('h3','','Attendance'),attendanceView(attendance,credits,true)));
      if (QPA.attendancePlan(attendance,credits)) {
        layout.append(box('pane',el('h3','','Attendance simulator'),simulator(attendance,credits),
          note('Check the remaining timetable.')));
      }
      layout.append(courseHistory(attendance));
    } else layout.append(box('pane',el('h3','','Attendance'),note('N/A · check the attendance record.')));
    return layout;
  }

  function attendanceView(parts, credits, internal = false) {
    const content = box('section');
    const plan = QPA.attendancePlan(parts,credits);
    if (plan) {
      const track = box('track threshold' + (plan.eligible ? '' : ' low'));
      track.setAttribute('aria-hidden','true');
      for (const option of plan.options) {
        const segment = box('bar ' + option.name);
        segment.style.width = option.points + '%';
        track.append(segment);
      }
      const status = plan.margin === 0 ? 'At 75% minimum' :
        fmt(Math.abs(plan.margin)) + ' pp ' + (plan.eligible ? 'above' : 'below') + ' 75%';
      const level = plan.margin === 0 ? 'neutral' : plan.eligible ? 'positive' : 'negative';
      content.append(line(el('strong',plan.eligible ? 'total' : 'total negative',pct(plan.rate)),el('strong',
        'pill ' + level,status)),track);
    } else {
      content.append(note('Course total N/A · check the credits and attendance records.'));
    }
    const history = box('recent');
    const shares = plan && QPA.shares(parts,credits);
    for (const [i,p] of parts.entries()) {
      const r = p.record;
      if (!r) {
        content.append(note(p.name + ' · N/A'));
        continue;
      }
      const row = box('part', line(el('strong','key ' + p.name,p.name), strong(pct(r.rate))),
        line(label(r.attended + '/' + r.total + ' attended'),label(r.missed + ' missed')));
      const contribution = plan && parts.length > 1 ?
        fmt(plan.options[i].points) + ' of ' + fmt(100 * shares[i]) + ' points' : '';
      content.append(row);
      if (internal) {
        if (contribution) row.append(note(contribution));
      } else {
        row.append(line(label('Last class'),latest(p)));
        history.append(line(strong(p.name),label(contribution)),historyRow(p));
      }
    }
    if (plan) {
      const text = options(plan);
      const action = plan.eligible ? 'Can miss ' : plan.options.some(o => o.recovery != null) ? 'Attend ' : '';
      const advice = box('advice ' + (plan.eligible ? 'positive' : 'negative'), strong(action + text));
      advice.title = parts.length > 1 ? 'Each option assumes the other attendance rate stays fixed.' :
        'Estimate based on recorded classes.';
      content.append(advice);
      if (internal) return content;
      const details = fold('History & simulator', simulator(parts,credits),
        note('Check the remaining timetable.'),
        box('part', line(strong('Recent classes'),label('P present · A absent')),history));
      content.append(details);
    }
    return content;
  }

  function scoreBars(score) {
    const direction = tone(Number(fmt(score.gap)));
    return box('bars', line(label('You'), meter(score.me,direction), strong(pct(score.me))),
      line(label('Class'), meter(score.peer, 'peer'), strong(pct(score.peer))));
  }

  function semesterView(score) {
    const strip = box('pane semester',
      box('pair',strong('Semester · est.'),gap(score.gap)),
      box('pair',label('You'),strong(pct(score.me)),label('Class'),strong(pct(score.peer))),
      box('pair',el('strong','positive',score.above + ' above'),
        el('strong','negative',score.below + ' below'),
        label('· ' + score.count + '/' + score.total + ' courses')));
    strip.title = 'Credit-weighted comparison of marked assessments · ' +
      pct(score.coverage) + ' estimated semester weight represented';
    strip.setAttribute('role','group');
    strip.setAttribute('aria-label',strip.title);
    return strip;
  }

  function resultsView(parts, credits) {
    const score = QPA.subject(parts, credits);
    if (!score) return null;
    const chart = box('section comparison', line(strong('Class gap · est.'), gap(score.gap)), scoreBars(score));
    const included = parts.filter(p => p.score).map(p => p.name).join(' + ');
    chart.title = included + ' · Marked assessments only · ' + weighted(score) +
      (mismatch(parts) ? ' · Some Qalam totals differ from the listed marks' : '');
    chart.setAttribute('role','img');
    chart.setAttribute('aria-label',chart.title + '. You ' + pct(score.me) + ', class ' +
      pct(score.peer) + ', estimated gap ' + pp(score.gap));
    return chart;
  }

  // Add a compact badge beside the original text. Its shadow content stays
  // outside Qalam's numeric textContent and never changes table columns.
  function annotate(parts, credits, sheet) {
    const badges = [];
    const ratios = QPA.shares(parts, credits);
    function add(cell, value, caption, description) {
      if (!cell?.isConnected || !Number.isFinite(value)) return;
      const host = el('qalam-mark-gap');
      host.title = description;
      host.setAttribute('aria-label',description);
      host.setAttribute('role','note');
      const root = host.attachShadow({mode:'closed'});
      root.adoptedStyleSheets = [sheet];
      root.append(el('span','pill ' + tone(Number(fmt(value))),caption));
      cell.append(host);
      badges.push(host);
    }
    parts.forEach((part,i) => {
      for (const g of part.groups) {
        if (part.score && g.pair) {
          const detail = ratios && parts.length > 1 ? ' · ' + pp(g.weightedGap * ratios[i]) + ' across the course' : '';
          add(g.cell, g.weightedGap, pp(g.weightedGap) + ' weighted',
            'Estimated gap on marked work · ' + pp(g.pair.gap) + ' × ' + pct(g.coverage) +
            ' = ' + pp(g.weightedGap) + ' in ' + part.name.toLowerCase() + detail +
            (g.coverage < g.weight ? ' · Prorated by listed maximum marks' : '') +
            (g.reconciled ? '' : ' · Qalam’s category total differs from the listed marks'));
        }
        for (const r of g.rows) {
          if (!QPA.paired(r)) continue;
          const d = r.stats.difference;
          add(r.cell, d, delta(d) + (Math.abs(d) === 1 ? ' mark' : ' marks'),
            delta(d) + ' marks vs class · ' + pp(r.stats.gap) +
            (r.stats.relative == null ? '' : ' · ' + delta(r.stats.relative) + '% relative'));
        }
      }
    });
    return badges;
  }

  // History can finish after the student has started using the score slider.
  // Append it without replacing the controls or resetting keyboard focus.
  function appendHistory(root, attendance) {
    const layout = root.querySelector('.course');
    if (!layout || !attendance?.some(p => p.history?.length)) return;
    const ordered = attendance[0].name === 'Lab' ? [...attendance].reverse() : attendance;
    layout.append(courseHistory(ordered));
    refreshDates(root);
  }

  function render(root, view, data) {
    // Use the same component order regardless of Qalam's tab order.
    if (data.attendance?.[0]?.name === 'Lab' && data.attendance.length === 2) {
      data = { ...data, attendance: [...data.attendance].reverse() };
    }
    let body;
    if (data.error) body = note(data.error);
    else if (view === 'book' || view === 'register') body = courseView(data,view === 'book');
    else if (view === 'dashboard') body = compact(data);
    else if (data[view] === undefined) body = note('Loading ' + (view === 'attendance' ? 'attendance' : 'marks') + '…');
    else if (!data[view]) body = note('N/A · check the original course page.');
    else body = view === 'attendance' ? attendanceView(data.attendance, data.credits) :
      resultsView(data.results, data.credits);
    root.replaceChildren(...(body ? [body] : []));
    root.host.toggleAttribute('data-empty', !body);
    refreshDates(root);
  }
  Object.assign(QPA, {render, refreshDates, annotate, semesterView, appendHistory});
})();
