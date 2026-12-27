// Decorative only. Neither the course nor the computed icon is saved.
globalThis.QPCourseIcon = (() => {
  const connectors = new Set(['a','an','and','at','for','in','of','on','the','to','with']);
  function initials(title) {
    const words = title.normalize('NFC').match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*/gu) || [];
    const significant = words.filter(word => !connectors.has(word.toLowerCase()));
    const selected = (significant.length ? significant : words).slice(0,4);
    return selected.map(word => [...word.toUpperCase()][0]).join('');
  }
  function design(title,code,mode) {
    const key = (code.trim() || title.trim()).normalize('NFC').replace(/\s+/g,' ').toUpperCase();
    if (!key || mode === 'off') return null;
    let seed = 0;
    for (const letter of key) seed = (Math.imul(seed,31) + letter.codePointAt(0)) >>> 0;
    const letters = mode === 'initials' ? initials(title) : '';
    if (mode === 'initials' && !letters) return null;
    return {letters, hue: (seed * 137) % 360, sides: 3 + seed % 6};
  }

  function polygon(sides) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('fill','none');
    svg.setAttribute('stroke','currentColor');
    svg.setAttribute('stroke-width','1.6');
    svg.setAttribute('stroke-linejoin','round');
    for (const radius of [10,5]) {
      const points = Array.from({length:sides},(_,i)=>{
        const a = 2 * Math.PI * i / sides;
        return [12 + radius*Math.sin(a), 12 - radius*Math.cos(a)].join(',');
      });
      const shape = document.createElementNS(svg.namespaceURI,'polygon');
      shape.setAttribute('points', points.join(' '));
      svg.append(shape);
    }
    return svg;
  }

  function update(card,mode) {
    const list = card.matches('.md-card-hover');
    const header = card.querySelector(list ? ':scope > a > h6' : ':scope > .card-header');
    const title = header?.querySelector(list ? '.md-list-heading' : ':scope > span')?.textContent || '';
    const code = list ? (header?.querySelector('.sub-heading')?.textContent || '')
      .split(/-(?:Fall|Spring|Summer)-\d{2,4}-/i)[0] : card.querySelector('.card-text .sub-heading')?.textContent || '';
    const model = header && design(title,code,mode);
    const icon = header?.querySelector('qalam-course-icon');
    if (!model) {
      card.style.removeProperty('--qp-tile');
      icon?.remove();
      return;
    }
    const {hue,letters,sides} = model;
    card.style.setProperty('--qp-tile','hsl('+hue+' 67% 65%)');
    const key = letters || 'polygon-' + sides;
    if (icon?.dataset.shape === key) return;
    const next = document.createElement('qalam-course-icon');
    next.setAttribute('aria-hidden','true');
    next.dataset.shape = key;
    if (letters) next.dataset.initials = letters;
    else next.append(polygon(sides));
    if (icon) icon.replaceWith(next);
    else header.append(next);
  }
  return {design, update};
})();
