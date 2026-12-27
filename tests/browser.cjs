// Run with Node + Playwright and an installed Chromium-family executable.
// The test process uses a new profile, a loopback-only fixture server and a disposable extension copy.
const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
require('../extension/schema.js');
const root = path.resolve(__dirname, '..');
const list = '/student/qa/feedback';
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  if (url.pathname === '/web/login') {
    res.setHeader('Content-Type', 'text/html');
    res.end('<title>Expired session</title>Sign in');
    return;
  }
  const fixture =
    url.pathname === list
      ? 'tests/fixtures/list.html'
      : /^\/survey\/(Teacher|Course)\/\d+$/.test(url.pathname)
      ? 'tests/fixtures/survey.html'
      : url.pathname === '/extension/schema.js'
      ? 'extension/schema.js'
      : null;
  if (!fixture || req.method !== 'GET') {
    res.writeHead(404);
    res.end();
    return;
  }
  res.setHeader(
    'Content-Type',
    fixture.endsWith('.html') ? 'text/html; charset=utf-8' : 'text/javascript'
  );
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self' 'unsafe-inline'; form-action 'none'; connect-src 'none'"
  );
  res.end(await fs.readFile(path.join(root, fixture)));
});
async function main() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'qalam-fixture-'));
  const ext = path.join(temp, 'extension');
  let ctx;
  try {
    await fs.cp(path.join(root, 'extension'), ext, { recursive: true });
    // Only the disposable copy may accept the invented fixture questions.
    const schemaPath = path.join(ext, 'schema.js');
    let schema = await fs.readFile(schemaPath, 'utf8');
    for (const [type, topics] of Object.entries(QP.questions)) {
      const labels = topics.map(topic => 'Sample ' + topic);
      assert.equal(await QP.verifyPrompts(type, labels), false);
      const digest = createHash('sha256').update(JSON.stringify(labels)).digest('hex');
      const marker = new RegExp(type + ": '[a-f0-9]{64}'");
      assert.match(schema, marker);
      schema = schema.replace(marker, type + ": '" + digest + "'");
    }
    await fs.writeFile(schemaPath, schema);
    for (const file of ['worker.js', 'manifest.json', 'main.js']) {
      const dest = path.join(ext, file);
      const s = await fs.readFile(dest, 'utf8');
      // Open shadow root only for Playwright assertions in this disposable copy.
      await fs.writeFile(
        dest,
        s
          .replaceAll(
            'https://qalam.nust.edu.pk',
            file === 'manifest.json' ? 'http://127.0.0.1' : origin
          )
          .replace(/mode:\s*['"]closed['"]/, "mode:'open'")
      );
    }
    ctx = await chromium.launchPersistentContext(path.join(temp, 'profile'), {
      headless: true,
      executablePath: process.env.BRAVE || '/usr/bin/brave-browser',
      viewport: { width: 1360, height: 900 },
      ignoreDefaultArgs: ['--disable-extensions'],
      args: [
        '--disable-background-networking',
        '--disable-sync',
        '--no-first-run',
        '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
        '--disable-extensions-except=' + ext,
        '--load-extension=' + ext,
      ],
    });
    ctx.setDefaultTimeout(5000);
    await ctx.route('**/*', r =>
      new URL(r.request().url()).origin === origin ? r.continue() : r.abort()
    );
    const errors = [];
    ctx.on('page', p => p.on('pageerror', e => errors.push(e.message)));
    const p = await ctx.newPage();
    const button = name => p.getByRole('button', { name, exact: true });
    const click = async name => button(name).click();
    const select = (name, value) => p.getByLabel(name, { exact: true }).selectOption(value);
    const start = async () => {
      await p.goto(origin + list);
      await click('Qalam+');
      await p.getByText('Prepare feedback', { exact: true }).waitFor();
    };
    const name = (type, i) =>
      type +
      ' · ' +
      ['Design Foundations', 'Visual Communication', 'Research Methods', 'Systems Design'][i] +
      ' · ' +
      ['Alex Rivera', 'Mina Park', 'Robin Shah', 'Eli Patel'][i];
    const open = async (type, i) => {
      const wait = ctx.waitForEvent('page');
      await click('Open ' + name(type, i));
      const tab = await wait;
      await tab.getByText('Start Survey').waitFor();
      return tab;
    };
    const shot = async tag => {
      if (process.env.QP_OUTPUT)
        await p.screenshot({ path: path.join(process.env.QP_OUTPUT, tag + '.png') });
    };
    const preview = async () => {
      await click('Preview All');
      await p.getByText('Review feedback', { exact: true }).waitFor();
    };
    const approve = async (submit = true) => {
      await p.getByLabel('Accept possible autosave').check();
      if (submit) await p.getByLabel('Confirm irreversible submission').check();
      await click(submit ? 'Fill & Submit All' : 'Fill Only');
      await p.getByText('Feedback summary', { exact: true }).waitFor({ timeout: 24000 });
    };
    if (process.argv.includes('--start')) {
      await require('./start.cjs')({ ctx, p, button, click, select, start, name, open, preview, shot });
      assert.deepEqual(errors, []);
      return;
    }
    await start();
    assert.equal(await p.locator('.row:not(.head)').count(), 12);
    assert.equal(await p.locator('.row:not(.head) input:disabled').count(), 2);
    assert.equal(await p.locator('.launch').count(), 1);
    await select('Rating for ' + name('Course', 0), 'Excellent');
    await select('Rating for ' + name('Teacher', 0), 'Avg');
    await shot('dark');
    await click('Toggle theme');
    await p.setViewportSize({ width: 390, height: 780 });
    await p.waitForFunction(() => document.getAnimations().length === 0);
    await shot('mobile');
    assert.ok(await p.locator('.scroll').evaluate(n => n.scrollWidth <= n.clientWidth));
    await p.setViewportSize({ width: 1360, height: 900 });
    await click('Toggle theme');
    console.log('PASS discovery, exclusions, status guards, dark and mobile layouts');
    await click('Edit ' + name('Course', 0));
    const comment = p.getByLabel('Comment', { exact: true });
    const original = await comment.inputValue();
    await click('Regenerate Comment');
    assert.notEqual(await comment.inputValue(), original);
    await comment.fill('Local comment <b>plain text</b>');
    await click('Save phrase');
    await select('Override 3', 'Good');
    await click('Done');
    const course = await open('Course', 0);
    const teacher = await open('Teacher', 0);
    await p.bringToFront();
    await preview();
    assert.ok(await button('Fill Only').isDisabled());
    await p
      .getByText(/Press Start Survey/)
      .first()
      .waitFor();
    await click('Back to list');
    for (const tab of [course, teacher]) await tab.getByText('Start Survey').click();
    await teacher.locator('tbody tr').first().locator('td').first().click();
    await teacher.locator('textarea').fill('Previously entered');
    await p.bringToFront();
    await preview();
    assert.deepEqual(await p.locator('details .question span').allTextContents(),
      [...QP.questions.Course, ...QP.questions.Teacher].map(topic => 'Sample ' + topic));
    await shot('review');
    assert.ok(await button('Fill & Submit All').isDisabled());
    await p.getByText('Previously entered', { exact: true }).waitFor();
    await approve(false);
    await p.getByText('Filled · 2').waitFor();
    assert.equal(await course.locator('input:checked').count(), 15);
    assert.equal(await teacher.locator('input:checked').count(), 8);
    assert.equal(await teacher.locator('textarea').inputValue(), 'Previously entered');
    assert.equal(await course.evaluate(() => window.submissions), 0);
    assert.equal(await teacher.evaluate(() => window.submissions), 0);
    console.log('PASS start gate, regeneration, overrides, consent, real extension relay and Fill Only');
    await click('Return to list');
    await preview();
    await approve();
    await p.getByText('Completed · 2').waitFor();
    const a = await course.evaluate(() => [window.receipt, window.note, window.submissions]);
    const b = await teacher.evaluate(() => [window.receipt, window.note, window.submissions]);
    const target = Array(15).fill('Excellent');
    target[2] = 'Good';
    assert.deepEqual(a, [target, 'Local comment <b>plain text</b>', 1]);
    assert.deepEqual(b, [['Poor', ...Array(7).fill('Avg')], 'Previously entered', 1]);
    await click('Return to list');
    assert.equal(await p.locator('.row:not(.head) input:disabled').count(), 4);
    console.log(
      'PASS exact sequential submissions, permuted rating columns, draft protection, receipts and duplicate lock'
    );

    // A completed row is guarded and deliberately has no comment property.
    await select('Rating for ' + name('Course', 1), 'Good');
    await click('Edit ' + name('Course', 1));
    const nextDraft = await comment.inputValue();
    assert.ok(nextDraft.trim(), 'Missing single draft after prior completion');
    await click('Regenerate Comment');
    assert.ok((await comment.inputValue()).trim());
    assert.notEqual(await comment.inputValue(), nextDraft);
    await click('Done');
    await select('Rating for ' + name('Teacher', 1), 'Good');
    await preview();
    const samePair = await p.locator('.final-comment').allTextContents();
    assert.equal(samePair.length, 2);
    assert.ok(samePair.every(t => t.trim()));
    assert.notEqual(samePair[0], samePair[1]);
    assert.equal(await p.getByText('Course · 15 questions', { exact: true }).count(), 1);
    assert.equal(await p.getByText('Teacher · 8 questions', { exact: true }).count(), 1);
    console.log('PASS single and paired comment generation after completion, including regeneration');

    await start();
    await select('Rating for ' + name('Course', 1), 'Good');
    await select('Rating for ' + name('Course', 2), 'Good');
    const first = await open('Course', 1),
      second = await open('Course', 2);
    for (const tab of [first, second]) await tab.getByText('Start Survey').click();
    await p.bringToFront();
    await preview();
    await first.evaluate(
      () => (document.querySelector('tbody th').textContent = 'A different question')
    );
    await approve();
    await p.getByText('Failed · 1').waitFor();
    await p.getByText('Skipped · 1').waitFor();
    assert.equal(await first.locator(':checked').count(), 0);
    assert.equal(await second.locator(':checked').count(), 0);
    await click('Return to list');
    await first.evaluate(() => build('Course'));
    await preview();
    await first.goto(origin + '/web/login');
    await approve();
    await p.getByText('Failed · 1').waitFor();
    assert.equal(await second.locator(':checked').count(), 0);
    console.log('PASS intervening prompt change and session redirect stop the batch before edits');

    await start();
    await p.getByRole('searchbox').fill('Mina Park');
    await p.getByLabel('Select visible pending forms').check();
    await select('Set All Ratings', 'V Good');
    assert.equal(await p.locator('.row.selected').count(), 2);
    await p.getByRole('searchbox').fill('');
    await p.evaluate(() => panels[0].append(panels[0].firstElementChild));
    await click('Refresh');
    assert.equal(await p.locator('.row.selected').count(), 2);
    const one = await open('Course', 1),
      two = await open('Teacher', 1);
    for (const next of [one, two]) await next.getByText('Start Survey').click();
    await one.evaluate(() => (window.receiptDelay = 1300));
    await one.locator('textarea').fill('Old draft');
    await p.bringToFront();
    await preview();
    await p.getByLabel('Replace existing answers for ' + name('Course', 1)).check();
    await p.getByLabel('Accept possible autosave').check();
    await p.getByLabel('Confirm irreversible submission').check();
    await click('Fill & Submit All');
    await one.waitForFunction(() => window.submissions === 1);
    await click('Stop remaining');
    await p.getByText('Completed · 1').waitFor();
    await p.getByText('Skipped · 1').waitFor();
    assert.notEqual(await one.evaluate(() => window.note), 'Old draft');
    assert.equal(await two.locator('input:checked').count(), 0);
    await click('Return to list');
    await click('Clear extension data');
    await click('Clear data');
    assert.equal(await p.locator('.row.selected').count(), 0);
    assert.ok(await button('Open ' + name('Course', 1)).isDisabled());
    console.log(
      'PASS search, bulk rating, reorder, explicit replacement, Stop remaining and clearing data'
    );

    await start();
    const series = [];
    for (const i of [0, 1, 2]) {
      await select('Rating for ' + name('Teacher', i), 'Good');
      const linked = await open('Teacher', i);
      series.push(linked);
      await linked.getByText('Start Survey').click();
    }
    await series[1].evaluate(() => (window.failure = 'timeout'));
    await p.bringToFront();
    await preview();
    await approve();
    for (const expected of ['Completed · 1', 'Uncertain · 1', 'Skipped · 1'])
      await p.getByText(expected).waitFor();
    assert.deepEqual(
      await Promise.all(series.map(t => t.evaluate(() => window.submissions))),
      [1, 1, 0]
    );
    await click('Return to list');
    assert.ok(await button('Open ' + name('Teacher', 1)).isDisabled());
    console.log('PASS partial batch with missing receipt, no automatic retry, remaining form untouched');

    await start();
    const directName = 'Course · Design Foundations · Alex Chen';
    await p.getByText('Verify form', { exact: true }).waitFor();
    await p.getByLabel('Select visible pending forms').check();
    assert.equal(await p.getByLabel('Select ' + directName).isChecked(), true);
    await p.getByLabel('Select visible pending forms').uncheck();
    await select('Rating for ' + directName, 'Good');
    await preview();
    assert.ok(await button('Fill Only').isDisabled());
    const linkDirect = async buttonName => {
      const wait = ctx.waitForEvent('page');
      await click(buttonName);
      const tab = await wait;
      await tab.locator('textarea').waitFor();
      assert.equal(await tab.locator('.o_survey_start').count(), 0);
      assert.equal(await tab.locator('input:checked').count(), 0);
      await p.bringToFront();
      return tab;
    };
    const direct = await linkDirect('Open survey');
    await direct.evaluate(() => (location.hash = 'local-section'));
    await click('Check again');
    await p.getByText('Verified · 15 questions and Comments').waitFor();
    await click('Back to list');
    await direct.close();
    await preview();
    await p.getByText(/survey tab was closed/).waitFor();
    assert.ok(await button('Fill & Submit All').isDisabled());
    const recovered = await linkDirect('Reopen survey');
    await click('Check again');
    await p.getByText('Verified · 15 questions and Comments').waitFor();
    await approve();
    assert.deepEqual(await recovered.evaluate(() => [window.submissions, window.receipt]), [
      1,
      Array(15).fill('Good'),
    ]);
    await click('Return to list');
    assert.ok(await button('Open ' + directName).isDisabled());
    console.log(
      'PASS direct survey, blank status, fragment, closed tab recovery, 15 Good answers and one receipt'
    );

    await start();
    await select('Rating for ' + directName, 'Good');
    await preview();
    const wrong = await linkDirect('Open survey');
    await wrong.goto(origin + '/survey/Course/3');
    await wrong.getByText('Start Survey').click();
    await click('Check again');
    await p.getByText(/no longer matches this survey/).waitFor();
    assert.ok(await button('Fill Only').isDisabled());
    assert.equal(await wrong.locator('input:checked').count(), 0);
    await wrong.goto(origin + '/survey/Course/5');
    await p.evaluate(() => panels[0].lastElementChild.querySelector('li:last-child').remove());
    await click('Back to list');
    assert.ok(await button('Open ' + directName).isDisabled());
    console.log('PASS wrong survey identity and missing Status block stay blocked');

    await start();
    const chosenNames = [name('Course', 0), name('Teacher', 1), directName];
    for (const entry of chosenNames) await p.getByLabel('Select ' + entry, { exact: true }).check();
    const pageCount = ctx.pages().length;
    await preview();
    assert.equal(ctx.pages().length, pageCount);
    await select('Rate unrated forms', 'Good');
    const drafts = await p.locator('.final-comment').allTextContents();
    assert.equal(drafts.length, 3);
    assert.equal(new Set(drafts).size, 3);
    assert.ok(drafts.every(t => t.trim() && !t.includes('Choose a rating')));
    await click('Open Selected');
    await p.getByText('Review feedback', { exact: true }).waitFor({ timeout: 15000 });
    const tabs = ctx.pages().slice(pageCount);
    assert.equal(tabs.length, 3);
    assert.equal(await p.evaluate(() => document.visibilityState), 'visible');
    assert.deepEqual(await p.locator('.final-comment').allTextContents(), drafts);
    assert.ok(await button('Fill Only').isDisabled());
    assert.equal(await p.getByText(/Press Start Survey/).count(), 2);
    assert.equal(await p.getByText(/Verified · 15/).count(), 1);
    await click('Back to list');
    await p.getByText('3/3 comments ready').waitFor();
    await click('Edit ' + chosenNames[0]);
    await comment.fill('   ');
    await click('Done');
    await click('Edit ' + chosenNames[1]);
    await comment.fill('An edited mandatory comment.');
    await click('Done');
    await shot('batch');
    await click('Preview All');
    await p.getByText('Review feedback', { exact: true }).waitFor();
    assert.equal(ctx.pages().length, pageCount + 3);
    for (const t of tabs) {
      assert.equal(await t.evaluate(() => window.submissions), 0);
      if (await t.getByText('Start Survey').count()) await t.getByText('Start Survey').click();
      assert.equal(await t.locator('textarea').inputValue(), '');
    }
    const firstTab = tabs.find(t => t.url().endsWith('/Course/0'));
    await firstTab.locator('textarea').fill('   ');
    await p.bringToFront();
    await click('Check again');
    await p.getByLabel('Accept possible autosave').waitFor();
    const reviewed = await p.locator('.final-comment').allTextContents();
    assert.equal(reviewed.length, 3);
    assert.ok(reviewed.every(t => t.trim()));
    assert.equal(reviewed[2], 'An edited mandatory comment.');
    assert.equal(reviewed[1], drafts[1]);
    await approve();
    await p.getByText('Completed · 3').waitFor();
    for (const [idx, route] of ['/Course/0', '/Course/5', '/Teacher/1'].entries()) {
      const t = tabs.find(page => page.url().endsWith(route));
      const actual = await t.evaluate(() => [window.submissions, window.note, window.receipt]);
      assert.deepEqual(actual, [1, reviewed[idx], Array(idx === 2 ? 8 : 15).fill('Good')]);
    }
    console.log(
      'PASS Open Selected, background tab reuse, mixed start/direct forms and three exact mandatory comments'
    );

    const sandbox = await ctx.newPage();
    await sandbox.goto(origin + '/survey/Course/77');
    await sandbox.addScriptTag({
      content: await fs.readFile(path.join(root, 'extension/survey.js'), 'utf8'),
    });
    // The real runtime must reject all simulated forms.
    assert.equal(await sandbox.evaluate(async () => {
      build('Course');
      try { await QP.parseSurvey(document, 'Course'); return false; }
      catch (e) { return e.message.includes('questions or their order'); }
    }), true);
    await sandbox.addScriptTag({ content: schema });
    await sandbox.addScriptTag({ content: await fs.readFile(path.join(ext, 'survey.js'), 'utf8') });
    const rejected = await sandbox.evaluate(async () => {
      build('Course');
      if ((await QP.parseSurvey(document, 'Course')).state !== 'ready') throw Error('Fixture mismatch');
      const scenarios = [
        () => document.querySelector('tbody').append(document.querySelector('tbody tr')),
        () => document.querySelector('textarea').remove(),
        () => document.querySelector('tbody tr').remove(),
        () => (document.querySelector('thead th:last-child').textContent = 'Yes'),
        () => (document.querySelector('tbody input').value = '101'),
        () => (document.querySelector('tbody input').disabled = true),
        () => (document.querySelector('textarea').readOnly = true),
        () => (document.querySelector('tbody th').textContent = 'Do you attend lectures?'),
        () => document.querySelector('form').append(document.createElement('textarea')),
        () => (document.querySelector('tbody td').colSpan = 2),
        () =>
          (document
            .querySelector('textarea')
            .closest('.js_question-wrapper')
            .querySelector('h3').textContent = 'Other'),
        () => (document.querySelector('form').dataset.readonly = 'True'),
        () => (document.querySelector('form').className = 'o_survey_print'),
      ];
      const outcomes = [];
      for (const change of scenarios) {
        form.className = '';
        form.removeAttribute('data-readonly');
        build('Course');
        change();
        try {
          outcomes.push((await QP.parseSurvey(document, 'Course')).state !== 'ready');
        } catch {
          outcomes.push(true);
        }
      }
      return outcomes;
    });
    assert.ok(rejected.every(Boolean));
    console.log(
      'PASS ' + rejected.length + ' incompatible, missing, completed and ambiguous structures'
    );
    await sandbox.reload();
    await sandbox.addScriptTag({
      content: await fs.readFile(path.join(root, 'extension/survey.js'), 'utf8'),
    });
    await sandbox.getByText('Start Survey').click();
    assert.equal(await sandbox.evaluate(() => QP.waitForReceipt(document, 40)), 'uncertain');
    assert.equal(
      await sandbox.evaluate(async () => {
        const pending = QP.waitForReceipt(document, 1000);
        document.querySelector('.o_survey_question_error').textContent = 'Required';
        return pending;
      }),
      'failed'
    );
    console.log('PASS missing receipts and visible validation failures');
    assert.deepEqual(errors, []);
  } finally {
    if (ctx) await ctx.close();
    await fs.rm(temp, { recursive: true, force: true });
  }
}
main()
  .catch(e => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => server.close());
