QP.css = `
:host {
  all: initial;
  color-scheme: dark;
}
* {
  box-sizing: border-box;
}
.shell,
.launch {
  --bg: #101015;
  --surface: #191920;
  --hover: #23232c;
  --line: #30303c;
  --fg: #f6f5fb;
  --muted: #afafc1;
  --accent: #bbabff;
  --tint: #29243e;
  --ok: #69e2bd;
  --warn: #ffc57d;
  color: var(--fg);
  font: 14px/1.5 'Inter', 'Segoe UI', Arial, sans-serif;
  letter-spacing: normal;
  text-align: left;
}
.shell[data-theme='light'] {
  color-scheme: light;
  --bg: #f8f8fc;
  --surface: white;
  --hover: #eeedf9;
  --line: #dedeea;
  --fg: #191826;
  --muted: #5d6074;
  --accent: #653ac5;
  --tint: #ede8ff;
  --ok: #087154;
  --warn: #914109;
}
.shell {
  width: min(1140px, 96vw);
  height: min(880px, 94dvh);
  max-height: none;
  max-width: none;
  margin: auto;
  border: 1px solid var(--line);
  border-radius: 22px;
  padding: 0;
  background: radial-gradient(ellipse 75% 260px at 90% 0, #8655ef1c, transparent), var(--bg);
  box-shadow: 0 32px 120px #0007;
  overflow: hidden;
}
.shell[open] {
  display: flex;
  flex-direction: column;
}
.shell::backdrop {
  background: #070711a8;
  backdrop-filter: blur(9px);
}
button,
input,
textarea,
select {
  color: inherit;
  font: inherit;
  accent-color: #8357e7;
}
button,
select,
input[type='search'],
textarea {
  border-radius: 9px;
  background: var(--surface);
  border: 1px solid var(--line);
  padding: 8px 12px;
  min-width: 0;
}
button,
select,
input[type='checkbox'] {
  cursor: pointer;
}
input[type='checkbox'] {
  margin: 0;
  width: 17px;
  height: 17px;
  flex-shrink: 0;
}
button {
  font-weight: 550;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  transition: border-color 0.15s;
}
button:hover:enabled,
select:hover:enabled {
  background: var(--hover);
  border-color: var(--accent);
}
button:disabled,
select:disabled {
  opacity: 0.5;
  cursor: default;
}
button:focus-visible,
input:focus-visible,
select:focus-visible,
textarea:focus-visible,
summary:focus-visible {
  outline: 3px solid var(--accent);
  outline-offset: 2px;
}
.primary,
.launch {
  color: white;
  background: #7044d8;
  border-color: #956ff4;
}
.primary:hover:enabled,
.launch:hover:enabled {
  background: #5e31c7;
}
.launch {
  display: flex;
  position: fixed;
  right: 22px;
  bottom: 22px;
  z-index: 2147483646;
  padding: 12px 18px;
  border-radius: 28px;
  gap: 8px;
  box-shadow: 0 5px 26px #25105350;
  font-weight: 650;
  align-items: center;
}
svg {
  width: 18px;
  height: 18px;
  flex: none;
  display: block;
}
.top,
.bar,
.bottom,
.line,
.brand,
.cluster,
.person,
.status,
.tabs,
.filters,
.spread {
  display: flex;
  align-items: center;
  gap: 10px;
}
.spread,
.top,
.bottom,
.bar {
  justify-content: space-between;
}
.top {
  padding: 18px 28px 0;
}
.brand {
  font-weight: 700;
  font-size: 17px;
  letter-spacing: -0.45px;
}
.mark {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  background: #7448df;
  color: white;
  border-radius: 9px;
  box-shadow: inset 0 1px 2px #ffffff66;
}
.mark svg {
  width: 22px;
  height: 22px;
}
.brand small {
  border-left: 1px solid var(--line);
  padding-left: 13px;
  margin-left: 3px;
  font-weight: 500;
  letter-spacing: 0;
}
small,
.muted {
  font-size: 13px;
  color: var(--muted);
}
.flat,
.icon,
.tab,
.edit {
  border: 1px solid transparent;
  background: none;
  padding: 7px;
  color: var(--muted);
}
.icon {
  height: 36px;
  width: 36px;
}
.bar {
  padding: 21px 28px 19px;
  flex-wrap: wrap;
}
h1,
h2,
h3,
p {
  margin: 0;
  overflow-wrap: anywhere;
}
h1 {
  font-size: clamp(24px, 3vw, 31px);
  letter-spacing: -1.1px;
  line-height: 1.25;
  font-weight: 650;
}
h2 {
  font-size: 18px;
  letter-spacing: -0.45px;
}
h3 {
  font-size: 15px;
}
p {
  margin-top: 5px;
}
.stat {
  display: flex;
  gap: 12px;
  align-items: center;
  font-size: 15px;
  font-variant-numeric: tabular-nums;
}
.stat small {
  display: block;
}
.ring {
  height: 44px;
  width: 44px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: conic-gradient(var(--ok) var(--arc), var(--line) 0);
}
.ring b {
  background: var(--bg);
  border-radius: 50%;
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  color: var(--ok);
}
.filters {
  padding: 0 28px 14px;
  justify-content: space-between;
  flex-wrap: wrap;
}
.tabs {
  gap: 2px;
  background: var(--surface);
  padding: 3px;
  border-radius: 11px;
  border: 1px solid var(--line);
}
.tab {
  padding: 5px 13px;
  font-size: 13px;
}
.tab[aria-pressed='true'] {
  background: var(--tint);
  color: var(--accent);
}
.search {
  position: relative;
  min-width: 200px;
  flex: 0 1 300px;
}
.search svg {
  position: absolute;
  left: 12px;
  top: 11px;
  color: var(--muted);
}
input[type='search'] {
  padding-left: 39px;
  width: 100%;
}
input::placeholder {
  color: var(--muted);
  opacity: 1;
}
.scroll {
  flex: 1;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--line) transparent;
}
.row {
  display: grid;
  grid-template-columns: 20px minmax(190px, 1.5fr) 95px minmax(128px, 0.74fr) minmax(136px, 1.15fr) 116px 78px;
  align-items: center;
  gap: 13px;
  padding: 16px 28px;
  border-bottom: 1px solid var(--line);
}
.row > *,
.person > * {
  min-width: 0;
  overflow-wrap: anywhere;
}
.row:hover {
  background: #9692f009;
}
.row.selected {
  background: #8a6cf10a;
}
.row.head {
  padding-block: 11px;
  color: var(--muted);
  background: var(--surface);
  position: sticky;
  top: 0;
  z-index: 1;
  border-top: 1px solid var(--line);
  font-size: 12px;
  font-weight: 600;
}
.avatar {
  display: grid;
  place-items: center;
  border-radius: 50%;
  flex: none;
  font-size: 12px;
  font-weight: 700;
  width: 34px;
  height: 34px;
  color: var(--accent);
  background: var(--tint);
}
.teacher .avatar {
  color: var(--ok);
  background: color-mix(in srgb, var(--ok) 11%, transparent);
}
.person small,
.person strong {
  display: block;
}
.person small {
  line-height: 1.35;
  margin-top: 3px;
}
.type {
  font-size: 13px;
  color: var(--muted);
  display: flex;
  gap: 6px;
  align-items: center;
}
.type svg {
  width: 16px;
  height: 16px;
}
.status {
  font-size: 12px;
  font-weight: 550;
  gap: 6px;
  color: var(--warn);
}
.status::before {
  content: '';
  display: inline-block;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
  flex-shrink: 0;
}
.ok {
  color: var(--ok);
}
.warn {
  color: var(--warn);
}
.edit {
  display: flex;
  justify-content: space-between;
  text-align: left;
  font-size: 13px;
  padding-inline: 5px;
  font-weight: 400;
}
.edit span {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  overflow-wrap: anywhere;
}
.edit svg {
  width: 15px;
  color: var(--accent);
}
.row select,
.row .open {
  padding: 7px 8px;
  font-size: 13px;
}
.bottom {
  padding: 16px 28px;
  border-top: 1px solid var(--line);
  background: color-mix(in srgb, var(--surface) 92%, transparent);
  backdrop-filter: blur(14px);
  flex-wrap: wrap;
}
.bottom .cluster,
.line,
.spread {
  flex-wrap: wrap;
}
.bottom .primary {
  min-height: 41px;
  padding-inline: 17px;
}
.content {
  padding: 0 28px 24px;
}
.box,
.notice {
  border: 1px solid var(--line);
  background: var(--surface);
  border-radius: 14px;
  padding: 18px;
  margin-bottom: 14px;
  overflow-wrap: anywhere;
}
.notice {
  color: var(--accent);
  background: var(--tint);
  padding: 12px 16px;
  font-size: 13px;
}
.box p {
  white-space: pre-wrap;
}
.box .line,
.box details,
.box label {
  margin-top: 12px;
}
textarea {
  display: block;
  resize: vertical;
  background: var(--bg);
  width: 100%;
  min-height: 92px;
  margin: 10px 0;
}
summary {
  cursor: pointer;
  color: var(--accent);
  font-weight: 550;
}
.question {
  display: grid;
  grid-template-columns: 1fr minmax(108px, 150px);
  gap: 14px;
  align-items: center;
  padding: 10px 0;
  border-top: 1px solid var(--line);
}
.question:first-of-type {
  margin-top: 12px;
}
.question select,
.question strong {
  justify-self: end;
  max-width: 100%;
}
label.check {
  display: flex;
  gap: 10px;
  align-items: center;
  cursor: pointer;
}
.notice:empty {
  display: none;
}
progress {
  width: 100%;
  height: 14px;
  accent-color: var(--accent);
}
.toast {
  padding: 10px 28px;
  color: var(--warn);
  font-size: 13px;
}
.toast:empty {
  display: none;
}
@media (max-width: 960px) {
  .row {
    grid-template-columns: 20px 1fr minmax(122px, auto) 104px;
    gap: 10px;
  }
  .row:not(.head) .type {
    grid-column: 2;
    grid-row: 2;
  }
  .row:not(.head) select,
  .row:not(.head) .dash {
    grid-column: 3;
    grid-row: 1;
  }
  .row:not(.head) .status {
    grid-column: 4;
    grid-row: 1;
  }
  .row:not(.head) .edit {
    grid-column: 3;
    grid-row: 2;
    max-width: 195px;
  }
  .row:not(.head) .open {
    grid-column: 4;
    grid-row: 2;
  }
  .head span:nth-child(n + 3) {
    display: none;
  }
}
@media (max-width: 650px) {
  .shell {
    width: 100vw;
    height: 100dvh;
    border-radius: 0;
    border: none;
  }
  .top,
  .bar,
  .filters,
  .bottom,
  .content,
  .row,
  .toast {
    padding-inline: 15px;
  }
  .top {
    padding-top: 10px;
  }
  .bar {
    padding-block: 14px;
  }
  .stat,
  .brand small,
  .avatar {
    display: none;
  }
  .filters {
    gap: 8px;
    padding-bottom: 9px;
  }
  .search {
    flex-basis: 100%;
  }
  .tabs {
    width: 100%;
  }
  .tab {
    flex: 1;
    padding-inline: 5px;
  }
  .row {
    grid-template-columns: 19px 1fr 114px;
    padding-block: 13px;
  }
  .row:not(.head) .status {
    grid-column: 3;
    grid-row: 2;
  }
  .row:not(.head) .open {
    grid-column: 3;
    grid-row: 3;
  }
  .row:not(.head) .edit {
    grid-column: 2;
    grid-row: 3;
    max-width: none;
  }
  .head span:nth-child(n + 3) {
    display: none;
  }
  .bottom {
    padding-block: 10px;
    gap: 8px;
  }
  .bottom .cluster {
    gap: 6px;
  }
  .bottom button,
  .bottom select {
    font-size: 13px;
    padding-inline: 8px;
  }
  .box {
    padding: 13px;
  }
  .question {
    grid-template-columns: 1fr;
    gap: 6px;
  }
  .question select,
  .question strong {
    justify-self: start;
  }
}
:host-context(html[data-qp-motion]) * {transition:none!important}
@media (prefers-reduced-motion: reduce) {
  * {
    transition: none !important;
  }
}
`;
