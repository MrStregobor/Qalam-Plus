(() => {
  const { normalize } = QP;
  const text = el => normalize(el?.textContent || '');
  function single(nodes) {
    return nodes.length === 1 ? nodes[0] : null;
  }

  function readCard(card, type) {
    const blocks = [...card.querySelectorAll('.md-list-content')];
    const field = label => {
      const block = single(blocks.filter(b => text(b.querySelector('span.uk-text-small')) === label));
      return block ? text(single(block.querySelectorAll('span.md-list-heading'))) : '';
    };
    const teacher = field('Teacher'),
      course = field('Course'),
      status = field('Status');
    const anchor = single(card.querySelectorAll('a.md-list-addon-element[href]'));
    const path = anchor?.getAttribute('href');
    const valid =
      /^\/survey\/[^/?#\\]+\/[^/?#\\]+$/.test(path) &&
      anchor.origin === location.origin &&
      anchor.pathname === path &&
      !path.startsWith('/survey/print/');
    // A single Status block with no value span was observed on direct-entry
    // surveys. Missing blocks, duplicated labels and unfamiliar text remain blocked.
    const statusBlock = single(
      blocks.filter(b => text(b.querySelector('span.uk-text-small')) === 'Status')
    );
    const blankStatus =
      statusBlock &&
      !statusBlock.querySelector('span.md-list-heading') &&
      text(statusBlock) === 'Status';
    let state = 'Check manually';
    if (status === 'Completed') state = 'Completed';
    else if (valid && teacher && course && status === 'Not Submitted') state = 'Pending';
    else if (valid && teacher && course && blankStatus) state = 'Verify form';
    return {
      type,
      teacher,
      course,
      state,
      deadline: field('Deadline'),
      anchor,
      key: JSON.stringify([type, course, teacher]),
    };
  }

  function discover(doc) {
    const tabs = single(
      [...doc.querySelectorAll('ul.uk-tab[data-uk-tab]')].filter(t =>
        ['Course Feedback', 'Teacher Feedback'].every(label =>
          [...t.querySelectorAll(':scope > li:not(.uk-tab-responsive) > a')].some(a => text(a) === label)
        )
      )
    );
    const container =
      tabs &&
      single(
        [...tabs.parentElement.querySelectorAll(':scope > ul.uk-switcher[id]')].filter(
          s => s.id && tabs.dataset.ukTab.includes('#' + s.id)
        )
      );
    if (!container)
      throw Error('Feedback tabs are unavailable. Check your sign-in and refresh the list.');
    const labels = [...tabs.children]
      .filter(li => !li.classList.contains('uk-tab-responsive'))
      .map(li => text(li.querySelector(':scope > a')));
    if (labels.length !== container.children.length || new Set(labels).size !== labels.length)
      throw Error('The feedback tabs no longer match their panels.');
    const cards = ['Course', 'Teacher'].flatMap(type => {
      const panel = container.children[labels.indexOf(type + ' Feedback')];
      return [...panel.querySelectorAll('ul.classCards')].map(card => readCard(card, type));
    });
    if (!cards.length) throw Error('No course or teacher cards found.');
    for (const c of cards) {
      if (
        canInspect(c) &&
        cards.some(other => other !== c && (other.key === c.key || other.anchor?.href === c.anchor.href))
      )
        c.state = 'Ambiguous';
    }
    return cards;
  }
  const canInspect = c => c.state === 'Pending' || c.state === 'Verify form';
  Object.assign(QP, { discover, canInspect });
})();
