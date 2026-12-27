// Keep only tab ownership in browser-session memory. Chromium can drop
// openerTabId when someone switches tabs, moves a tab or changes a group.
const origin = 'https://qalam.nust.edu.pk';
const list = '/student/qa/feedback';
const key = id => 'survey-tab-' + id;
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

function allowed(url) {
  const u = new URL(url);
  return (
    u.origin === origin &&
    !u.username &&
    !u.password &&
    !u.search &&
    !u.hash &&
    /^\/survey\/[^/]+\/[^/]+$/.test(u.pathname) &&
    !u.pathname.startsWith('/survey/print/')
  );
}

chrome.tabs.onRemoved.addListener(id => {
  chrome.storage.session.remove(key(id));
});

async function inspect(m) {
  // Only read-only probes may be repeated while document_idle scripts load.
  for (let attempt = 0; attempt < 5; attempt++) {
    const tab = await chrome.tabs.get(m.id).catch(() => null);
    if (!tab) return { state: 'closed' };
    if (tab.discarded) return { state: 'discarded' };
    try {
      const response = await chrome.tabs.sendMessage(m.id, m, { frameId: 0 });
      if (response && response.state !== 'loading') return response;
    } catch {
      // A tab may still be navigating or have no survey script, e.g. after sign-out.
    }
    if (attempt < 4) await pause(tab.status === 'loading' ? 1800 : 200 * (attempt + 1));
  }
  return { state: 'unreachable' };
}

async function relay(m, sender) {
  const source = new URL(sender.url);
  if (
    sender.id !== chrome.runtime.id ||
    sender.frameId !== 0 ||
    !sender.tab ||
    !sender.documentId ||
    source.origin !== origin ||
    source.pathname !== list ||
    !allowed(m.url)
  )
    return { state: 'mismatch' };

  if (m.op === 'open') {
    const tab = await chrome.tabs.create({
      url: m.url,
      windowId: sender.tab.windowId,
      active: m.background !== true,
    });
    await chrome.storage.session.set({ [key(tab.id)]: sender.documentId });
    return { id: tab.id };
  }
  if (!Number.isInteger(m.id) || !['inspect', 'start', 'apply', 'focus'].includes(m.op))
    return { state: 'mismatch' };
  const stored = await chrome.storage.session.get(key(m.id));
  if (!stored[key(m.id)]) return { state: 'closed' };
  if (stored[key(m.id)] !== sender.documentId) return { state: 'mismatch' };
  if (m.op === 'focus') {
    const tab = await chrome.tabs.update(m.id, { active: true }).catch(() => null);
    return tab ? { id: m.id } : { state: 'closed' };
  }
  if (m.op === 'inspect') return inspect(m);
  // An interrupted write is uncertain. Never resend it.
  return chrome.tabs.sendMessage(m.id, m, { frameId: 0 });
}

chrome.runtime.onMessage.addListener((m, sender, reply) => {
  relay(m, sender).then(reply, () => {
    const state = m.op === 'start' ? 'startUnknown' : m.op === 'apply' ? 'uncertain' : 'unavailable';
    reply({ state });
  });
  return true;
});
