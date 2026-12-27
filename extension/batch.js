(() => {
  const { ratings, questions } = QP;
  const freeze = value => {
    if (value && typeof value === 'object') {
      for (const child of Object.values(value)) freeze(child);
      Object.freeze(value);
    }
    return value;
  };

  function prepare(d, packet, replace = false) {
    const { key, type, course, teacher, rating, comment, id } = d;
    const issues = [];
    const before = packet?.snapshot;
    const state = packet?.state;
    const skipped = state === 'completed';
    const defaults = questions[type].map((_, i) => d.overrides[i] || rating);
    const notes = {
      start: 'Press Start Survey in the opened Qalam tab or use Open & Start Selected.',
      startUnknown:
        'Start could not be verified. Inspect the Qalam tab, then use Check again. Qalam+ will not repeat this start.',
      stopped: 'Not processed. Check the remaining selections before continuing.',
      closed: 'The survey tab was closed. Reopen it, then check again.',
      discarded: 'Brave suspended the survey tab. View it, wait for it to load and check again.',
      unreachable:
        'Qalam+ could not reach the survey. View the tab and check that you are signed in and the form has loaded.',
      unavailable:
        'The extension connection was interrupted. Check again after the tab finishes loading.',
      mismatch:
        'The linked tab no longer matches this survey. Return to the exact original form or reopen it.',
      locked:
        'This form is processing or already processed. Verify its status in Qalam before continuing.',
      invalid: packet?.reason || 'Unexpected questionnaire.',
      unopened: 'Open the survey in Qalam. Press Start Survey only if shown, then check again.',
    };
    if (!skipped) {
      if (!before || state !== 'ready') issues.push(notes[state] || 'Could not verify this form.');
      if (!ratings.includes(rating) || !defaults.every(a => ratings.includes(a)))
        issues.push('Choose a rating.');
      if (!comment.trim()) issues.push('Enter a comment.');
      if (
        before &&
        (before.answers.length !== defaults.length ||
          before.answers.some(a => a && !ratings.includes(a)))
      )
        issues.push('Unexpected existing answers.');
    }
    const hasText = !!before?.text.trim();
    const existing = !!before && (before.answers.some(Boolean) || hasText);
    const answers = defaults.map((v, i) => (!replace && before?.answers[i]) || v);
    const text = !replace && hasText ? before.text : comment;
    if (
      before &&
      (!text.trim() || text.length < before.min || (before.max >= 0 && text.length > before.max))
    )
      issues.push('Check the required comment length.');
    return freeze({
      key,
      type,
      course,
      teacher,
      rating,
      id,
      answers,
      text,
      replace,
      existing,
      nonce: packet?.nonce,
      before,
      issues,
      skipped,
    });
  }

  class Batch {
    #used = false;
    #stop = false;
    constructor(plans) {
      this.plans = freeze([...plans]);
    }
    stop() {
      this.#stop = true;
    }
    async run({ submit, confirmed, acknowledged, send, progress }) {
      if (
        this.#used ||
        !acknowledged ||
        (submit && !confirmed) ||
        !this.plans.length ||
        this.plans.some(
          p => p.issues.length || (!p.skipped && (!p.before || !p.nonce || !p.text?.trim()))
        ) ||
        new Set(this.plans.map(p => p.key)).size !== this.plans.length ||
        new Set(this.plans.map(p => p.id)).size !== this.plans.length
      )
        throw Error('A fresh, valid review and confirmation are required.');
      this.#used = true;
      const results = [];
      for (const p of this.plans) {
        let state = 'skipped';
        if (!this.#stop && !p.skipped) {
          progress(p, results.length);
          try {
            state = await send(p, submit);
          } catch {
            state = 'uncertain';
          }
          if (!['skipped', 'failed', 'uncertain', submit ? 'completed' : 'filled'].includes(state))
            state = 'uncertain';
          if (state === 'failed' || state === 'uncertain') this.#stop = true;
        }
        results.push({ plan: p, state });
      }
      return results;
    }
  }
  Object.assign(QP, { prepare, Batch });
})();
