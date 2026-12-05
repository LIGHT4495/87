/* 책 화면: StPageFlip. 모든 크기를 cqw(쪽 너비 기준)로 잡아 화면 크기와 무관하게 같은 조판이 됩니다. */
(function () {
  const { data, h } = NL;
  const book = document.getElementById('book');
  const measure = document.getElementById('measure');
  const PAGE_W = 420, PAGE_H = 594;

  const ORD = ['첫 번째', '두 번째', '세 번째', '네 번째', '다섯 번째', '여섯 번째', '일곱 번째', '여덟 번째'];

  function pageShell(inner, hard) {
    const p = h('div', { class: 'page' + (hard ? ' hard' : '') }, h('div', { class: 'page-in' }, inner));
    if (hard) p.setAttribute('data-density', 'hard');
    return p;
  }

  /* 문단을 쪽에 담을 수 있는 만큼씩 나눈다(측정용 고정 크기 상자 사용) */
  function pieces(t) {
    // 문장 단위로, 너무 긴 문장은 글자 수로 다시 쪼갠다
    const sents = t.match(/[^.!?。！？]+[.!?。！？]*\s*/g) || [t];
    const out = [];
    for (const s of sents) {
      if (s.length < 140) out.push(s);
      else for (let i = 0; i < s.length; i += 80) out.push(s.slice(i, i + 80));
    }
    return out;
  }

  function paginate(ch) {
    const box = h('div', { class: 'page-in', style: `width:${PAGE_W}px;height:${PAGE_H}px` },
      h('div', { class: 'sheet text-sheet' }, h('p', { class: 'runhead' }, ch.title), h('div', { class: 'page-body' })));
    measure.append(box);
    const body = box.querySelector('.page-body');
    const fits = list => {
      body.textContent = '';
      list.forEach(t => body.append(h('p', {}, t)));
      return body.scrollHeight <= body.clientHeight + 1;
    };
    const pages = [];
    let cur = [];
    for (const para of ch.paragraphs) {
      if (fits([...cur, para])) { cur.push(para); continue; }
      if (cur.length) { pages.push(cur); cur = []; }
      if (fits([para])) { cur.push(para); continue; }
      let acc = '';
      for (const piece of pieces(para)) {
        if (fits([...cur, acc + piece])) acc += piece;
        else {
          if (acc.trim()) cur.push(acc.trim());
          if (cur.length) pages.push(cur);
          cur = []; acc = piece;
        }
      }
      if (acc.trim()) cur.push(acc.trim());
    }
    if (cur.length) pages.push(cur);
    box.remove();
    return pages.length ? pages : [[]];
  }

  const pages = [];
  /* 표지 */
  pages.push(pageShell(
    h('div', { class: 'sheet cover-sheet' },
      data.cover ? h('img', { class: 'cover-photo', src: data.cover, alt: '' }) : null,
      h('div', { class: 'cover-text' },
        h('p', { class: 'kicker' }, data.org + ' · ' + (data.issueLabel || data.issue)),
        h('h1', {}, data.title),
        data.subtitle ? h('p', { class: 'sub' }, data.subtitle) : null)), true));

  data.chapters.forEach((ch, i) => {
    const n = ch.photos.length;
    pages.push(pageShell(h('div', { class: 'sheet photo-sheet' },
      h('p', { class: 'chno' }, (ORD[i] || (i + 1) + '번째') + ' 이야기'),
      h('h2', {}, ch.title),
      h('div', { class: 'photos n' + n },
        ch.photos.map(p => h('img', { src: p.src, alt: p.caption || '행사 사진' }))),
      ch.photos.some(p => p.caption) ? h('p', { class: 'cap' }, ch.photos.map(p => p.caption).filter(Boolean).join(' · ')) : null)));
    paginate(ch).forEach(paras => {
      pages.push(pageShell(h('div', { class: 'sheet text-sheet' },
        h('p', { class: 'runhead' }, ch.title),
        h('div', { class: 'page-body' }, paras.map(t => h('p', {}, t))))));
    });
  });

  /* 짝수 쪽으로 맞추고 뒤표지 */
  if ((pages.length + 1) % 2 !== 0) pages.push(pageShell(h('div', { class: 'sheet blank-sheet' }, h('p', { class: 'runhead' }, data.org + ' 소식지'))));
  pages.push(pageShell(h('div', { class: 'sheet back-sheet' },
    h('p', { class: 'kicker' }, data.org),
    h('h2', {}, '함께해주셔서 감사합니다'),
    h('p', {}, data.date || ''),
    h('p', { class: 'sub' }, '이 소식지는 후원자·자원봉사자·보호자 여러분께 전해드립니다.')), true));

  pages.forEach(p => book.append(p));
  // 쪽 번호
  pages.forEach((p, i) => {
    if (i > 0 && i < pages.length - 1) p.querySelector('.sheet').append(h('span', { class: 'folio' }, String(i + 1)));
  });

  const pos = document.getElementById('pos');
  const total = pages.length;

  function start() {
    const stage = document.getElementById('bookStage');
    const flip = new St.PageFlip(book, {
      width: PAGE_W, height: PAGE_H, size: 'stretch',
      minWidth: 240, maxWidth: 600, minHeight: 340, maxHeight: 850,
      showCover: true, usePortrait: true, mobileScrollSupport: false,
      maxShadowOpacity: 0.4, flippingTime: 700, autoSize: true,
    });
    flip.loadFromHTML(document.querySelectorAll('#book .page'));
    window.NL.flip = flip;
    window.NL.pageTotal = total;
    const upd = () => { pos.textContent = `${flip.getCurrentPageIndex() + 1} / ${total}`; };
    flip.on('flip', upd); upd();
    document.getElementById('prev').onclick = () => flip.flipPrev();
    document.getElementById('next').onclick = () => flip.flipNext();
    document.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') flip.flipNext();
      if (e.key === 'ArrowLeft') flip.flipPrev();
    });
  }
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => {
    // 이미지가 모두 읽힌 뒤 시작
    const imgs = [...book.querySelectorAll('img')];
    Promise.all(imgs.map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))).then(start);
  });
})();
