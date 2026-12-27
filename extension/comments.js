(() => {
  // Wording works for either evaluation type. Nothing is sent to a generator.
  const library = {
    Excellent: [
      'An excellent learning experience overall. Thank you for the care put into this course.',
      'The teaching was clear and engaging throughout the course.',
      'The course was very well organized and easy to follow.',
      'The clear explanations made this a particularly rewarding course.',
      'The structure and pace of the course worked extremely well together.',
      'The material was presented with excellent clarity.',
      'The course brought the main ideas together very effectively.',
      'The quality of teaching made the subject engaging and accessible.',
      'The course offered an excellent balance of depth and clarity.',
      'The organization of the material made the progression between topics feel natural.',
      'The course provided a strong foundation for further study.',
      'The thoughtful presentation of the material made the course stand out.',
      'An excellent course, particularly in the way key concepts were explained.',
      'The teaching made complex ideas approachable without sacrificing depth.',
      'Thank you for making this an engaging and well-structured course.',
    ],
    'V Good': [
      'The course was well organized and provided a very good learning experience.',
      'The explanations were clear and the pace was generally very effective.',
      'The course covered the main ideas thoroughly and kept them accessible.',
      'The material was presented in a clear and thoughtful way.',
      'A very good course with a strong focus on understanding the subject.',
      'The topics connected well, making the material easy to follow.',
      'The teaching was effective and the content was well structured.',
      'A strong course overall. More time for discussion would make it even better.',
      'The course communicated the main concepts very well.',
      'The presentation was engaging and suited the level of the material.',
      'The course struck a good balance between detail and clarity.',
      'The organization of the topics supported a very good learning experience.',
      'The teaching was consistently clear, especially on the central ideas.',
      'The material felt coherent and the course maintained a good pace.',
      'The subject was taught very well. A few more examples would add value.',
    ],
    Good: [
      'A good course overall, with room for a few more practical examples.',
      'The material was useful. Brief summaries would help reinforce the key points.',
      'The course was generally clear and covered the main concepts well.',
      'The teaching was effective overall. More guided practice would be welcome.',
      'The course had a sound structure and could benefit from more discussion.',
      'The subject was presented well, though a little more time on difficult topics would help.',
      'The course provided a useful introduction to the main ideas.',
      'The explanations were good overall. More examples could bring the topics together.',
      'The course was worthwhile and could be strengthened with short review sessions.',
      'The teaching supported a good understanding of the material.',
      'The content was useful and the course was generally easy to follow.',
      'The main concepts came across well. More opportunities for questions would help.',
      'The course covered the essentials well and left room for deeper exploration.',
      'The material was relevant. Clearer links between topics would improve the flow.',
      'The course worked well overall. More applied exercises would make it stronger.',
    ],
    Avg: [
      'The course covered the basics. Clearer explanations would make the material easier to follow.',
      'More worked examples would help connect the concepts to their applications.',
      'The course would benefit from a more consistent pace across topics.',
      'Short recaps at the end of each topic could improve understanding.',
      'The material was adequate, though the structure could be clearer.',
      'More time for questions would help clarify the difficult parts of the course.',
      'The course could be improved by breaking complex ideas into smaller steps.',
      'Clearer learning objectives for each topic would give the course more direction.',
      'A better balance between explanation and practice would be helpful.',
      'The course met basic expectations. More guided practice would improve it.',
      'The main ideas would be easier to follow with clearer transitions.',
      'A more consistent approach to feedback would support learning.',
      'The course would be more engaging with additional discussion and examples.',
      'It would help to spend more time applying the key concepts.',
      'The material could be more accessible with simpler explanations and regular review.',
    ],
    Poor: [
      'The course needs a clearer structure and more direct explanations of core concepts.',
      'Please give greater priority to explaining the fundamentals before moving to advanced topics.',
      'A substantial improvement in pacing would make difficult sections more manageable.',
      'The teaching approach needs more step-by-step guidance and opportunities for practice.',
      'The course would benefit from a thorough review of how topics are introduced and connected.',
      'Clear objectives and regular checks for understanding are needed to improve the course.',
      'Please make more time for questions and provide clearer guidance on difficult material.',
      'The learning experience needs improvement, particularly in the clarity of explanations.',
      'More structured lessons and focused examples would address important gaps in understanding.',
      'The presentation of the material needs to be clearer and more consistent.',
      'Please reconsider the balance between covering material and ensuring it is understood.',
      'A more organized sequence of topics would make the course much easier to follow.',
      'The course needs more practical guidance on how to apply its central ideas.',
      'Clearer expectations and more useful feedback would substantially improve the learning experience.',
      'Please revisit the delivery of this course, with particular attention to clarity and student engagement.',
    ],
  };
  function generate(rating, used, previous = '', custom = []) {
    const pool = [...new Set([...library[rating], ...custom].map(c => c.trim()).filter(Boolean))];
    const alternatives = pool.filter(c => c !== previous);
    const fresh = alternatives.filter(c => !used.has(c));
    const candidates = fresh.length ? fresh : alternatives;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }
  // Repair missing drafts before review, never after the user has approved a plan.
  // Preserve nonempty wording, including edits and custom phrases.
  function completeComments(chosen, drafts, phrases) {
    const used = new Set(drafts.map(d => d.comment?.trim()).filter(Boolean));
    for (const d of chosen) {
      if (!QP.ratings.includes(d.rating) || d.comment.trim()) continue;
      d.comment = generate(d.rating, used, '', phrases.get(d.rating));
      d.custom = false;
      used.add(d.comment);
    }
  }
  Object.assign(QP, { library, generate, completeComments });
})();
