(() => {
  const nonce = crypto.randomUUID();
  let locked = false;
  let startAttempted = false;
  chrome.runtime.onMessage.addListener((m, sender, reply) => {
    if (sender.id !== chrome.runtime.id || sender.tab || !['inspect', 'start', 'apply'].includes(m.op))
      return;
    // Ignore a fragment only. Both private path segments, origin and query must match.
    const here = () =>
      location.href.split('#')[0] === m.url && !location.pathname.startsWith('/survey/print/');
    if (!here() || locked) {
      reply({ state: locked ? 'locked' : 'mismatch' });
      return;
    }
    if (m.op === 'inspect') {
      if (document.readyState === 'loading') {
        reply({ state: 'loading' });
        return;
      }
      QP.parseSurvey(document, m.type).then(({ state, snapshot }) => {
        if (!here() || locked) return reply({ state: 'mismatch' });
        reply({ state: state === 'start' && startAttempted ? 'startUnknown' : state, snapshot, nonce });
      }, error => {
        reply({
          state: 'invalid',
          reason: error.name === 'Error' ? error.message : 'Form structure changed.',
        });
      });
      return true;
    }
    if (m.op === 'start') {
      if (m.nonce !== nonce || startAttempted) {
        reply({ state: 'startUnknown' });
        return;
      }
      locked = true;
      startAttempted = true;
      Promise.resolve()
        .then(() => QP.startSurvey(document, m.type, here))
        .then(
          result => {
            locked = false;
            reply({ ...result, nonce });
          },
          () => {
            locked = false;
            reply({ state: 'startUnknown' });
          }
        );
      return true;
    }
    if (m.plan.nonce !== nonce || m.plan.type !== m.type) {
      reply({ state: 'failed' });
      return;
    }
    locked = true;
    QP.applyReviewed(document, m.plan, m.submit, here).then(
      state => {
        locked = !['filled', 'failed'].includes(state);
        reply({ state });
      },
      () => reply({ state: 'uncertain' })
    );
    return true;
  });
})();
