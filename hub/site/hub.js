(() => {
  const selected = { kind: 'all', area: 'all' };
  const cards = [...document.querySelectorAll('.card')];
  const search = document.querySelector('#search');
  const normalize = value => value.toLocaleLowerCase('de-DE').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const update = () => {
    const words = normalize(search.value).trim().split(/\s+/).filter(Boolean);
    let count = 0;
    for (const card of cards) {
      const kindMatches = selected.kind === 'all' || card.dataset.kind === selected.kind;
      const areaMatches = selected.area === 'all' || card.dataset.areas.split(' ').includes(selected.area);
      const match = kindMatches && areaMatches && words.every(word => normalize(card.textContent).includes(word));
      card.hidden = !match;
      if (match) count++;
    }
    document.querySelector('#count').textContent = `${count} ${count === 1 ? 'Angebot' : 'Angebote'}`;
    document.querySelector('#empty').hidden = count > 0;
  };
  for (const group of document.querySelectorAll('[data-dimension]')) {
    const buttons = group.querySelectorAll('[data-filter]');
    for (const button of buttons) {
      button.addEventListener('click', () => {
        selected[group.dataset.dimension] = button.dataset.filter;
        for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
        update();
      });
    }
  }
  search.addEventListener('input', update);
  update();
})();
