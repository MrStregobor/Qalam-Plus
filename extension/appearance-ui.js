// Shared static markup for the extension popup and the isolated in-page menu.
// No strings from Qalam or storage are parsed as HTML.
globalThis.QPAppearance = (() => {
  const markup = `
<header><svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true"><path d="M18 7a9 9 0 1 0 5 10M19 19l7 7M24 4v9m-4.5-4.5h9"/></svg> Qalam<span>+</span></header>
<h1 id="qp-title">Portal appearance</h1>
<form>
<fieldset><legend>Theme</legend>
<div class="modes">
<label><input type="radio" name="mode" value="dark"><i></i>Dark</label>
<label><input type="radio" name="mode" value="light"><i></i>Light</label>
<label><input type="radio" name="mode" value="system"><i></i>System</label>
<label><input type="radio" name="mode" value="original"><i></i>Original</label>
</div></fieldset>
<fieldset id="tuning"><legend>Cards and readability</legend>
<label>Course icons<select id="icons">
<option value="initials">Title initials</option>
<option value="geometry">Geometric</option>
<option value="off">Off</option>
</select></label>
<label>Opacity <output for="opacity"></output><input id="opacity" type="range" min="45" max="100"></label>
<label>Blur <output for="blur"></output><input id="blur" type="range" min="0" max="32"></label>
<label>Text size <output for="scale"></output><input id="scale" type="range" min="90" max="125" step="5"></label>
<label>Compact spacing<input type="checkbox" id="compact"></label>
<label>High contrast<input type="checkbox" id="contrast"></label>
</fieldset>
<details>
<summary>More settings</summary>
<fieldset id="advanced">
<label>Accent<select id="accent">
<option value="violet">Violet</option><option value="mint">Mint</option>
<option value="amber">Amber</option><option value="sky">Sky</option>
</select></label>
<label>Table spacing<select id="rows">
<option value="auto">Match layout</option><option value="tight">Compact</option><option value="roomy">Comfortable</option>
</select></label>
<label>Reduce motion<input type="checkbox" id="reducedMotion"></label>
<label>Background lines<input type="checkbox" id="lines"></label>
<label>Today’s date<input type="checkbox" id="date"></label>
</fieldset>
<fieldset><legend>Academic panels</legend>
<label>Dashboard<input type="checkbox" id="dashboardCards"></label>
<label>Attendance and planner<input type="checkbox" id="attendanceCards"></label>
<label>Results and Grade Book<input type="checkbox" id="resultCards"></label>
</fieldset>
</details>
<footer><button type="button">Reset appearance</button><span role="status"></span></footer>
</form>
`;
  const styles = `
*{box-sizing:border-box}
.settings{margin:0;padding:16px 20px;width:342px;font:500 13px/1.45 Inter,system-ui,sans-serif;color:#f2f6ff;background:radial-gradient(ellipse at 0 0,#2c242f,transparent 55%),radial-gradient(ellipse at 100% 0,#192622,transparent 50%),#101012;background-repeat:no-repeat;color-scheme:dark;accent-color:#bca8ff}
header,footer,label{display:flex;align-items:center}
header{font-size:18px;font-weight:700;letter-spacing:-.6px}
header span{color:#bbaaff}
svg{border-radius:10px;background:linear-gradient(130deg,#aa93ff,#6851d5);fill:none;stroke:white;stroke-width:2;stroke-linecap:round;margin-right:9px;padding:3px}
h1{font-size:20px;letter-spacing:-.65px;margin:9px 0}
fieldset{border:0;padding:0;margin:0 0 7px;min-width:0}
legend{color:#c7c5ce;font-size:12px;padding:0 0 8px}
.modes{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.modes label{position:relative;flex-direction:column;gap:7px;padding:9px 3px;border-radius:11px;background:#ffffff0a;border:1px solid #ffffff24;cursor:pointer;font-size:12px}
.modes label:has(:checked){background:#ad95ff26;border-color:#baa5ff}
.modes label:has(:focus-visible),:focus-visible{outline:2px solid #83ebd7;outline-offset:2px}
.modes input{position:absolute;opacity:0;inset:0;cursor:pointer}
i{width:min(46px,100%);height:30px;border-radius:6px;background:linear-gradient(120deg,#352d39,#17181a);box-shadow:inset 0 0 0 1px #ffffff35}
[value=light]+i{background:linear-gradient(135deg,#d9d1ff,#d6ffff)}
[value=system]+i{background:linear-gradient(115deg,#29272b 50%,#d2ebff 50%)}
[value=original]+i{background:linear-gradient(#0f507a 28%,#fff 28%)}
fieldset:not(:first-child) label,footer{justify-content:space-between;flex-wrap:wrap}
fieldset:not(:first-child) label{margin:0 0 6px}
details{border-block:1px solid #ffffff21;margin:0 0 12px}
summary{cursor:pointer;color:#d6c7ff;font-weight:620;padding:9px 0}
details fieldset{padding:5px 0 0}
.settings{scrollbar-width:thin}
.settings:has(details[open]){overflow-y:auto}
body.settings:has(details[open]){max-height:590px}
legend{font-weight:600}
#advanced:disabled,#tuning:disabled{opacity:.6}
input{cursor:pointer}
input[type=range]{width:100%;margin:6px 0}
input[type=checkbox]{height:18px;width:18px}
output,[role=status]{color:#d0c6e6;font-size:12px;font-variant-numeric:tabular-nums}
button{font:inherit;background:#ffffff0b;color:inherit;border:1px solid #ffffff32;padding:8px 12px;border-radius:8px;cursor:pointer}
button:hover,.modes label:hover{background:#ffffff18}
select{border-radius:8px;border:1px solid #ffffff32;background:#212124;color:inherit;font:inherit;padding:6px 10px;cursor:pointer}

:host{all:initial}
.trigger{display:flex;gap:7px;align-items:center;justify-content:center;height:30px;padding:0 10px;
  font:600 13px/1 system-ui,sans-serif;background:var(--qp-wash,#f1edff);
  color:var(--qp-accent,#513a9a);border:1px solid var(--qp-stroke,#d5caee)}
.trigger svg{padding:0;background:none;margin:0;border-radius:0}
.trigger:hover,.trigger[aria-expanded=true]{background:color-mix(in srgb,currentColor 12%,var(--qp-menu,#fff))}
.trigger:focus-visible,.settings :focus-visible{outline:2px solid var(--qp-accent,#7154bd);outline-offset:2px}
.settings[popover]{position:fixed;inset:94px 12px auto auto;margin:0;width:min(342px,100vw - 24px);
  max-height:calc(100dvh - 106px);overflow:auto;overscroll-behavior:contain;
  border:1px solid #ffffff26;border-radius:18px;box-shadow:0 18px 58px #0006}
.settings[popover] header button{margin-left:auto;padding:3px 9px;font-size:17px}
@media(max-width:380px){.settings[popover]{padding:12px}.modes label{padding-inline:1px;font-size:11px}}
`;

  function render(container) {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(styles);
    container.getRootNode().adoptedStyleSheets = [sheet];
    container.className = 'settings';
    container.innerHTML = markup;
    const form = container.querySelector('form');
    const statusText = form.querySelector('[role=status]');
    const ranges = ['opacity','blur','scale'];
    function refresh() {
      for (const group of form.querySelectorAll('#tuning,#advanced'))
        group.disabled = form.elements.mode.value === 'original';
      for (const id of ranges) {
        form.querySelector('output[for="'+id+'"]').value = form.elements[id].value + (id==='blur'?'px':'%');
      }
    }
    function show(settings) {
      for (const [id,value] of Object.entries(settings)) {
        if (typeof value === 'boolean') form.elements[id].checked = value;
        else form.elements[id].value = value;
      }
      refresh();
    }
    async function save() {
      const elements = form.elements;
      const value = {};
      for (const [id,initial] of Object.entries(QPDisplay.defaults)) {
        const field = elements[id];
        value[id] = typeof initial === 'boolean' ? field.checked :
          typeof initial === 'number' ? field.valueAsNumber : field.value;
      }
      try {
        await QPDisplay.write(value);
        statusText.textContent = 'Saved locally';
      } catch { statusText.textContent = 'Save failed'; }
    }
    const more = form.querySelector('details');
    more.addEventListener('toggle',()=>{
      if (more.open) more.scrollIntoView({block:'nearest',behavior:'instant'});
    });
    form.addEventListener('submit',event=>event.preventDefault());
    form.addEventListener('input',refresh);
    form.addEventListener('change',save);
    form.querySelector('button').addEventListener('click',()=>{show(QPDisplay.defaults);save();});
    return show;
  }

  function createMenu() {
    const host = document.createElement('qalam-appearance');
    const root = host.attachShadow({mode:'closed'});
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'trigger';
    button.setAttribute('aria-expanded','false');
    button.setAttribute('aria-haspopup','dialog');
    button.innerHTML = `<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
      <path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2.5"/><circle cx="15" cy="17" r="2.5"/></svg>Appearance`;
    const panel = document.createElement('div');
    panel.popover = 'auto';
    panel.setAttribute('role','dialog');
    panel.setAttribute('aria-labelledby','qp-title');
    button.popoverTargetElement = panel;
    root.append(button,panel);
    const show = render(panel);
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = '×';
    close.setAttribute('aria-label','Close appearance');
    close.addEventListener('click',()=>{panel.hidePopover();button.focus();});
    panel.querySelector('header').append(close);
    panel.addEventListener('toggle',event=>{
      const open = event.newState === 'open';
      host.toggleAttribute('data-open',open);
      button.setAttribute('aria-expanded',String(open));
      if (open) panel.querySelector('input:checked')?.focus({preventScroll:true});
    });
    // Keep portal keyboard shortcuts out of the settings form.
    panel.addEventListener('keydown',event=>event.stopPropagation());
    return {host,show};
  }
  return {render,createMenu};
})();
