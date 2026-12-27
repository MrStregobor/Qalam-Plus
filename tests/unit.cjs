const test = require('node:test');
const assert = require('node:assert/strict');
for (const mod of ['schema', 'comments', 'batch']) require('../extension/' + mod + '.js');
const { library, ratings, generate, prepare, Batch } = QP;
function plan(id = 1, rating = 'Excellent', draft = {}, snapshot = {}, replace = false) {
  return prepare(
    { id, key: String(id), type: 'Course', rating, comment: 'Approved.', overrides: {}, ...draft },
    {
      state: 'ready',
      nonce: 'local',
      snapshot: { answers: Array(15).fill(''), text: '', min: 1, max: -1, ...snapshot },
    },
    replace
  );
}
const run = (b, send, opts = {}) =>
  b.run({ submit: true, confirmed: true, acknowledged: true, send, progress() {}, ...opts });
test('75 distinct phrases, non-repeating and regenerating within each scale', () => {
  assert.equal(new Set(Object.values(library).flat()).size, 75);
  for (const r of ratings) {
    const used = new Set();
    for (let i = 0; i < 15; i++) {
      const s = generate(r, used);
      assert.ok(!used.has(s) && library[r].includes(s));
      used.add(s);
    }
    assert.notEqual(generate(r, used, library[r][0]), library[r][0]);
    assert.equal(generate(r, used, '', ['Custom']), 'Custom');
  }
});
test('uniform answers on every scale and explicit overrides', () => {
  for (const r of ratings) assert.deepEqual(plan(1, r).answers, Array(15).fill(r));
  assert.equal(plan(1, 'Avg', { overrides: { 3: 'Poor' } }).answers[3], 'Poor');
});
test('preserve existing answers, or replace explicitly, freeze reviewed text', () => {
  const old = { answers: ['Good', ...Array(14).fill('')], text: 'Original' };
  const p = plan(1, 'Avg', {}, old);
  assert.equal(p.text, 'Original');
  assert.equal(p.answers[0], 'Good');
  assert.ok(Object.isFrozen(p) && Object.isFrozen(p.answers) && Object.isFrozen(p.before.answers));
  const replacement = plan(1, 'Avg', {}, old, true);
  assert.equal(replacement.text, 'Approved.');
  assert.equal(replacement.answers[0], 'Avg');
});
test('missing rating, comment and length limits block approval', () => {
  for (const p of [
    plan(1, ''),
    plan(1, 'Avg', { comment: '  ' }),
    plan(1, 'Avg', {}, { max: 3 }),
    plan(1, 'Avg', {}, { min: 22 }),
  ])
    assert.ok(p.issues.length);
});
test('require consent, unique forms and single-use review', async () => {
  let clicks = 0;
  const send = async () => {
    clicks++;
    return 'completed';
  };
  const b = new Batch([plan()]);
  await assert.rejects(run(b, send, { confirmed: false }));
  await assert.rejects(run(b, send, { acknowledged: false }));
  await assert.rejects(run(new Batch([plan(), plan()]), send));
  const first = run(b, send);
  await assert.rejects(run(b, send));
  await first;
  assert.equal(clicks, 1);
});
test('process sequentially, stop on failure or uncertainty, never retry', async () => {
  for (const state of ['failed', 'uncertain', 'nonsense']) {
    let active = 0;
    const results = await run(new Batch([plan(), plan(2), plan(3)]), async p => {
      assert.equal(++active, 1);
      await new Promise(r => setTimeout(r, 2));
      active--;
      if (p.id === 2 && state === 'uncertain') throw Error();
      return p.id === 2 ? state : 'completed';
    });
    assert.deepEqual(
      results.map(r => r.state),
      ['completed', state === 'failed' ? state : 'uncertain', 'skipped']
    );
  }
});
test('stop button leaves remaining forms untouched', async () => {
  const b = new Batch([plan(), plan(2)]);
  const res = await run(
    b,
    async () => {
      b.stop();
      return 'filled';
    },
    { submit: false, confirmed: false }
  );
  assert.deepEqual(
    res.map(r => r.state),
    ['filled', 'skipped']
  );
});
test('already completed entries are skipped', async () => {
  const b = new Batch([{ ...plan(), skipped: true }, plan(2)]);
  const res = await run(b, async p => {
    assert.equal(p.id, 2);
    return 'completed';
  });
  assert.deepEqual(
    res.map(r => r.state),
    ['skipped', 'completed']
  );
});
test('topic summaries cannot authorize a form and unknown types stay blocked', async () => {
  assert.deepEqual(Object.keys(QP.questions), ['Course', 'Teacher']);
  for (const [type,count] of [['Course',15], ['Teacher',8]]) {
    const labels = QP.questions[type];
    assert.equal(labels.length, count);
    assert.equal(await QP.verifyPrompts(type, labels), false);
    assert.equal(await QP.verifyPrompts(type, labels.slice(1)), false);
    assert.equal(await QP.verifyPrompts(type, labels.map(() => null)), false);
  }
  assert.equal(await QP.verifyPrompts('toString', []), false);
});
test('the unpacked manifest references only local files and narrow HTTPS matches', () => {
  const manifest = require('../extension/manifest.json');
  assert.equal(manifest.manifest_version, 3);
  assert.deepEqual(manifest.permissions, ['storage']);
  assert.deepEqual(
    [...new Set(manifest.content_scripts.flatMap(c => c.matches))],
    [
      'https://qalam.nust.edu.pk/student/qa/feedback*',
      'https://qalam.nust.edu.pk/survey/*',
      'https://qalam.nust.edu.pk/student/dashboard',
      'https://qalam.nust.edu.pk/student/attendance',
      'https://qalam.nust.edu.pk/student/results',
      'https://qalam.nust.edu.pk/student/results/',
      'https://qalam.nust.edu.pk/student/course/gradebook/*',
      'https://qalam.nust.edu.pk/student/course/attendance/*',
      'https://qalam.nust.edu.pk/student/*',
      'https://qalam.nust.edu.pk/load/page',
      'https://qalam.nust.edu.pk/load/rating',
      'https://qalam.nust.edu.pk/odoocms_security_refund/security_refund',
      'https://qalam.nust.edu.pk/fee/installments/form',
      'https://qalam.nust.edu.pk/scholarship/refund/requests',
    ]
  );
  for (const file of [
    manifest.background.service_worker,
    ...manifest.content_scripts.flatMap(c => [...c.js, ...(c.css || [])]),
  ]) {
    assert.match(file, /^[a-z-]+\.(js|css)$/);
    require.resolve('../extension/' + file);
  }
});
test('batch comments repair blanks without replacing custom text or choosing ratings', () => {
  const drafts = [
    { rating: 'Good', comment: '  ', custom: true },
    { rating: 'Good', comment: '' },
    { rating: 'Good', comment: 'My edited comment', custom: true },
    { rating: '', comment: '' },
    { rating: 'Good', comment: '' },
  ];
  QP.completeComments(drafts.slice(0, 4), [...drafts, { locked: true }], new Map());
  assert.ok(library.Good.includes(drafts[0].comment));
  assert.ok(library.Good.includes(drafts[1].comment));
  assert.notEqual(drafts[0].comment, drafts[1].comment);
  assert.equal(drafts[2].comment, 'My edited comment');
  assert.equal(drafts[3].comment, '');
  assert.equal(drafts[4].comment, '');
  const previous = structuredClone(drafts);
  QP.completeComments(drafts.slice(0, 4), [...drafts, { locked: true }], new Map());
  assert.deepEqual(drafts, previous);
  assert.equal(plan(1, 'Good', {}, { text: ' \n ' }).text, 'Approved.');
});
test('any blank final comment blocks the entire batch before the first write', async () => {
  let sent = false;
  await assert.rejects(
    run(new Batch([plan(), { ...plan(2), text: '   ' }]), async () => {
      sent = true;
    })
  );
  assert.equal(sent, false);
});

test('appearance settings allow only typed, bounded values and only the appearance group spans student pages',()=>{
  require('../extension/preferences.js');
  const {defaults,normalize}=QPDisplay;
  assert.deepEqual(normalize(null),defaults);
  assert.deepEqual(normalize({mode:'other',icons:'other',opacity:-1,blur:80,scale:'100',contrast:'true',compact:1}),defaults);
  for(const mode of ['light','dark','system','original']){
    const expected={...defaults,mode,icons:'initials',opacity:85,blur:0,scale:125,contrast:true,compact:true};
    assert.deepEqual(normalize(expected),expected);
  }
  const manifest=require('../extension/manifest.json');
  const themes=manifest.content_scripts.filter(c=>c.css?.includes('dashboard.css')||c.js.includes('theme.js'));
  assert.equal(themes.length,1);
  assert.deepEqual(themes[0].matches,['https://qalam.nust.edu.pk/student/*', 'https://qalam.nust.edu.pk/survey/*', 'https://qalam.nust.edu.pk/load/page', 'https://qalam.nust.edu.pk/load/rating', 'https://qalam.nust.edu.pk/odoocms_security_refund/security_refund', 'https://qalam.nust.edu.pk/fee/installments/form', 'https://qalam.nust.edu.pk/scholarship/refund/requests']);
  for (const group of manifest.content_scripts.filter(c=>c!==themes[0]))
    assert.ok(group.matches.every(href=>!themes[0].matches.includes(href)||href.endsWith('/survey/*')));
  assert.deepEqual(themes[0].js,['preferences.js','course-icons.js','appearance-ui.js','theme.js']);
  assert.equal(manifest.content_scripts.filter(c=>c.matches.includes('https://qalam.nust.edu.pk/student/*')).length,1);
  assert.equal(manifest.action.default_popup,'appearance.html');
});

test('course visuals use titles and codes across terms, independently of position',()=>{
  require('../extension/course-icons.js');
  const {design}=QPCourseIcon;
  const icon=(name,code='AB-100')=>design(name,code,'initials');
  assert.equal(icon('The Logic of Art and Design').letters,'LAD');
  assert.equal(icon('Creative Studies in Environmental Art').letters,'CSEA');
  assert.equal(icon('Modern   Art: Design & Society II').letters,'MADS');
  assert.equal(icon('Économie générale').letters,'ÉG');
  assert.equal(icon('...'),null);
  assert.equal(icon('A').letters,'A');
  assert.equal(icon('Astronomy','').letters,'A');
  assert.equal(icon('Computing in Theory','  ab-100 ').hue,icon('Different Name').hue);
  assert.equal(design('Art','AB-100','off'),null);
  assert.deepEqual(design('A','AB-100','geometry'),design('B','ab-100','geometry'));
  for(const icons of ['initials','geometry','off'])assert.equal(QPDisplay.normalize({icons}).icons,icons);
});

test('appearance upgrades keep prior choices and reject unrecognized feature switches',()=>{
  const {defaults,normalize}=QPDisplay;
  assert.deepEqual(normalize({mode:'light',contrast:true}),{...defaults,mode:'light',contrast:true});
  assert.deepEqual(normalize({rows:0,accent:'url(x)',reducedMotion:'yes',date:0,lines:'false',resultCards:null}),defaults);
  const settings={...defaults,rows:'tight',accent:'mint',reducedMotion:true,lines:false,date:false,attendanceCards:false};
  assert.deepEqual(normalize(settings),settings);
});
