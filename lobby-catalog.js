(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const topics = {
    tech: '電腦・AI・程式', study: '語文・數學・科學', life: '生活・健康・安全',
    skills: '溝通・思考・自我管理', play: '動作・搞笑・休閒'
  };
  const normalize = text => text.normalize('NFKC').toLocaleLowerCase('zh-TW').replace(/[^\p{L}\p{N}]+/gu, '');
  const catalog = window.lobbyCatalog || {};
  const grid = byId('cards');
  const search = byId('catalog-search');
  const topic = byId('catalog-topic');
  const style = byId('catalog-play');
  const sort = byId('catalog-sort');
  const surprise = byId('surprise');
  const dialog = byId('pick-dialog');
  const supportsDialog = typeof dialog.showModal === 'function';
  if (!supportsDialog) dialog.hidden = true;

  for (const [value, label] of Object.entries(topics)) topic.add(new Option(label, value));
  const games = Array.from(grid.querySelectorAll('.card'), (card, position) => {
    const href = card.getAttribute('href');
    const [group, published, updated] = catalog[href] || [];
    const title = card.querySelector('h3').textContent.trim();
    const description = card.querySelector('.description').textContent.trim();
    const keywords = normalize([title, description, href, topics[group], ...Array.from(card.querySelectorAll('.meta span'), item => item.textContent)].join(' '));
    const meta = document.createElement('p');
    meta.className = 'catalog-meta';
    meta.textContent = [topics[group], published ? '上架 ' + published : '上架日期待查', updated && '更新 ' + updated].filter(Boolean).join(' · ');
    card.querySelector('.description').after(meta);
    return {card, href, group, published, updated, title, description, keywords, position};
  });

  function ordered(items, mode) {
    const date = game => mode === 'updated' ? game.updated || game.published : game.published;
    return [...items].sort((a, b) => {
      const first = date(a);
      const second = date(b);
      if (!first || !second) return Number(Boolean(second)) - Number(Boolean(first)) || a.position - b.position;
      return (mode === 'old' ? first.localeCompare(second) : second.localeCompare(first)) || a.position - b.position;
    });
  }

  const recent = ordered(games.filter(game => game.published), 'new').slice(0, 4);
  for (const game of recent) {
    const li = document.createElement('li');
    const link = document.createElement('a');
    const date = document.createElement('time');
    link.href = game.href;
    link.textContent = game.title;
    date.dateTime = game.published;
    date.textContent = game.published;
    link.append(date);
    li.append(link);
    byId('recent-games').append(li);
  }
  byId('catalog-recent').hidden = !recent.length;

  let pool = [];
  let lastPick;
  let renderedSort;
  let orderedGames;
  function render() {
    const needle = normalize(search.value);
    if (renderedSort !== sort.value) {
      renderedSort = sort.value;
      orderedGames = ordered(games, renderedSort);
      for (const {card} of orderedGames) {
        if (typeof grid.moveBefore === 'function') grid.moveBefore(card, null);
        else grid.append(card);
      }
    }
    pool = [];
    for (const game of orderedGames) {
      const visible = (!topic.value || topic.value === game.group) &&
        (!style.value || game.card.dataset.tags.split(' ').includes(style.value)) &&
        game.keywords.includes(needle);
      game.card.hidden = !visible;
      if (visible) pool.push(game);
    }
    const status = byId('result-count');
    const count = `${pool.length} / ${games.length} 款遊戲`;
    if (status.textContent !== count) status.textContent = count;
    byId('empty').classList.toggle('show', pool.length === 0);
    surprise.disabled = pool.length === 0;
  }

  function pick(again = false) {
    if (!pool.length) return;
    const candidates = pool.length > 1 ? pool.filter(game => game !== lastPick) : pool;
    const game = candidates[Math.floor(Math.random() * candidates.length)];
    lastPick = game;
    if (!supportsDialog) { location.href = game.href; return; }
    if (again) {
      dialog.classList.remove('reshuffle');
      void dialog.offsetWidth;
      dialog.classList.add('reshuffle');
    }
    const art = game.card.querySelector('.art');
    byId('pick-art').style.background = getComputedStyle(art).backgroundColor;
    byId('pick-image').src = art.querySelector('img').getAttribute('src');
    byId('pick-title').textContent = game.title;
    byId('pick-description').textContent = game.description;
    byId('pick-meta').replaceChildren(...Array.from(game.card.querySelectorAll('.meta span'), item => item.cloneNode(true)));
    byId('pick-play').href = game.href;
    byId('pick-play').setAttribute('aria-label', `進入${game.title}`);
    byId('pick-context').textContent = `從目前符合的 ${pool.length} 款遊戲中選出`;
    byId('pick-announcement').textContent = again ? `推薦：${game.title}` : '';
    if (!dialog.open) dialog.showModal();
  }

  search.addEventListener('input', render);
  for (const control of [topic, style, sort]) control.addEventListener('change', render);
  byId('catalog-clear').addEventListener('click', () => {
    search.value = topic.value = style.value = '';
    render();
    search.focus();
  });
  surprise.addEventListener('click', () => pick());
  byId('pick-again').addEventListener('click', () => pick(true));
  byId('pick-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => dialog.classList.remove('reshuffle'));
  dialog.addEventListener('click', event => {
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });

  byId('catalog-controls').hidden = false;
  render();
})();
