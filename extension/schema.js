// The editor shows topic summaries before a questionnaire is available.
// Review uses the exact labels read in the linked tab after verification.
(() => {
  const normalize = text => text.trim().replace(/\s+/g, ' ');
  const numbered = topics => topics.map((topic, i) => (i + 1) + '. ' + topic);
  const questions = {
    Course: numbered([
      'Course aims', 'Workload and credit hours', 'Organisation and assessment schedule',
      'Regularity of classes', 'Teaching materials', 'Subject knowledge',
      'Intellectual growth', 'Balance of teaching methods', 'Responses to questions',
      'Classroom environment', 'Interest in the subject', 'Level of challenge',
      'Library resources', 'Recommended reading', 'Timeliness of assessment feedback',
    ]),
    Teacher: numbered([
      'Preparation', 'Clarity of explanation', 'Resolving confusion', 'Use of class time',
      'Interest in the subject', 'Support for learning', 'Feedback on work', 'Fairness of evaluation',
    ]),
  };
  // SHA-256 of each ordered JSON array of normalized, numbered question labels.
  // Only the two question sets are fingerprinted. No answers or identifiers.
  const fingerprints = {
    Course: 'c5ce728adf0940af3d518d0032e0d8c7df9ece4ed50b005d8c3ad62fbfcaa27e',
    Teacher: '7447ecca51855e86adc80410daf67040f292efc00fb2b2de8fbc57df28062f60',
  };
  async function verifyPrompts(type, labels) {
    if (!Object.hasOwn(questions, type) || !Array.isArray(labels) ||
        labels.length !== questions[type].length || !labels.every(s => typeof s === 'string'))
      return false;
    const data = new TextEncoder().encode(JSON.stringify(labels.map(normalize)));
    const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
    return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('') === fingerprints[type];
  }
  globalThis.QP = {
    ratings: ['Excellent', 'V Good', 'Good', 'Avg', 'Poor'],
    normalize, questions, verifyPrompts,
  };
})();
