/* 공용 도우미 */
window.NL = (function () {
  const data = JSON.parse(document.getElementById('issue-data').textContent);

  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'class') e.className = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
    }
    for (const k of kids.flat()) {
      if (k == null) continue;
      e.append(k.nodeType ? k : document.createTextNode(k));
    }
    return e;
  }

  const store = {
    get(k, d) { try { return localStorage.getItem('nl-' + k) ?? d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('nl-' + k, v); } catch (e) {} },
  };

  /* 글자 크기(1~5)·고대비 설정: 읽기 화면에서 사용, 두 화면이 공유 */
  function initPrefs() {
    const root = document.documentElement;
    const size = () => parseInt(root.dataset.size, 10);
    root.dataset.size = store.get('size', '2');
    root.dataset.contrast = store.get('contrast', '0');
    const btn = document.getElementById('contrast');
    const sync = () => btn && btn.setAttribute('aria-pressed', root.dataset.contrast === '1');
    sync();
    const up = document.getElementById('sizeUp'), down = document.getElementById('sizeDown');
    if (up) up.onclick = () => { root.dataset.size = Math.min(5, size() + 1); store.set('size', root.dataset.size); };
    if (down) down.onclick = () => { root.dataset.size = Math.max(1, size() - 1); store.set('size', root.dataset.size); };
    if (btn) btn.onclick = () => { root.dataset.contrast = root.dataset.contrast === '1' ? '0' : '1'; store.set('contrast', root.dataset.contrast); sync(); };
  }

  function speak(text) {
    if (!('speechSynthesis' in window)) return false;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ko-KR'; u.rate = 0.9;
    speechSynthesis.speak(u);
    return true;
  }
  function stopSpeech() { if ('speechSynthesis' in window) speechSynthesis.cancel(); }

  return { data, h, store, initPrefs, speak, stopSpeech };
})();
