(() => {
  const { normalize, ratings, questions } = QP;
  const visible = n => !!n?.getClientRects().length && getComputedStyle(n).visibility === 'visible';
  const all = (n, s) => Array.from(n.querySelectorAll(s));
  const requireThat = (ok, why = 'Unexpected form structure.') => {
    if (!ok) throw Error(why);
  };
  function one(n, s) {
    const found = all(n, s);
    requireThat(found.length === 1);
    return found[0];
  }
  const text = el => normalize(el.textContent);
  const errors = doc =>
    all(doc, 'form[role=form] .alert-danger, .o_survey_question_error').some(
      n => visible(n) && n.getBoundingClientRect().height > 0 && text(n)
    );

  function isFinished(doc) {
    const end = doc.querySelector('.o_survey_finished');
    return (
      visible(end) &&
      /thank you/i.test(text(end)) &&
      !!doc.querySelector('a[href^="/survey/print/"]') &&
      !doc.querySelector('button[value=finish], .js_question-wrapper')
    );
  }

  // Read synchronously so no page script can change the controls between the
  // last comparison against an approved snapshot and the actual click.
  function readSurvey(doc, type) {
    requireThat(Object.hasOwn(questions, type));
    if (isFinished(doc)) return { state: 'completed' };
    if (doc.querySelector('.o_survey_print, .o_survey_finished, form[data-readonly=True]'))
      return { state: 'invalid', reason: 'Protected read-only or review page.' };
    requireThat(!errors(doc), 'Resolve the visible validation message in Qalam.');
    const form = one(doc, 'form[role=form][data-questions-layout=one_page]');
    requireThat(
      form.method === 'post' &&
        !form.hasAttribute('action') &&
        !form.hasAttribute('data-readonly') &&
        !form.querySelector('fieldset[disabled], [contenteditable=true], select, [aria-disabled=true]')
    );
    if (form.querySelector('.o_survey_start')) {
      const start = one(form, '.o_survey_start button[type=submit][value=start]');
      const title = text(one(doc, '.o_survey_main_title'));
      const expected = type === 'Course' ? /\bcourse evaluation\b/i : /\bteacher evaluation\b/i;
      requireThat(
        questions[type] &&
          expected.test(title) &&
          form.dataset.isStartScreen === 'True' &&
          visible(start) &&
          text(start) === 'Start Survey' &&
          start.form === form &&
          !start.disabled &&
          !start.hasAttribute('formaction') &&
          !start.hasAttribute('formmethod') &&
          !start.hasAttribute('formtarget') &&
          !start.formNoValidate &&
          all(form, 'button').length === 1 &&
          !form.querySelector('input:not([type=hidden]), textarea, .js_question-wrapper') &&
          !all(doc, '.o_survey_timer_container').some(n => visible(n) && text(n)),
        'The start screen or timer needs manual review in Qalam.'
      );
      return { state: 'start', start };
    }
    const finish = one(form, 'button[type=submit][value=finish]');
    requireThat(
      visible(finish) &&
        text(finish) === 'Submit' &&
        !finish.disabled &&
        finish.form === form &&
        !finish.hasAttribute('formaction') &&
        !finish.formNoValidate,
      'Submit control changed.'
    );
    const sections = all(form, '.js_question-wrapper');
    requireThat(
      sections.length === 2 && sections.every(w => w.dataset.required === 'True' && visible(w)),
      'Unexpected or missing required sections.'
    );
    const table = one(form, 'table.o_survey_question_matrix[data-question-type=matrix]');
    const comment = one(form, '.o_survey_comment_container textarea[data-question-type=text_box]');
    const matrixBlock = table.closest('.js_question-wrapper'),
      commentBlock = comment.closest('.js_question-wrapper');
    const title = w => text(one(w, 'h3')).replace(/\s*\*$/, '');
    requireThat(
      matrixBlock &&
        commentBlock &&
        title(matrixBlock) === type + ' Evaluation' &&
        title(commentBlock) === 'Comments',
      'Evaluation type or Comments label changed.'
    );
    requireThat(
      visible(comment) &&
        !comment.disabled &&
        !comment.readOnly &&
        comment.form === form &&
        comment.name &&
        comment.name === commentBlock.id &&
        table.dataset.name &&
        table.dataset.name === matrixBlock.id &&
        matrixBlock.id !== commentBlock.id
    );
    const headings = all(one(table, 'thead tr'), ':scope > th');
    const scale = headings.slice(1).map(text);
    requireThat(
      headings.length === 6 &&
        !text(headings[0]) &&
        ratings.every(r => scale.includes(r)) &&
        headings.every(h => h.colSpan === 1 && h.rowSpan === 1) &&
        headings.slice(1).every(visible),
      'Unrecognized rating scale.'
    );
    const rows = all(table, 'tbody tr'), prompts = [];
    requireThat(
      rows.length === questions[type].length &&
        all(form, 'input:not([type=hidden]), textarea').length === rows.length * scale.length + 1,
      'The number of questions or fields has changed.'
    );
    const ids = new Set(),
      answers = [];
    let codes;
    const cells = rows.map((row, i) => {
      const prompt = one(row, ':scope > th');
      requireThat(
        visible(prompt) &&
          text(prompt).length > 0 &&
          row.cells[0] === prompt &&
          prompt.colSpan === 1 &&
          prompt.rowSpan === 1,
        'Unexpected question at row ' + (i + 1) + '.'
      );
      prompts.push(text(prompt));
      const options = all(row, ':scope > td.o_survey_matrix_btn');
      requireThat(options.length === scale.length && row.cells.length === headings.length);
      const mapping = new Map();
      let rowId,
        answer = '';
      const values = options.map((cell, j) => {
        const input = one(cell, ':scope > input[type=radio]');
        rowId ??= input.dataset.rowId;
        requireThat(
          visible(cell) &&
            cell.colSpan === 1 &&
            cell.rowSpan === 1 &&
            !input.disabled &&
            input.form === form &&
            rowId &&
            input.dataset.rowId === rowId &&
            input.name === table.dataset.name + '_' + rowId &&
            /^\d+$/.test(input.value),
          'Invalid radio group at row ' + (i + 1) + '.'
        );
        requireThat(
          input.checked === cell.classList.contains('o_survey_selected'),
          'Inconsistent selection.'
        );
        if (input.checked) {
          requireThat(!answer);
          answer = scale[j];
        }
        mapping.set(scale[j], cell);
        return input.value;
      });
      codes ??= values;
      requireThat(
        !ids.has(rowId) &&
          new Set(values).size === scale.length &&
          values.every((v, j) => v === codes[j]),
        'Duplicate row or inconsistent option values.'
      );
      ids.add(rowId);
      answers.push(answer);
      return mapping;
    });
    const min = Math.max(1, comment.minLength),
      max = comment.maxLength;
    const schema = JSON.stringify([
      type,
      scale,
      codes,
      [...ids],
      table.dataset.name,
      comment.name,
      min,
      max,
    ]);
    return {
      state: 'ready',
      form,
      cells,
      comment,
      finish,
      snapshot: { schema, prompts, answers, text: comment.value, min, max },
    };
  }

  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  async function validate(result, type) {
    if (result.state === 'ready')
      requireThat(await QP.verifyPrompts(type, result.snapshot.prompts),
        'The questions or their order changed. Review this form in Qalam.');
    return result;
  }
  async function parseSurvey(doc, type) {
    return validate(readSurvey(doc, type), type);
  }
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
  async function waitForReceipt(doc, timeout = 15000) {
    // Observe only after the single click. Never repeat an uncertain submission.
    return new Promise(resolve => {
      const observer = new MutationObserver(check);
      const timer = setTimeout(() => end('uncertain'), timeout);
      function end(state) {
        clearTimeout(timer);
        observer.disconnect();
        resolve(state);
      }
      function check() {
        if (errors(doc)) end('failed');
        else if (isFinished(doc)) end('completed');
      }
      observer.observe(doc.body, {
        subtree: true,
        childList: true,
        attributes: true,
        characterData: true,
      });
      check();
    });
  }

  async function applyReviewed(doc, plan, submit, stillHere) {
    const { type, before, answers, text, replace } = plan;
    const expected = structuredClone(before);
    function verify() {
      requireThat(stillHere());
      const found = readSurvey(doc, type);
      requireThat(
        found.state === 'ready' && same(found.snapshot, expected),
        'The reviewed form changed.'
      );
      return found;
    }
    let editing = false;
    try {
      const initial = await parseSurvey(doc, type);
      if (initial.state === 'completed') return 'skipped';
      requireThat(initial.state === 'ready' && same(initial.snapshot, expected));
      requireThat(
        answers.length === questions[type].length &&
          answers.every(r => ratings.includes(r)) &&
          text.trim() &&
          text.length >= before.min &&
          (before.max < 0 || text.length <= before.max)
      );
      requireThat(
        replace ||
          ((!before.text.trim() || before.text === text) &&
            before.answers.every((a, i) => !a || a === answers[i]))
      );
      const first = verify();
      for (const [i, rating] of answers.entries()) {
        if (expected.answers[i] === rating) continue;
        const current = verify();
        requireThat(
          current.form === first.form && current.cells[i].get(rating) === first.cells[i].get(rating)
        );
        editing = true;
        current.cells[i].get(rating).click();
        expected.answers[i] = rating;
        await delay(0);
      }
      const current = verify();
      if (expected.text !== text) {
        requireThat(current.comment === first.comment);
        editing = true;
        current.comment.value = text;
        current.comment.dispatchEvent(new Event('input', { bubbles: true }));
        current.comment.dispatchEvent(new Event('change', { bubbles: true }));
        expected.text = text;
        await delay(0);
      }
      const final = verify();
      requireThat(
        first.finish === final.finish &&
          final.comment.validity.valid &&
          [...final.form.elements].every(el => !el.willValidate || el.validity.valid)
      );
      if (!submit) return 'filled';
      editing = true;
      final.finish.click();
      return await waitForReceipt(doc);
    } catch {
      return editing ? 'uncertain' : 'failed';
    }
  }
  // A start is a native POST. Observe the resulting document, never click twice,
  // and do not treat a disappearing button as evidence that the form is ready.
  function startSurvey(doc, type, stillHere, timeout = 15000) {
    if (!stillHere()) return { state: 'mismatch' };
    const screen = readSurvey(doc, type);
    if (screen.state !== 'start')
      return validate({ state: screen.state, snapshot: screen.snapshot }, type);
    return new Promise(resolve => {
      const observer = new MutationObserver(check);
      const timer = setTimeout(() => finish({ state: 'startUnknown' }), timeout);
      function finish(result) {
        clearTimeout(timer);
        observer.disconnect();
        resolve(result);
      }
      function check() {
        if (!stillHere() || errors(doc)) return finish({ state: 'startUnknown' });
        if (!doc.querySelector('.js_question-wrapper, .o_survey_finished, .o_survey_print')) return;
        try {
          const { state, snapshot } = readSurvey(doc, type);
          if (state !== 'start') finish(validate({ state, snapshot }, type));
        } catch {
          // Rendering may arrive in chunks. A partial form cannot release the next start.
        }
      }
      observer.observe(doc.body, {
        subtree: true,
        childList: true,
        attributes: true,
        characterData: true,
      });
      try {
        screen.start.click();
        check();
      } catch {
        finish({ state: 'startUnknown' });
      }
    });
  }
  Object.assign(QP, { parseSurvey, applyReviewed, waitForReceipt, startSurvey });
})();
