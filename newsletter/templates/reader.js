/* 읽기 화면: 챕터 단위로 한 화면씩 */
(function () {
  const { data, h, initPrefs, speak, stopSpeech, store } = NL;
  initPrefs();
  const stage = document.getElementById('stage');
  const steps = [];

  function figure(ph, eager) {
    return h('figure', {},
      h('img', { src: ph.src, alt: ph.event || ph.caption || '행사 사진', width: ph.w, height: ph.h, loading: eager ? 'eager' : 'lazy' }),
      ph.caption ? h('figcaption', {}, ph.caption) : null);
  }

  /* 사진이 여러 장이면 격자로, 누르면 크게 보기 */
  function gallery(ch, first) {
    if (ch.photos.length <= 1) return ch.photos.map(p => figure(p, first));
    const labels = [...new Set(ch.photos.map(p => p.event || p.caption).filter(Boolean))].join(' · ');
    const grid = h('div', { class: 'gallery' }, ch.photos.map((p, k) => h('button', {
      type: 'button', class: 'gcell', 'aria-label': (p.event || '사진') + ' 크게 보기', onclick: () => zoom(p) },
      h('img', { src: p.thumb || p.src, alt: p.event || p.caption || '행사 사진', loading: first && k < 4 ? 'eager' : 'lazy' }))));
    return [grid, labels ? h('p', { class: 'glabels' }, labels) : null];
  }
  function zoom(p) {
    const ov = h('div', { class: 'zoom', role: 'dialog', 'aria-label': '사진 크게 보기', tabindex: '-1', onclick: () => ov.remove() },
      h('img', { src: p.src, alt: p.event || '' }),
      h('button', { type: 'button', class: 'zclose', 'aria-label': '닫기' }, '닫기 ✕'));
    document.body.append(ov);
    ov.focus();
  }

  function listen(ch) {
    const wrap = h('div', { class: 'listen' });
    if (ch.audio) {
      wrap.append(h('span', { class: 'lbl' }, '🔊 소리로 듣기'),
        h('audio', { controls: true, preload: 'none', src: ch.audio }));
    } else if ('speechSynthesis' in window) {
      const text = [ch.title, ...ch.paragraphs].join('. ');
      wrap.append(h('button', { type: 'button', class: 'listen-btn', onclick: () => speak(text) }, '🔊 소리로 듣기'),
        h('button', { type: 'button', class: 'listen-btn ghost', onclick: stopSpeech }, '■ 멈추기'));
    }
    return wrap;
  }

  /* 표지 */
  steps.push(h('section', { class: 'step cover', 'aria-label': '표지' },
    data.cover ? h('img', { class: 'cover-img', src: data.cover, alt: '', loading: 'eager' }) : null,
    h('p', { class: 'kicker' }, data.org + ' · ' + (data.issueLabel || data.issue)),
    h('h1', {}, data.title),
    data.subtitle ? h('p', { class: 'sub' }, data.subtitle) : null,
    data.date ? h('p', { class: 'date' }, data.date) : null,
    h('button', { type: 'button', class: 'start', onclick: () => go(1) }, '읽기 시작')));

  /* 챕터 */
  /* 마음 더하기: 필요 물품 카드 */
  function wishlistStep(ch, i) {
    const w = ch.wishlist;
    return h('section', { class: 'step chapter support', 'aria-label': ch.title },
      h('p', { class: 'kicker' }, `${i + 1} / ${data.chapters.length}`),
      h('h2', {}, ch.title),
      ch.paragraphs.map(t => h('p', { class: 'body' }, t)),
      w.groups.map(g => h('div', { class: 'wcard' },
        h('h3', {}, (g.icon ? g.icon + ' ' : '') + g.title),
        h('ul', { class: 'chips' }, g.items.map(t => h('li', {}, t))))),
      w.note ? h('p', { class: 'wnote' }, w.note) : null,
      w.contact ? h('p', { class: 'wcontact' }, w.contact) : null,
      w.tel ? h('p', {}, h('a', { class: 'start', href: 'tel:' + w.tel }, '📞 전화로 문의하기')) : null);
  }

  /* 후원자 명단: 구분별로 이름 나열 + 이름 찾기 */
  function donorsStep(ch, i) {
    const d = ch.donors;
    const count = h('p', { class: 'dcount', 'aria-live': 'polite' });
    const cats = d.categories.map(c => h('div', { class: 'dcat' },
      h('h3', {}, `${c.title} `, h('small', {}, `${c.names.length}`)),
      h('p', { class: 'names' }, c.names.map(n => h('span', { class: 'nm' }, n)))));
    const input = h('input', { type: 'search', class: 'dsearch', placeholder: '이름으로 찾기', 'aria-label': '후원자 이름 찾기',
      oninput: () => {
        const q = input.value.trim();
        let n = 0;
        document.querySelectorAll('.nm').forEach(e => {
          const hit = !q || e.textContent.includes(q);
          e.hidden = !hit; e.classList.toggle('hit', !!q && hit); if (q && hit) n++;
        });
        document.querySelectorAll('.dcat').forEach(c => { c.hidden = !!q && !c.querySelector('.nm:not([hidden])'); });
        count.textContent = q ? (n ? `${n}건을 찾았습니다.` : '찾는 이름이 없습니다.') : '';
      } });
    return h('section', { class: 'step chapter support', 'aria-label': ch.title },
      h('p', { class: 'kicker' }, `${i + 1} / ${data.chapters.length}`),
      h('h2', {}, ch.title),
      ch.paragraphs.map(t => h('p', { class: 'body' }, t)),
      input, count, cats);
  }

  data.chapters.forEach((ch, i) => {
    if (ch.kind === 'wishlist' && ch.wishlist) { steps.push(wishlistStep(ch, i)); return; }
    if (ch.kind === 'donors' && ch.donors) { steps.push(donorsStep(ch, i)); return; }
    steps.push(h('section', { class: 'step chapter', 'aria-label': ch.title },
      h('p', { class: 'kicker' }, `${i + 1} / ${data.chapters.length}`),
      h('h2', {}, ch.title),
      ch.photos.length > 1 ? ch.paragraphs.map(t => h('p', { class: 'body' }, t)) : null,
      gallery(ch, i === 0),
      ch.photos.length > 1 ? null : ch.paragraphs.map(t => h('p', { class: 'body' }, t)),
      listen(ch)));
  });

  /* 마무리 */
  steps.push(h('section', { class: 'step end', 'aria-label': '마무리' },
    h('h2', {}, '끝까지 읽어주셔서 감사합니다'),
    h('p', { class: 'body' }, `${data.org}를 늘 응원해주시는 후원자·자원봉사자·보호자 여러분 덕분에 따뜻한 한 해를 보내고 있습니다.`),
    h('p', {}, h('a', { class: 'start', href: 'book.html' }, '책으로 넘겨보기')),
    h('p', {}, h('button', { type: 'button', class: 'start ghost', onclick: () => go(0) }, '처음으로'))));

  steps.forEach(s => { s.hidden = true; stage.append(s); });

  /* 배경음악(선택) */
  if (data.bgm) {
    const a = h('audio', { src: data.bgm, loop: true, preload: 'none' });
    a.volume = 0.25;
    const b = h('button', { type: 'button', 'aria-pressed': 'false', onclick: () => {
      if (a.paused) { a.play(); b.setAttribute('aria-pressed', 'true'); } else { a.pause(); b.setAttribute('aria-pressed', 'false'); }
    } }, '♪ 배경음악');
    document.querySelector('.tools').prepend(b, a);
  }

  let cur = 0;
  const pos = document.getElementById('pos'), fill = document.getElementById('barFill');
  const prev = document.getElementById('prev'), next = document.getElementById('next');

  function go(n) {
    n = Math.max(0, Math.min(steps.length - 1, n));
    stopSpeech();
    document.querySelectorAll('audio').forEach(a => { if (!a.loop) a.pause(); });
    steps.forEach((s, i) => { s.hidden = i !== n; });
    cur = n;
    pos.textContent = `${n + 1} / ${steps.length}`;
    fill.style.width = ((n + 1) / steps.length * 100) + '%';
    prev.disabled = n === 0;
    next.disabled = n === steps.length - 1;
    window.scrollTo(0, 0);
    history.replaceState(null, '', '#' + (n + 1));
    stage.focus({ preventScroll: true });
  }
  window.NL.go = go;
  window.NL.stepCount = steps.length;

  prev.onclick = () => go(cur - 1);
  next.onclick = () => go(cur + 1);
  document.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') go(cur + 1);
    if (e.key === 'ArrowLeft') go(cur - 1);
  });
  let sx = 0, sy = 0;
  document.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  document.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 70 && Math.abs(dy) < 50) go(cur + (dx < 0 ? 1 : -1));
  }, { passive: true });

  const start = parseInt((location.hash || '#1').slice(1), 10) - 1;
  go(isNaN(start) ? 0 : start);
})();
