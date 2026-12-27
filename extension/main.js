(() => {
  if (location.pathname !== '/student/qa/feedback' || globalThis.qalamPlusMounted) return;
  globalThis.qalamPlusMounted = true;
  const storage = {
    async read() {
      return (await chrome.storage.local.get('theme')).theme || document.documentElement.dataset.qpSkin || 'dark';
    },
    save(theme) {
      return chrome.storage.local.set({ theme });
    },
    clear() {
      return chrome.storage.local.clear();
    },
  };
  // Keep card associations inside this document only. Reading a link never starts a survey.
  const links = new WeakMap();
  const api = {
    storage,
    list() {
      if (location.pathname !== '/student/qa/feedback') throw Error('Return to QA Feedback.');
      const entries = QP.discover(document);
      return entries.map(({ anchor, ...card }) => {
        card.identity = anchor || card;
        links.set(card, anchor?.getAttribute('href'));
        return card;
      });
    },
    same(a, b) {
      return links.get(a) === links.get(b);
    },
    async request(card, op, extra = {}) {
      if (location.pathname !== '/student/qa/feedback') throw Error('Session changed.');
      const current = QP.discover(document).filter(c => c.key === card.key);
      if (current.length !== 1 || current[0].anchor?.getAttribute('href') !== links.get(card))
        throw Error('This card has changed. Refresh the feedback list.');
      if (current[0].state === 'Completed') return { state: 'completed' };
      if (!QP.canInspect(current[0])) throw Error('Confirm status in Qalam.');
      // Blank list status permits inspection of a direct form, never starting a new attempt.
      if (op === 'start' && (card.state !== 'Pending' || current[0].state !== 'Pending'))
        return { state: 'invalid', reason: 'Verify the changed survey status in Qalam.' };
      return chrome.runtime.sendMessage({ op, url: current[0].anchor.href, type: card.type, ...extra });
    },
  };
  const host = document.createElement('div');
  host.style.setProperty('all', 'initial', 'important');
  document.documentElement.append(host);
  QP.mount(host.attachShadow({ mode: 'closed' }), api);
})();
