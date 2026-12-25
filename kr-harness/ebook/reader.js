/* 한국어판 웹·오프라인 HTML 공용 스크립트. 외부 요청을 하지 않는다. 스크립트가 없어도 본문은 모두 읽힌다. */
(function () {
  'use strict';
  var root = document.documentElement, $ = function (s, r) { return (r || document).querySelector(s); };
  var all = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // 글자 크기 0~3단계
  var FS_KEY = 'kr-reader-fs';
  function getFs() { try { return Math.max(0, Math.min(3, Number(localStorage.getItem(FS_KEY)) || 0)); } catch (e) { return 0; } }
  var fs = getFs();
  function setFs(v) {
    fs = Math.max(0, Math.min(3, v));
    root.classList.remove('fs-1', 'fs-2', 'fs-3');
    if (fs) root.classList.add('fs-' + fs);
    try { localStorage.setItem(FS_KEY, String(fs)); } catch (e) { /* 저장 못 해도 이번 화면에는 적용 */ }
    var out = $('#fs-now');
    if (out) out.textContent = ['기본 크기', '크게', '더 크게', '가장 크게'][fs];
  }
  all('[data-fs]').forEach(function (b) { b.addEventListener('click', function () { setFs(fs + Number(b.getAttribute('data-fs'))); }); });

  // 주소의 #항목으로 온 경우: 걸러서 숨긴 항목이면 조건을 풀고, 근거를 펼친다.
  function reveal() {
    var id = decodeURIComponent(location.hash.slice(1));
    var el = id && document.getElementById(id);
    if (!el) return;
    if (el.closest('[hidden]')) clearFind();
    if (el.classList.contains('entry')) { var d = $('details.more', el); if (d) d.open = true; }
    var box = el.closest('details') || (el.tagName === 'DETAILS' ? el : null);
    if (box) box.open = true;
    el.scrollIntoView();
  }
  window.addEventListener('hashchange', reveal);

  // 찾기: 낱말(본문 전체)과 조건을 함께 적용해, 맞지 않는 항목을 그 자리에서 숨긴다.
  var input = $('#q'), found = $('#found'), chips = all('.chips button'), entries = all('.entry'), chapters = all('.chapter');
  var norm = function (s) { return s.toLowerCase().replace(/\s+/g, ''); };
  var hay = null;
  function find() {
    var terms = input.value.split(/\s+/).map(norm).filter(Boolean);
    var want = {};
    chips.forEach(function (b) { if (b.getAttribute('aria-pressed') === 'true') { var k = b.dataset.k; (want[k] = want[k] || []).push(b.dataset.v); } });
    var keys = Object.keys(want), on = terms.length || keys.length, n = 0;
    if (terms.length && !hay) hay = entries.map(function (e) { return norm(e.textContent); });
    entries.forEach(function (e, i) {
      var ok = keys.every(function (k) { return want[k].indexOf(e.dataset[k]) !== -1; }) && terms.every(function (t) { return hay[i].indexOf(t) !== -1; });
      e.hidden = !ok; if (ok) n++;
    });
    chapters.forEach(function (c) {
      var any = !on || all('.entry', c).some(function (e) { return !e.hidden; });
      c.hidden = !any;
      all('.ch-intro, .unsure, .ch-src', c).forEach(function (x) { x.hidden = !!on; });
    });
    root.classList.toggle('finding', !!on);
    all('.front').forEach(function (x) { x.hidden = !!on; });
    found.textContent = !on ? '모두 ' + entries.length + '항목' : n ? n + '항목을 찾았습니다' : '맞는 항목이 없습니다. 낱말을 줄이거나 조건을 풀어 보세요.';
  }
  function clearFind() { if (!input) return; input.value = ''; chips.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); }); find(); }
  if (input) {
    var timer;
    input.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(find, 160); });
    chips.forEach(function (b) { b.addEventListener('click', function () { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); find(); }); });
    var q = /[?&]q=([^&#]*)/.exec(location.search);
    if (q) { try { input.value = decodeURIComponent(q[1].replace(/\+/g, ' ')); } catch (e) { input.value = q[1]; } find(); }
    // 띠의 「찾기」를 누르면 바로 입력할 수 있게 한다.
    all('a[href="#search"]').forEach(function (a) { a.addEventListener('click', function () { setTimeout(function () { input.focus({ preventScroll: true }); }, 0); }); });
  }

  // 옆 차례에서 지금 읽는 절 표시
  var links = {};
  all('.side .contents a').forEach(function (a) { links[a.getAttribute('href').replace(/^.*#|-top$/g, '')] = a; });
  if (window.IntersectionObserver && chapters.length > 1) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (x) {
        if (!x.isIntersecting) return;
        all('.side a.here').forEach(function (a) { a.classList.remove('here'); a.removeAttribute('aria-current'); });
        var a = links[x.target.id];
        if (a) { a.classList.add('here'); a.setAttribute('aria-current', 'true'); a.scrollIntoView({ block: 'nearest' }); }
      });
    }, { rootMargin: '-20% 0px -75% 0px' });
    chapters.forEach(function (c) { io.observe(c); });
  }
  if (location.hash) reveal();
})();
