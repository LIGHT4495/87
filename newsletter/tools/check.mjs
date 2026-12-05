// 자동 점검: 글자 넘침, 깨진 이미지, 가로 스크롤, 콘솔 오류, 책 넘김 동작
// 사용: node check.mjs <웹폴더> <결과.json> <스크린샷폴더>
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('playwright-core'); }
const [webDir, outJson, outDir] = process.argv.slice(2);
const shotDir = path.join(outDir, 'shots');
fs.mkdirSync(shotDir, { recursive: true });

const problems = [];
const shots = [];
const add = (level, where, msg) => problems.push({ level, where, msg });
const url = f => pathToFileURL(path.resolve(webDir, f)).href;

const browser = await pw.chromium.launch({ args: ['--no-sandbox'] });
const stats = { steps: 0, bookPages: 0 };

for (const vp of [{ name: '모바일', w: 390, h: 844, mobile: true }, { name: '데스크톱', w: 1280, h: 800 }]) {
  const ctx = await browser.newContext({
    viewport: { width: vp.w, height: vp.h }, deviceScaleFactor: 1, isMobile: !!vp.mobile, hasTouch: !!vp.mobile,
  });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push('스크립트 오류: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('콘솔 오류: ' + m.text()); });
  page.on('requestfailed', r => errs.push('불러오기 실패: ' + r.url().split('/').slice(-2).join('/')));

  /* ---- 읽기 화면 ---- */
  await page.goto(url('index.html'));
  await page.waitForFunction(() => window.NL && window.NL.stepCount);
  const steps = await page.evaluate(() => window.NL.stepCount);
  stats.steps = steps;
  for (const size of [2, 5]) {
    await page.evaluate(s => { document.documentElement.dataset.size = s; }, size);
    for (let i = 0; i < steps; i++) {
      await page.evaluate(i => window.NL.go(i), i);
      await page.waitForTimeout(60);
      await page.evaluate(() => Promise.all([...document.images].filter(im => im.offsetParent).map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; }))));
      const r = await page.evaluate(() => {
        const out = { hscroll: document.documentElement.scrollWidth > innerWidth + 1, broken: [], wide: [] };
        const sec = [...document.querySelectorAll('.step')].find(s => !s.hidden);
        sec.querySelectorAll('img').forEach(im => { if (!(im.complete && im.naturalWidth > 0)) out.broken.push(im.getAttribute('src')); });
        sec.querySelectorAll('*').forEach(e => { const b = e.getBoundingClientRect(); if (b.right > innerWidth + 1) out.wide.push(e.tagName + '.' + e.className); });
        return out;
      });
      const where = `읽기 화면 · ${vp.name} · 글자 ${size}단계 · ${i + 1}쪽`;
      if (r.hscroll || r.wide.length) add('error', where, '글자/그림이 화면 폭을 넘어 가로 스크롤이 생깁니다.');
      r.broken.forEach(s => add('error', where, `이미지가 깨졌습니다: ${s}`));
      if (size === 2 && (i === 0 || i === 1 || i === steps - 1) && vp.mobile) {
        const f = `reader_${vp.name}_${i + 1}.png`;
        await page.screenshot({ path: path.join(shotDir, f) });
        shots.push({ file: 'shots/' + f, label: `읽기 화면 ${i + 1}쪽 (${vp.name})` });
      }
    }
  }
  await page.evaluate(() => { document.documentElement.dataset.size = 2; });

  /* ---- 책 화면 ---- */
  await page.goto(url('book.html'));
  await page.waitForFunction(() => window.NL && window.NL.flip, null, { timeout: 15000 }).catch(() => add('error', `책 화면 · ${vp.name}`, '책 화면이 시작되지 않았습니다.'));
  const bookRes = await page.evaluate(() => {
    if (!window.NL || !window.NL.flip) return null;
    const res = { pages: window.NL.pageTotal, overflow: [], broken: [], squeezed: [] };
    const tmp = document.createElement('div');
    tmp.style.cssText = 'position:absolute;left:-9999px;top:0;width:420px;height:594px';
    document.body.append(tmp);
    document.querySelectorAll('#book .page').forEach((pg, idx) => {
      const clone = pg.querySelector('.page-in').cloneNode(true);
      clone.style.cssText = 'width:420px;height:594px';
      tmp.textContent = ''; tmp.append(clone);
      const body = clone.querySelector('.page-body');
      if (body && body.scrollHeight > body.clientHeight + 1) res.overflow.push(idx + 1);
      const ph = clone.querySelector('.photos');
      if (ph && (ph.clientHeight < 120 || [...ph.querySelectorAll('.cell')].some(c => c.clientHeight < 45))) res.squeezed.push(idx + 1);
      clone.querySelectorAll('h1,h2,p').forEach(e => { if (e.scrollWidth > e.clientWidth + 1) res.overflow.push(idx + 1); });
    });
    tmp.remove();
    document.querySelectorAll('#book img').forEach(im => { if (!(im.complete && im.naturalWidth > 0)) res.broken.push(im.getAttribute('src')); });
    return res;
  });
  if (bookRes) {
    stats.bookPages = bookRes.pages;
    [...new Set(bookRes.overflow)].forEach(p => add('error', `책 화면 · ${vp.name} · ${p}쪽`, '글이 쪽 밖으로 넘칩니다.'));
    bookRes.squeezed.forEach(p => add('warn', `책 화면 · ${vp.name} · ${p}쪽`, '사진 영역이 너무 좁습니다(제목·머리말이 길어 사진이 눌림).'));
    [...new Set(bookRes.broken)].forEach(s => add('error', `책 화면 · ${vp.name}`, `이미지가 깨졌습니다: ${s}`));
    // 끝까지 넘겨 보기
    for (let i = 0; i < bookRes.pages + 1; i++) {
      await page.click('#next').catch(() => {});
      await page.waitForTimeout(80);
    }
    await page.waitForTimeout(800);
    const last = await page.evaluate(() => window.NL.flip.getCurrentPageIndex());
    if (last < bookRes.pages - 2) add('error', `책 화면 · ${vp.name}`, `끝까지 넘어가지 않습니다(마지막 쪽 ${last + 1}/${bookRes.pages}).`);
    // 스크린샷: 표지, 사진쪽, 글쪽
    await page.evaluate(() => window.NL.flip.turnToPage(0));
    for (const [idx, label] of [[0, '표지'], [1, '사진 쪽'], [2, '글 쪽']]) {
      await page.evaluate(i => window.NL.flip.turnToPage(i), idx);
      await page.waitForTimeout(300);
      const f = `book_${vp.name}_${idx + 1}.png`;
      await page.screenshot({ path: path.join(shotDir, f) });
      shots.push({ file: 'shots/' + f, label: `책 화면 ${label} (${vp.name})` });
    }
  }
  [...new Set(errs)].forEach(e => add('error', `브라우저 · ${vp.name}`, e));
  await ctx.close();
}
await browser.close();
fs.writeFileSync(outJson, JSON.stringify({ skipped: false, problems, stats, shots }, null, 2));
