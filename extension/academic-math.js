// Keep calculations independent from Qalam markup. Null means no defensible value.
globalThis.QPA = (() => {
  const valid = n => Number.isFinite(n) && n >= 0;
  const sum = (items, fn) => items.reduce((total, item, index) => total + fn(item, index), 0);
  function attendance(attended, total) {
    if (!valid(attended) || !valid(total) || !total || attended > total) return null;
    return { attended, total, missed: total - attended, rate: 100 * attended / total };
  }

  // Credit splits supplied by the user, restricted to the confirmed component sets.
  function units(parts, credits) {
    if (parts.length === 1 && ['Course', 'Lecture'].includes(parts[0].name)) return [1];
    if (parts.length !== 2 || ![3, 4].includes(credits) ||
        !['Lecture', 'Lab'].every(k => parts.some(p => p.name === k))) return null;
    return parts.map(p => p.name === 'Lab' ? 1 : credits - 1);
  }

  function shares(parts, credits) {
    const weights = units(parts, credits);
    if (!weights) return null;
    const total = sum(weights, w => w);
    return weights.map(w => w / total);
  }

  // Use one threshold for the whole course. Each option changes only that
  // component, keeping the other component at its current or simulated rate.
  function attendancePlan(parts, credits, changes = {}, target = 75) {
    const weights = units(parts, credits);
    if (!weights || !Number.isInteger(target) || target < 1 || target > 100) return null;
    const totalWeight = sum(weights, w => w);
    const records = [];
    for (const {name, record} of parts) {
      if (!record) return null;
      const {attend = 0, miss = 0} = changes[name] || {};
      if (![attend, miss].every(n => Number.isSafeInteger(n) && n >= 0 && n <= 999)) return null;
      const projected = attendance(record.attended + attend, record.total + attend + miss);
      if (!projected) return null;
      records.push(projected);
    }
    const options = records.map(({attended, total}, i) => {
      const other = records[1 - i];
      // Solve required / scale for the minimum acceptable fraction in this
      // component. Cross-multiplication avoids rounding the other percentage.
      const base = other?.total ?? 1;
      const scale = 100 * weights[i] * base;
      const required = target * totalWeight * base -
        (other ? 100 * weights[1 - i] * other.attended : 0);
      const balance = scale * attended - required * total;
      const leaves = required <= 0 ? Infinity : Math.max(0, Math.floor(balance / required));
      const recovery = balance >= 0 ? 0 : scale <= required ? null :
        Math.ceil(-balance / (scale - required));
      return { name: parts[i].name, leaves, recovery, balance, scale, total,
        points: records[i].rate * weights[i] / totalWeight };
    });
    const first = options[0];
    const margin = first.balance / (totalWeight * first.total * (records[1]?.total ?? 1));
    return { rate: target + margin, margin, eligible: first.balance >= 0, options };
  }

  // Session dates are calendar dates in Pakistan. They are not edit timestamps.
  function classAge(date, now = new Date()) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    const instant = new Date(date + 'T00:00:00Z');
    if (!Number.isFinite(+instant) || instant.toISOString().slice(0, 10) !== date) return null;
    const localDay = new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'Asia/Karachi', year:'numeric', month:'2-digit', day:'2-digit',
    }).format(now);
    const age = (Date.parse(localDay + 'T00:00:00Z') - instant) / 86400000;
    return Number.isInteger(age) && age >= 0 ? age : null;
  }

  // Hypothetically replace one paired category, retaining the comparison coverage.
  function scenario(parts, credits, part, group, percent) {
    if (!valid(percent) || percent > 100 || !group?.pair || !parts.includes(part) ||
        !part.groups.includes(group)) return null;
    const score = subject(parts, credits);
    if (!score) return null;
    const fraction = shares(parts, credits)[parts.indexOf(part)];
    const change = fraction * group.coverage * (percent - group.pair.me) / score.coverage;
    return { me: score.me + change, gap: score.gap + change, change };
  }

  function marks(mine, average, max) {
    if (!valid(max) || !max) return null;
    const me = valid(mine) ? 100 * mine / max : null;
    const peer = valid(average) ? 100 * average / max : null;
    const difference = me === null || peer === null ? null : mine - average;
    return {
      me, peer, difference,
      gap: difference === null ? null : 100 * difference / max,
      relative: difference === null || !average ? null : 100 * difference / average,
    };
  }

  // Qalam can display 0/0 (student/class) on an entire ungraded category.
  // There is no posting flag. Never count ambiguous rows as completed work.
  function paired(row) {
    return row.consistent && valid(row.max) && row.max > 0 &&
      valid(row.mine) && valid(row.average) && (row.mine > 0 || row.average > 0);
  }

  function category({weight, published, rows, name}) {
    const result = { name, weight, published: rows.length ? published : null, rows, pair: null };
    if (!valid(weight) || weight > 100 || !weight || !rows.length) return result;
    const marked = rows.filter(paired);
    if (!marked.length || rows.some(r => !valid(r.max) || !r.max ||
        r.mine > r.max || r.average > r.max)) return result;

    // Descriptive comparison of the same marked assessments on both sides.
    // The portal's percentage can include placeholders or use a different rule.
    // Never infer a class total from that percentage or project an official grade.
    const possible = sum(rows, r => r.max);
    const comparable = sum(marked, r => r.max);
    const pair = marks(sum(marked, r => r.mine), sum(marked, r => r.average), comparable);
    // Check the displayed student total independently. This diagnostic never
    // supplies a mark, class average or denominator for the paired percentages.
    result.reconciled = valid(published) && rows.every(r => r.consistent && valid(r.mine)) &&
      Math.abs(100 * sum(rows, r => r.mine) / possible - published) <= 0.005001;
    result.pair = pair;
    // Estimate each item's share from its maximum within the listed category.
    // Missing pairs reserve their share without contributing to either score.
    result.coverage = weight * comparable / possible;
    result.weightedGap = pair.gap * result.coverage / 100;
    return result;
  }

  function comparison(earned, benchmark, coverage) {
    if (!(coverage > 0) || coverage > 100.000001) return null;
    const me = 100 * earned / coverage, peer = 100 * benchmark / coverage;
    return { me, peer, gap: me - peer, weightedGap: earned - benchmark, coverage, earned, benchmark };
  }

  function component(groups) {
    if (groups.some(g => !valid(g.weight) || g.weight > 100) ||
        sum(groups, g => g.weight) > 100.000001) return null;
    const matched = groups.filter(g => g.pair);
    return comparison(
      sum(matched, g => g.coverage * g.pair.me / 100),
      sum(matched, g => g.coverage * g.pair.peer / 100),
      sum(matched, g => g.coverage)
    );
  }

  function subject(parts, credits) {
    const ratios = shares(parts, credits);
    if (!ratios) return null;
    // A component with no pairs contributes no weight to either side.
    const weighted = key => sum(parts, (p, i) => p.score ? p.score[key] * ratios[i] : 0);
    return comparison(weighted('earned'), weighted('benchmark'), weighted('coverage'));
  }

  // Credit-weight like quantities before normalizing. An empty Grade Book
  // belongs in the course count, but contributes no points or paired weight.
  function semester(courses) {
    if (!courses.length || !courses[0].term || new Set(courses.map(c => c.id)).size !== courses.length ||
        courses.some(c => !c.id || c.term !== courses[0].term || !valid(c.credits) || !c.credits)) return null;
    const matched = courses.filter(c => c.score);
    if (matched.length < 2) return null;
    const credits = sum(courses, c => c.credits);
    const weighted = key => sum(matched, c => c.credits * c.score[key]) / credits;
    const score = comparison(weighted('earned'), weighted('benchmark'), weighted('coverage'));
    if (!score) return null;
    const above = matched.filter(c => c.score.gap > 1e-9).length;
    const below = matched.filter(c => c.score.gap < -1e-9).length;
    return { ...score, above, below, count:matched.length, total:courses.length };
  }

  return { attendance, attendancePlan, shares, classAge, scenario, marks, paired, category, component, subject, semester };
})();
