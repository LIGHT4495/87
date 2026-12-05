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
    return pages;
  }

  /* 블록(필요 물품 묶음, 이름 덩어리) 단위 쪽 나누기: 안 들어가면 다음 쪽으로 */
  function paginateBlocks(ch, blocks) {
    const box = h('div', { class: 'page-in', style: `width:${PAGE_W}px;height:${PAGE_H}px` },
      h('div', { class: 'sheet text-sheet support-sheet' }, h('p', { class: 'runhead' }, ch.title), h('div', { class: 'page-body' })));
    measure.append(box);
    const body = box.querySelector('.page-body');
    const pages = [];
    let cur = [];
    const render = list => { body.textContent = ''; list.forEach(b => body.append(b())); };
    const fits = () => body.scrollHeight <= body.clientHeight + 1;
    for (const b of blocks) {
      render([...cur, b]);
      if (fits() || !cur.length) { cur.push(b); continue; }
      pages.push(cur); cur = [b];
    }
    if (cur.length) pages.push(cur);
    box.remove();
    return pages;
  }

  function supportBlocks(ch) {
    const out = [];
    if (ch.kind === 'wishlist') {
      const w = ch.wishlist;
      ch.paragraphs.forEach(t => out.push(() => h('p', { class: 'lead' }, t)));
      w.groups.forEach(g => out.push(() => h('div', { class: 'wgroup' },
        h('h3', {}, (g.icon ? g.icon + ' ' : '') + g.title), h('p', { class: 'items' }, g.items.join(' · ')))));
      if (w.note) out.push(() => h('p', { class: 'wnote' }, w.note));
      if (w.contact) out.push(() => h('p', { class: 'wcontact' }, w.contact));
    } else {
      const d = ch.donors;
      ch.paragraphs.forEach(t => out.push(() => h('p', { class: 'lead' }, t)));
      d.categories.forEach(c => {
        for (let k = 0; k < c.names.length; k += 12) {
          const part = c.names.slice(k, k + 12);
          out.push(() => h('div', { class: 'dblock' },
            k === 0 ? h('h3', {}, `${c.title} `, h('small', {}, `${c.names.length}`)) : null,
            h('p', { class: 'names' }, part.map(n => h('span', { class: 'nm' }, n)))));
        }
      });
    }
    return out;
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

  const PER_PAGE = 8;
  const labels = ps => [...new Set(ps.map(p => p.event || p.caption).filter(Boolean))].join(' · ');

  data.chapters.forEach((ch, i) => {
    if ((ch.kind === 'wishlist' && ch.wishlist) || (ch.kind === 'donors' && ch.donors)) {
      paginateBlocks(ch, supportBlocks(ch)).forEach(list => {
        pages.push(pageShell(h('div', { class: 'sheet text-sheet support-sheet' },
          h('p', { class: 'runhead' }, ch.title),
          h('div', { class: 'page-body' }, list.map(b => b())))));
      });
      return;
    }
    // 첫 문단이 짧으면 사진 쪽 머리말(lead)로 쓰고, 나머지는 글 쪽으로
    let paras = ch.paragraphs.slice(), lead = '';
    if (paras.length && paras[0].length <= 90) lead = paras.shift();
    const n = ch.photos.length;
    const nPages = Math.max(1, Math.ceil(n / PER_PAGE));
    const size = Math.ceil(n / nPages) || 0;
    for (let k = 0; k < nPages; k++) {
      const chunk = ch.photos.slice(k * size, (k + 1) * size);
      const cap = labels(chunk);
      pages.push(pageShell(h('div', { class: 'sheet photo-sheet' },
        h('p', { class: 'chno' }, k === 0 ? (ORD[i] || (i + 1) + '번째') + ' 이야기' : '계속'),
        h('h2', {}, ch.title),
        k === 0 && lead ? h('p', { class: 'lead' }, lead) : null,
        chunk.length ? h('div', { class: 'photos n' + chunk.length },
          chunk.map(p => h('div', { class: 'cell' }, h('img', { src: p.src, alt: p.event || p.caption || '행사 사진' })))) : null,
        cap ? h('p', { class: 'cap' }, cap) : null)));
    }
    if (paras.length) {
      const ext = Object.assign({}, ch, { paragraphs: paras });
      paginate(ext).forEach(ps => {
        pages.push(pageShell(h('div', { class: 'sheet text-sheet' },
          h('p', { class: 'runhead' }, ch.title),
          h('div', { class: 'page-body' }, ps.map(t => h('p', {}, t))))));
      });
    }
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
