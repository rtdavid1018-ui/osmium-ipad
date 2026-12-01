/* OSMIUM 아이패드 전시: 영상 ↔ 웹사이트 전환 (사이트 각 페이지에 얹혀 동작).
   웹사이트는 아이프레임 없이 그대로 최상위 페이지로 뜬다 → 손가락 스크롤이 아이패드 기본 스크롤로 매끄럽게 처리됨.
   지금 상태(영상/사이트)는 sessionStorage 에 적어 두어 페이지를 옮겨도 이어진다.

   ===== 설정 ===== */
var IDLE_SECONDS   = 30;        // 웹사이트에서 이 시간(초) 동안 아무 터치가 없으면 영상으로
var FADE_MS        = 1500;      // 영상 ↔ 웹사이트 전환 페이드(밀리초)
var VIDEO_FIT      = 'contain'; // 'contain': 잘림 없이 위아래 검은 여백 / 'cover': 꽉 채우고 좌우를 잘라냄
var SOUND_DEFAULT  = true;      // 소리 켜짐(true) / 꺼짐(false). 버튼으로 바꾸면 그 상태가 기억됨
var SHOW_SOUND_BTN = true;      // false: 소리 버튼 숨김
var SHOW_PLAY_BTN  = true;      // 웹사이트 우측 상단 "영상 보기(▶)" 버튼
var SHOW_HINT      = false;     // true: 영상 위에 "TOUCH TO EXPLORE" 표시
var HINT_TEXT      = 'TOUCH TO EXPLORE';
/* ================ */

(function () {
  var root = document.documentElement;
  var K = 'osmiumKiosk.mode';
  function getMode() { try { return sessionStorage.getItem(K) || 'video'; } catch (e) { return 'video'; } }
  function saveMode(m) { try { sessionStorage.setItem(K, m); } catch (e) {} }

  var attract = document.getElementById('k-attract');
  var reel = document.getElementById('k-reel');
  var soundBtn = document.getElementById('k-sound');
  var playBtn = document.getElementById('k-play');
  var statusEl = document.getElementById('k-status');
  if (!attract || !reel) return;

  root.style.setProperty('--k-fade', FADE_MS + 'ms');
  root.style.setProperty('--k-fit', VIDEO_FIT);
  if (!SHOW_SOUND_BTN) soundBtn.style.display = 'none';
  if (!SHOW_PLAY_BTN) playBtn.style.display = 'none';
  if (SHOW_HINT) { var h = document.createElement('div'); h.id = 'k-hint'; h.textContent = HINT_TEXT; attract.appendChild(h); }

  var page = (decodeURIComponent(location.pathname.split('/').pop()) || 'index.html');
  var isHome = page === 'index.html';
  var mode = getMode();          // 'video' | 'site' | 'enter'
  var fresh = true;              // 이 페이지가 손대지 않은 첫 화면 상태인지 (아니면 터치 시 홈으로 새로 연다)
  var manualAt = 0;              // ▶ 버튼으로 영상을 튼 시각
  var lastActivity = Date.now();
  var fadeTimer = null;

  function setView(v) {          // 화면 표시 상태: 'video' | 'fadein' | 'fadeout' | 'none'
    root.setAttribute('data-kiosk', v === 'none' ? 'site' : v === 'video' ? 'video' : v);
  }

  /* ---------- 소리 (아이패드 Safari 규칙은 index 설명과 같음) ---------- */
  var VOLUME_OK = (function () {
    try { var a = document.createElement('audio'); a.volume = 0.5; return Math.abs(a.volume - 0.5) < 0.01; } catch (e) { return false; }
  })();
  var soundOn = SOUND_DEFAULT;
  try { var sv = localStorage.getItem('osmiumSound'); if (sv === 'on') soundOn = true; if (sv === 'off') soundOn = false; } catch (e) {}
  var audioBlocked = false, unlocked = false, volumeAnim = null;

  function updateSoundBtn() {
    var muted = !soundOn || audioBlocked;
    soundBtn.classList.toggle('k-muted', muted);
    soundBtn.setAttribute('aria-label', muted ? '소리 켜기' : '소리 끄기');
  }
  function fadeVolume(to, ms) {
    clearInterval(volumeAnim);
    if (!VOLUME_OK) return;
    var from = reel.volume, start = Date.now();
    volumeAnim = setInterval(function () {
      var t = Math.min(1, (Date.now() - start) / ms);
      reel.volume = from + (to - from) * t;
      if (t >= 1) clearInterval(volumeAnim);
    }, 30);
  }
  function playReel() {
    reel.preload = 'auto';
    reel.muted = !soundOn;
    var p = reel.play();
    if (p && p.then) p.then(function () {
      if (soundOn && !reel.muted && audioBlocked) { audioBlocked = false; updateSoundBtn(); }
    }, function (err) {
      if (mode !== 'video' || !err || err.name !== 'NotAllowedError') return;
      audioBlocked = soundOn; updateSoundBtn();
      reel.muted = true; reel.play().catch(function () {});
    });
  }
  // 손을 뗄 때(touchend/click) = Safari 가 소리 재생을 허락하는 시점. 이 페이지에서 한 번이면 충분
  function unlockMedia() {
    if (unlocked) return;
    unlocked = true;
    if (mode === 'video') {
      reel.muted = !soundOn;
      reel.play().then(function () { audioBlocked = false; updateSoundBtn(); }, function () {});
    } else {
      reel.muted = true;
      reel.play().then(function () { if (mode !== 'video') reel.pause(); }, function () {});
      if (audioBlocked) { audioBlocked = false; updateSoundBtn(); }
    }
  }
  function setSound(on) {
    soundOn = on; audioBlocked = false; unlocked = true;
    try { localStorage.setItem('osmiumSound', on ? 'on' : 'off'); } catch (e) {}
    if (mode === 'video') { clearInterval(volumeAnim); if (VOLUME_OK) reel.volume = 1; reel.muted = !on; reel.play().catch(function () {}); }
    updateSoundBtn();
  }
  soundBtn.addEventListener('click', function (e) { e.stopPropagation(); setSound(!soundOn || audioBlocked); lastActivity = Date.now(); });

  /* ---------- 전환 ---------- */
  function showVideo(manual) {
    if (mode === 'video') return;
    mode = 'video'; saveMode('video');
    fresh = false;                                   // 사이트를 본 뒤이므로 다음 터치 땐 홈을 새로 연다
    manualAt = manual ? Date.now() : 0;
    try { var a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); } catch (e) {}  // 화면 키보드 내림
    clearTimeout(fadeTimer);
    reel.currentTime = 0;
    if (VOLUME_OK) reel.volume = 0;
    playReel();
    fadeVolume(1, FADE_MS);
    setView('fadein');                               // display:block, opacity 0
    void attract.offsetWidth;
    requestAnimationFrame(function () { setView('video'); });   // 서서히 나타남
  }

  function hideVideoInPlace() {
    mode = 'site'; saveMode('site');
    lastActivity = Date.now();
    if (!VOLUME_OK) reel.muted = true;
    fadeVolume(0, FADE_MS);
    setView('fadeout');                              // 서서히 사라짐, 터치는 바로 사이트로 통과
    clearTimeout(fadeTimer);
    fadeTimer = setTimeout(function () {
      if (mode !== 'site') return;
      reel.pause();
      setView('none');                               // display:none → 스크롤에 전혀 관여하지 않음
    }, FADE_MS + 50);
  }

  function leaveVideo() {
    if (mode !== 'video') return;
    var manualRecent = manualAt && Date.now() - manualAt < IDLE_SECONDS * 1000;
    if ((fresh && isHome && window.scrollY < 2) || manualRecent) { hideVideoInPlace(); return; }
    // 이전 관람객이 보던 페이지 → 홈을 새로 열고, 검은 화면에서 서서히 홈이 나타나게
    saveMode('enter');
    reel.pause();
    location.replace('index.html');
  }

  // 영상 화면 터치 → 웹사이트 (이 리스너는 영상 화면에만 걸리고, 영상이 꺼지면 display:none 이라 스크롤과 무관)
  ['touchstart', 'pointerdown', 'wheel'].forEach(function (t) {
    attract.addEventListener(t, function (e) {
      if (mode !== 'video') return;
      if (e.cancelable) e.preventDefault();
      leaveVideo();
    }, { passive: false });
  });
  playBtn.addEventListener('click', function (e) { e.stopPropagation(); showVideo(true); });

  // 사이트에서의 활동 기록: 전부 passive (스크롤을 절대 기다리게 하지 않음)
  function activity() { lastActivity = Date.now(); }
  ['touchstart', 'touchmove', 'pointerdown', 'scroll', 'wheel', 'keydown', 'input'].forEach(function (t) {
    window.addEventListener(t, activity, { capture: true, passive: true });
  });
  ['touchend', 'click'].forEach(function (t) { document.addEventListener(t, unlockMedia, { capture: true, passive: true }); });
  window.addEventListener('keydown', function (e) {
    if (e.key === 'm' || e.key === 'M' || e.key === 'ㅡ') { setSound(!soundOn || audioBlocked); return; }
    if (mode === 'video') { e.preventDefault(); leaveVideo(); }
  });
  setInterval(function () {
    if (mode === 'site' && Date.now() - lastActivity > IDLE_SECONDS * 1000) showVideo(false);
    if (mode === 'site') updatePlayBtnColor();
  }, 500);

  // 영상이 예기치 않게 멈추면 다시 재생, 오류 시 다시 불러오기
  reel.addEventListener('pause', function () {
    setTimeout(function () { if (mode === 'video' && reel.paused && document.visibilityState === 'visible') playReel(); }, 300);
  });
  reel.addEventListener('error', function () { setTimeout(function () { reel.load(); if (mode === 'video') playReel(); }, 2000); });

  // ▶ 버튼 색: 머리글이 어두우면(홈 첫 화면) 흰색, 밝으면 검은색
  function updatePlayBtnColor() {
    var hdr = document.querySelector('header');
    playBtn.classList.toggle('k-on-light', !(hdr && hdr.getAttribute('data-theme') === 'ink'));
  }

  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  /* ---------- 화면 꺼짐 방지 ---------- */
  var wakeLock = null;
  function keepAwake() {
    if (wakeLock || document.visibilityState !== 'visible' || !navigator.wakeLock) return;
    navigator.wakeLock.request('screen').then(function (l) { wakeLock = l; l.addEventListener('release', function () { wakeLock = null; }); }, function () {});
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') { keepAwake(); if (mode === 'video') playReel(); }
  });
  document.addEventListener('touchend', keepAwake, { capture: true, passive: true });

  /* ---------- 오프라인 저장 (PWA) ---------- */
  var statusTimer = null;
  function showStatus(text, isError, hideAfter) {
    clearTimeout(statusTimer);
    statusEl.textContent = text;
    statusEl.classList.toggle('k-error', !!isError);
    statusEl.classList.add('k-show');
    if (hideAfter) statusTimer = setTimeout(function () { statusEl.classList.remove('k-show'); }, hideAfter);
  }
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.addEventListener('message', function (e) {
      var d = e.data || {};
      if (d.osmiumCache === 'progress') showStatus('오프라인 저장 중 ' + Math.floor(d.percent) + '% · 끝날 때까지 이 화면을 켜 두세요');
      else if (d.osmiumCache === 'ready') showStatus('오프라인 저장 완료 · 이제 인터넷 없이도 열립니다', false, 5000);
      else if (d.osmiumCache === 'error') showStatus('오프라인 저장 실패 · 와이파이를 확인하고 앱을 완전히 닫았다가 다시 여세요', true);
    });
    navigator.serviceWorker.register('../sw.js', { scope: '../' }).catch(function () {});
  }

  /* ---------- 시작 ---------- */
  window.osmiumKiosk = { showVideo: showVideo, leaveVideo: leaveVideo,
    get mode() { return mode; }, get fresh() { return fresh; }, set idle(s) { IDLE_SECONDS = s; },
    get state() { return { mode: mode, muted: reel.muted, paused: reel.paused, blocked: audioBlocked, unlocked: unlocked, volOk: VOLUME_OK, t: reel.currentTime, w: reel.videoWidth }; } };
  updateSoundBtn();
  keepAwake();
  if (mode === 'enter') {                            // 홈을 새로 연 직후: 검은 화면 → 서서히 홈
    mode = 'site'; saveMode('site');
    setView('enter');
    void attract.offsetWidth;
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      setView('fadeout');
      fadeTimer = setTimeout(function () { if (mode === 'site') setView('none'); }, FADE_MS + 50);
    }); });
  } else if (mode === 'site') {
    setView('none');
  } else {
    setView('video');
    playReel();
  }
  updatePlayBtnColor();
})();
