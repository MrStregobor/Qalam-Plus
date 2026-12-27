const assert = require('node:assert/strict');
module.exports = async function startTests({
  ctx,
  p,
  button,
  click,
  select,
  start,
  name,
  open,
  preview,
  shot,
}) {
  const activate = () => click('Open & Start Selected');
  const reviewed = () => p.getByText('Review feedback', { exact: true }).waitFor({ timeout: 30000 });
  const count = tab => tab.evaluate(() => [window.starts, window.submissions]);
  const choose = (type, i) => p.getByLabel('Select ' + name(type, i), { exact: true }).check();
  const closeSurveys = async () => {
    for (const t of ctx.pages()) if (t !== p && t.url().includes('/survey/')) await t.close();
  };

  await start();
  await p.getByLabel('Select visible pending forms').check();
  assert.equal(await p.locator('.row.selected').count(), 10);
  await select('Set All Ratings', 'Good');
  await shot('start-list');
  const baseline = ctx.pages().length;
  await activate();
  await reviewed();
  const forms = ctx.pages().slice(baseline);
  assert.equal(forms.length, 10);
  assert.equal(new Set(forms.map(t => t.url())).size, 10);
  assert.ok(forms.every(t => !t.url().endsWith('/4') && !t.url().includes('/Other/')));
  assert.equal(await p.getByText(/Verified · 15/).count(), 5);
  assert.equal(await p.getByText(/Verified · 8/).count(), 5);
  assert.equal(await p.getByText(/9 started · 10 ready/).count(), 1);
  assert.equal(await p.locator('.final-comment').count(), 10);
  assert.equal(await p.evaluate(() => document.visibilityState), 'visible');
  for (const t of forms) {
    assert.deepEqual(await count(t), [t.url().endsWith('/Course/5') ? 0 : 1, 0]);
    assert.equal(await t.locator('input:checked').count(), 0);
    assert.equal(await t.locator('textarea').inputValue(), '');
  }
  assert.ok(await button('Fill Only').isDisabled());
  assert.ok(await button('Fill & Submit All').isDisabled());
  assert.equal(await p.getByLabel('Accept possible autosave').isChecked(), false);
  await shot('start-review');
  await click('Back to list');
  await activate();
  await reviewed();
  assert.equal(ctx.pages().length, baseline + 10);
  await p.getByText(/0 started · 10 ready/).waitFor();
  for (const t of forms) assert.deepEqual(await count(t), [t.url().endsWith('/Course/5') ? 0 : 1, 0]);
  console.log(
    'PASS select all, nine automatic starts and one direct survey, no answers, no submissions or duplicate starts'
  );
  await closeSurveys();

  await start();
  await choose('Course', 0);
  await choose('Teacher', 1);
  const current = await open('Course', 0);
  await current.evaluate(() => (window.startDelay = 1200));
  await p.bringToFront();
  const before = ctx.pages().length;
  await activate();
  await current.waitForFunction(() => window.starts === 1);
  await click('Stop remaining');
  await reviewed();
  assert.equal(ctx.pages().length, before);
  assert.deepEqual(await count(current), [1, 0]);
  assert.ok(await button('Fill Only').isDisabled());
  await p.getByText(/Not processed/).waitFor();
  await current.locator('textarea').fill('Existing local draft');
  await click('Back to list');
  await activate();
  await reviewed();
  assert.equal(ctx.pages().length, before + 1);
  await p.getByText('Existing local draft', { exact: true }).waitFor();
  assert.deepEqual(await count(current), [1, 0]);
  console.log(
    'PASS cancellation stops subsequent tabs and preserves previously started drafts on resume'
  );
  await closeSurveys();

  await start();
  await choose('Course', 0);
  await choose('Teacher', 1);
  const wrong = await open('Course', 0);
  await p.bringToFront();
  const size = ctx.pages().length;
  for (const scenario of ['wrongTitle', 'disabled', 'duplicate', 'timer', 'finish', 'foreignAction']) {
    await wrong.reload();
    await wrong.getByText('Start Survey').waitFor();
    await wrong.evaluate(mode => {
      const b = document.querySelector('button');
      if (mode === 'wrongTitle') document.querySelector('h1').textContent = 'Teacher Evaluation';
      if (mode === 'disabled') b.disabled = true;
      if (mode === 'duplicate') b.after(b.cloneNode(true));
      if (mode === 'timer') {
        const timer = document.createElement('h1');
        timer.className = 'o_survey_timer_container';
        timer.textContent = '05:00';
        document.body.append(timer);
      }
      if (mode === 'finish') b.value = 'finish';
      if (mode === 'foreignAction') b.setAttribute('formaction', '/invalid');
    }, scenario);
    await activate();
    await reviewed();
    assert.deepEqual(await count(wrong), [0, 0]);
    assert.equal(ctx.pages().length, size);
    assert.ok(await button('Fill & Submit All').isDisabled());
    await click('Back to list');
  }
  console.log(
    'PASS mismatched title, disabled or duplicate starts, timer, finish and alternate form action blocked'
  );
  await wrong.reload();
  await wrong.getByText('Start Survey').waitFor();
  await wrong.evaluate(() => (window.startFault = 'error'));
  await activate();
  await reviewed();
  assert.equal(ctx.pages().length, size);
  assert.deepEqual(await count(wrong), [1, 0]);
  await p.getByText(/Start could not be verified/).waitFor();
  await click('Back to list');
  await wrong.reload();
  await wrong.getByText('Start Survey').waitFor();
  await activate();
  await reviewed();
  assert.equal(ctx.pages().length, size);
  assert.deepEqual(await count(wrong), [0, 0]);
  await p.getByText(/Start could not be verified/).waitFor();
  console.log('PASS uncertain start stops the batch and cannot be retried after survey reload');

  await closeSurveys();
  await start();
  await choose('Teacher', 2);
  await preview();
  await activate();
  await reviewed();
  const last = ctx.pages().find(t => t.url().endsWith('/survey/Teacher/2'));
  assert.ok(last);
  assert.deepEqual(await count(last), [1, 0]);
  await select('Rate unrated forms', 'Excellent');
  assert.ok(await button('Fill & Submit All').isDisabled());
  await p.getByLabel('Accept possible autosave').check();
  assert.ok(await button('Fill & Submit All').isDisabled());
  assert.equal(await last.locator('input:checked').count(), 0);
  assert.equal(await last.locator('textarea').inputValue(), '');
  console.log('PASS start from preview, post-start rating selection and explicit fill and submit gates');
};
