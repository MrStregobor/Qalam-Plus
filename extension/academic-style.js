// Keep the original light palette when Qalam's shell is absent or styling is off.
QPA.style = `
:host {
  all:initial; display:block; color-scheme:light; container-type:inline-size;
  --ink:#172f51; --muted:#465f79; --line:rgba(49,86,144,.15); --wash:rgba(255,255,255,.64);
  --brand:#334fa6; --peer:#879cb7; --good:#00694f; --warn:#b31837;
  --lecture:#4768cc; --lab:#0d9488;
  --glass:radial-gradient(ellipse at 100% 0%,#d4f3f57a,transparent 58%),
          radial-gradient(ellipse at 0% 100%,#dae5ff85,transparent 62%),
          linear-gradient(122deg,#fbfdffed,#f3f7ffcc);
  color:var(--ink); background:transparent;
  font:500 13px/1.45 system-ui,sans-serif; font-variant-numeric:tabular-nums;
  letter-spacing:normal; text-align:left; white-space:normal; overflow-wrap:anywhere;
}
:host([data-page="dashboard"]){
  margin:0 12px 12px;color:var(--qp-ink,var(--ink));
  --muted:var(--qp-sub,#465f79);--good:var(--qp-good,#00694f);--warn:var(--qp-bad,#b31837);
  --line:var(--qp-stroke,rgba(49,86,144,.15));--brand:var(--qp-accent,#334fa6);
  font-family:var(--qp-font,system-ui,sans-serif);font-size:calc(13px * var(--qp-size,1));
}
:host([data-page="dashboard"]) .compact{
  background:var(--qp-wash,var(--glass));box-shadow:none;border-color:var(--line);backdrop-filter:none;
}
:host([data-page="dashboard"]) .pill{background:color-mix(in srgb,currentColor 12%,transparent);font-size:1em}
:host([data-page="dashboard"]) .muted{font-size:.92em}
:host([data-page="dashboard"]) .dates :is(.pair,time){font-size:calc(11.5px * var(--qp-size,1))}
:host([data-page="dashboard"]) time{color:var(--qp-ink,var(--ink))}
:host([data-page="attendance"]),:host([data-page="results"]){padding:0 10px 26px}
:host([data-page="book"]),:host([data-page="register"]){margin-block:18px 24px}
*{box-sizing:border-box;min-width:0}
strong{font-weight:680}
h3{font-size:15px;letter-spacing:-.3px;margin:0 0 16px;font-weight:700}
.compact,:host([data-page="attendance"]) .section,:host([data-page="results"]) .section,.pane{
  background:var(--glass);border:1px solid rgba(119,148,193,.26);border-radius:15px;
  box-shadow:0 4px 12px #3b64900a,inset 0 1.5px 0 #fff,inset 1px 0 0 #ffffffad;
  padding:13px;
}
@supports (backdrop-filter:blur(1px)) {
  .compact,.pane,:host([data-page="attendance"]) .section,:host([data-page="results"]) .section {
    backdrop-filter:blur(18px) saturate(145%);
  }
}
.course{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,287px),1fr));gap:14px}
.pane{padding:18px;box-shadow:inset 0 1.5px 0 white,0 5px 20px #304b7510}
.line,.pair,.history,.fields,.target,.dates{display:flex;align-items:center;gap:6px}
.line,.dates{justify-content:space-between;flex-wrap:wrap}
.line> :last-child{text-align:right}
.muted,.note,.dates,time{color:var(--muted);font-size:12px}
.note{margin-top:4px}
.compact{display:grid;grid-template-columns:1fr auto;gap:9px 8px;padding:11px 12px}
.stat{display:grid;gap:4px;align-content:start;justify-items:start}
.stat>.muted:first-child{font-weight:630}
.stat.below strong{color:var(--warn)}
.end{justify-items:end}
.pair{font-size:12px;flex-wrap:wrap;row-gap:1px}
:host(qalam-semester){margin:0 0 16px}
.semester{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px 24px;padding:11px 16px}
.semester .pair{font-size:13px;gap:8px}
.semester .muted:not(:first-child){margin-inline-start:6px}
@container (max-width:640px){.semester{display:grid;grid-template-columns:1fr}.semester .pair{justify-content:space-between}}
.dates{grid-column:1/-1;border-top:1px solid var(--line);padding-top:7px;gap:4px}
.dates .pair,.dates time{font-size:11px;gap:4px}
time{color:var(--ink);font-weight:620}
.pill,.history span{font-size:13px;white-space:nowrap;border-radius:7px;padding:3px 7px;background:var(--wash)}
.positive{color:var(--good)}
.negative{color:var(--warn)}
.neutral{color:var(--brand)}
.pill,.history span{background:color-mix(in srgb,currentColor 10%,#ffffffbe)}
.part{border-top:1px solid var(--line);padding-top:10px;margin-top:10px}
.part .line+.line{margin-top:3px}
.total{font-size:24px;letter-spacing:-.8px;line-height:1.22}
.track{position:relative;height:7px;border-radius:8px;background:#d8e2ef;flex:1}
.bar{height:100%;background:linear-gradient(90deg,#5651c7,#8273da);border-radius:inherit}
.peer{background:var(--peer)}
.threshold{display:flex;margin:12px 0;height:8px}
.threshold+.part{border:0;padding-top:2px}
.bar.Lecture{background:var(--lecture)}
.threshold .bar:not(:only-child){border-radius:0}
.threshold .bar:first-child{border-top-left-radius:9px;border-bottom-left-radius:9px}
.threshold .bar:last-child{border-top-right-radius:9px;border-bottom-right-radius:9px}
.threshold:after{content:"";position:absolute;left:75%;top:-3px;height:15px;width:2px;background:var(--ink);box-shadow:0 0 0 1px white;border-radius:2px}
.bar.Lab{background:var(--lab)}
.bar.negative,.threshold.low .bar{background:linear-gradient(90deg,#bc1739,#eb4960)}
.threshold.low .bar.Lab{background:#fa8795}
.bar.positive{background:linear-gradient(90deg,#087970,#13ad92)}
.comparison .bars{margin-bottom:0;gap:8px}
:host(qalam-mark-gap){display:inline-block;vertical-align:middle;margin-inline-start:8px;container-type:normal}
:host(qalam-mark-gap) .pill{display:inline-block;font:650 11.5px/1.5 system-ui,sans-serif;font-variant-numeric:tabular-nums;padding:1px 6px;border-radius:5px}
:host(qalam-mark-gap) .positive{background:#dff7ed}
:host(qalam-mark-gap) .negative{background:#ffe6ea}
:host(qalam-mark-gap) .neutral{background:#edf1f7;color:#445a77}
.key:before{content:"";display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;background:var(--lecture)}
.key.Lab:before{background:var(--lab)}
.threshold.low~.part .key:before{background:#bc1739}
.threshold.low~.part .key.Lab:before{background:#fa8795}
.bars{display:grid;gap:6px;margin:10px 0}
.bars .line{display:grid;grid-template-columns:38px 1fr 58px}
.advice,output{display:grid;gap:3px;margin-top:12px;border:1px solid #ffffffdb;border-radius:10px;background:var(--wash);padding:9px 10px}
.advice{background:color-mix(in srgb,currentColor 7%,#ffffffbd);border-color:color-mix(in srgb,currentColor 13%,transparent)}
details{margin-top:9px}
summary{color:var(--brand);cursor:pointer;font-size:12px;font-weight:650;padding:8px 10px;background:var(--wash);border:1px solid #fff;border-radius:9px}
summary:hover{background:#fff}
summary::marker{color:var(--lecture)}
:focus-visible{outline:2px solid var(--brand);outline-offset:2px}
.recent{margin-top:8px}
.history{margin:7px 0 12px;gap:3px;flex-wrap:wrap}
.history span{font-size:11px;font-weight:650;padding:4px 0;flex:1;min-width:14px;text-align:center}
.fields{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:8px;align-items:end}
.fields strong{line-height:34px}
.fields label,.target{color:var(--muted);font-size:12px}
.scenario{margin-top:10px}
.target input{width:60px}
input,select{display:block;width:100%;border:1px solid #9bb1cb;border-radius:8px;padding:6px;font:inherit;font-size:14px;color:var(--ink);background:#ffffffdc;accent-color:var(--brand)}
select{font-size:13px;margin-bottom:12px}
input[type=range]{cursor:pointer;margin:10px 0;padding:0}
output{color:var(--brand);font-size:12px}
output.negative{color:var(--warn)}
output strong{font-size:14px}
@container (max-width:240px){.compact,.fields{grid-template-columns:1fr}.end{justify-items:start}.fields strong{line-height:1.2}.pane{padding:12px}}
@media(prefers-reduced-transparency:reduce){:host{--glass:#f4f7fd;--wash:white}}
/* Inherit the portal palette across the closed shadow boundary. */
:host-context(html[data-qp-skin]){
  color-scheme:var(--qp-scheme);color:var(--qp-ink);
  --ink:var(--qp-ink);--muted:var(--qp-sub);--line:var(--qp-stroke);--wash:var(--qp-wash);
  --brand:var(--qp-accent);--good:var(--qp-good);--warn:var(--qp-bad);--lecture:var(--qp-lecture);
  --lab:var(--qp-teal);--peer:color-mix(in srgb,var(--qp-sub) 76%,var(--qp-bg));--glass:var(--qp-pane);
  font-family:var(--qp-font);font-size:calc(13px * var(--qp-size));
}
:host-context(html[data-qp-skin]) {
  & .course {gap:var(--qp-gap)}
  & .pane {border-color:var(--line);padding:var(--qp-pad);border-radius:20px;box-shadow:var(--qp-shadow);backdrop-filter:blur(var(--qp-blur))}
  & .semester {padding:calc(var(--qp-pad)*.75) var(--qp-pad)}
  & .pill,& .history span,& .advice {background:color-mix(in srgb,currentColor 11%,transparent)}
  & .neutral {color:var(--brand)}
  & .track {background:color-mix(in srgb,var(--ink) 13%,transparent)}
  & .threshold:after {box-shadow:0 0 0 1px var(--qp-glass)}
  & .bar.positive {background:linear-gradient(90deg,#168a7c,var(--good))}
  & .bar.negative {background:linear-gradient(90deg,#d03754,var(--warn))}
  & .bar:not(.peer,.positive,.negative,.Lab,.Lecture) {background:var(--lecture)}
  & summary,& output {border-color:var(--line)}
  & summary:hover {background:color-mix(in srgb,var(--brand) 10%,transparent)}
  & input,& select {color:var(--ink);background:var(--qp-menu);border-color:var(--line);font-size:1em}
  & .target input {width:5.5em}
  & .bars .line {grid-template-columns:3em 1fr 4.9em}
  & .total {font-size:1.84em}
  & .pill,& .semester .pair {font-size:1em}
  & .muted,& .note,& .pair,& time,& summary,& .fields label,& .target,& output {font-size:calc(12px * var(--qp-size))}
  & output strong {font-size:1.1em}
  & .history span,& .dates .pair,& .dates time {font-size:calc(11.5px * var(--qp-size))}
  & h3 {font-size:1.18em}
}
:host-context(html[data-qp-skin]):host([data-page="attendance"]) .section,
:host-context(html[data-qp-skin]):host([data-page="results"]) .section {
  background:var(--wash);border-color:var(--line);box-shadow:none;backdrop-filter:none;
}
:host-context(html[data-qp-skin]):host(qalam-mark-gap) .pill {font-size:.9em;background:color-mix(in srgb,currentColor 12%,transparent)}
@media(forced-colors:active){.track,.bar,.pill,.pane{border:1px solid CanvasText}}
`;
