// Shared by the portal theme and the toolbar popup only.
globalThis.QPDisplay = (() => {
  const key = 'dashboardAppearance';
  const modes = ['dark','light','system','original'];
  const defaults = {
    accent:'violet', rows:'auto', reducedMotion:false, lines:true, date:true,
    dashboardCards:true, attendanceCards:true, resultCards:true,
    mode:'dark', icons:'initials', blur:22, opacity:65, scale:100, contrast:false, compact:false };
  function normalize(value) {
    const settings = { ...defaults };
    if (modes.includes(value?.mode)) settings.mode = value.mode;
    if (['initials','geometry','off'].includes(value?.icons)) settings.icons = value.icons;
    if (['violet','mint','amber','sky'].includes(value?.accent)) settings.accent = value.accent;
    if (['auto','tight','roomy'].includes(value?.rows)) settings.rows = value.rows;
    for (const [name,min,max] of [['blur',0,32],['opacity',45,100],['scale',90,125]]) {
      const n = value?.[name];
      if (Number.isInteger(n) && n >= min && n <= max) settings[name] = n;
    }
    for (const [name,fallback] of Object.entries(defaults)) {
      if (typeof fallback === 'boolean' && typeof value?.[name] === 'boolean') settings[name] = value[name];
    }
    return settings;
  }
  async function read() {
    return normalize((await chrome.storage.local.get(key))[key]);
  }
  function write(settings) {
    return chrome.storage.local.set({[key]:normalize(settings)});
  }
  return {key, defaults, normalize, read, write};
})();
