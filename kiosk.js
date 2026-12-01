/* OSMIUM 아이패드 전시: 영상 ↔ 웹사이트 전환 (사이트 각 페이지에 얹혀 동작).
   웹사이트는 아이프레임 없이 그대로 최상위 페이지로 뜬다 → 손가락 스크롤이 아이패드 기본 스크롤로 매끄럽게 처리됨.
   지금 상태(영상/사이트)는 sessionStorage 에 적어 두어 페이지를 옮겨도 이어진다.

   ===== 설정 ===== */
var IDLE_SECONDS   = 30;        // 누가 웹사이트를 만졌다면: 마지막으로 만진 뒤 이 시간(초)이 지나면 영상 1회 재생
var SITE_SECONDS   = 60;        // 영상이 끝나고 나온 웹사이트를 아무도 안 만지면: 이 시간(초) 뒤 영상 1회 재생
var FADE_MS        = 1500;      // 영상 ↔ 웹사이트 전환 페이드(밀리초)
var VIDEO_FIT      = 'contain'; // 'contain': 잘림 없이 위아래 검은 여백 / 'cover': 꽉 채우고 좌우를 잘라냄
var SOUND          = true;      // 영상 소리 (false: 항상 무음). 소리 버튼은 없음
var SHOW_PLAY_BTN  = true;      // 웹사이트 우측 상단 "영상 보기(▶)" 버튼
var SHOW_HINT      = false;     // true: 영상 위에 "TOUCH TO EXPLORE" 표시
var HINT_TEXT      = 'TOUCH TO EXPLORE';
/* ================ */

(function () {
  var root = document.documentElement;
  var K = 'osmiumKiosk.mode', KT = 'osmiumKiosk.touched';
  function getMode() { try { return sessionStorage.getItem(K) || 'video'; } catch (e) { return 'video'; } }
  function saveMode(m) { try { sessionStorage.setItem(K, m); } catch (e) {} }
  function getTouched() { try { return sessionStorage.getItem(KT) === '1'; } catch (e) { return false; } }
  function saveTouched(v) { try { sessionStorage.setItem(KT, v ? '1' : '0'); } catch (e) {} }

  var attract = document.getElementById('k-attract');
  var reel = document.getElementById('k-reel');
  var playBtn = document.getElementById('k-play');
  var statusEl = document.getElementById('k-status');
  if (!attract || !reel) return;

  root.style.setProperty('--k-fade', FADE_MS + 'ms');
  root.style.setProperty('--k-fit', VIDEO_FIT);
  if (!SHOW_PLAY_BTN) playBtn.style.display = 'none';
  if (SHOW_HINT) { var h = document.createElement('div'); h.id = 'k-hint'; h.textContent = HINT_TEXT; attract.appendChild(h); }

  var page = (decodeURIComponent(location.pathname.split('/').pop()) || 'index.html');
  var isHome = page === 'index.html';
  var mode = getMode();          // 'video' | 'site' | 'enter'
  var fresh = true;              // 이 페이지가 손대지 않은 첫 화면 상태인지 (아니면 터치 시 홈으로 새로 연다)
  var manual = false;            // 지금 영상이 ▶ 버튼으로 튼 것인지
  var lastActivity = Date.now();
  var revealAt = Date.now();     // 웹사이트가 나온 시각
  var touched = getTouched();    // 웹사이트가 나온 뒤 누가 만졌는지 (페이지를 옮겨도 이어짐)
  reel.loop = false;             // 영상은 한 번만 재생하고 끝나면 웹사이트로
  var fadeTimer = null;

  function setView(v) {          // 화면 표시 상태: 'video' | 'fadein' | 'fadeout' | 'none'
    root.setAttribute('data-kiosk', v === 'none' ? 'site' : v === 'video' ? 'video' : v);
  }

  /* ---------- 소리 ----------
     아이패드 Safari 규칙: 소리 있는 영상은 "이 페이지에서 사람이 화면을 터치한 순간"에 한 번 재생해 둔 영상만
     나중에 혼자 소리 내며 재생할 수 있다. 페이지를 새로 열면 이 허락은 사라진다.
     그래서 ① 터치할 때마다(아직 허락 전이면) 영상을 아주 잠깐 재생→정지해 허락을 받아 두고
           ② 영상을 끝낼 때 무음(muted)으로 바꾸지 않으며(다시 켤 때 막힐 수 있음)
           ③ 아무도 없을 때(영상이 끝까지 재생됐을 때)는 페이지를 새로 열지 않는다.
     허락 전이라 무음으로 재생 중이면, 영상 위 첫 터치는 소리를 켜고(영상은 계속) 다음 터치부터 웹사이트로. */
  var VOLUME_OK = (function () {   // 아이패드는 volume 을 못 바꿈 → 페이드 없이 바로 멈춤
    try { var a = document.createElement('audio'); a.volume = 0.5; return Math.abs(a.volume - 0.5) < 0.01; } catch (e) { return false; }
  })();
  var audioBlocked = false;        // 소리 허락 전이라 무음으로 재생 중
  var blessed = false;             // 이 페이지에서 터치로 소리 허락을 받아 둠
  var soundTapAt = 0;              // 이번 영상에서 "소리 켜기 터치"를 한 시각
  var volumeAnim = null;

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
    reel.muted = !SOUND;
    var p = reel.play();
    if (p && p.then) p.then(function () {
      if (!reel.muted) { audioBlocked = false; blessed = true; }
    }, function (err) {
      if (mode !== 'video' || !err || err.name !== 'NotAllowedError' || reel.muted) return;
      audioBlocked = true; blessed = false;      // 소리 허락 전 → 일단 무음으로 재생
      reel.muted = true; reel.play().catch(function () {});
    });
  }
  // 손을 뗄 때(touchend/click) = Safari 가 소리 재생을 허락하는 순간
  function onGesture() {
    if (!SOUND) return;
    if (mode === 'video') {
      if (reel.muted || audioBlocked) {
        reel.muted = false;
        reel.play().then(function () { audioBlocked = false; blessed = true; }, function () {});
      }
      return;
    }
    // 웹사이트 화면: 영상이 완전히 숨은 상태일 때 잠깐 재생→정지로 허락만 받아 둠 (소리·화면 변화 없음)
    if (blessed || !reel.paused || root.getAttribute('data-kiosk') !== 'site') return;
    blessed = true;
    reel.muted = false;
    var p = reel.play();
    reel.pause();
    if (p && p.catch) p.catch(function () {});
  }

  /* ---------- 전환 ---------- */
  function showVideo(isManual) {
    if (mode === 'video') return;
    mode = 'video'; saveMode('video');
    // 누가 만졌던 페이지면 다음 터치 땐 홈을 새로 연다 (아무도 안 만진 홈이면 그 자리에서 영상만 걷힘)
    fresh = fresh && !touched && isHome && window.scrollY < 2;
    manual = !!isManual;
    try { var a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); } catch (e) {}  // 화면 키보드 내림
    clearTimeout(fadeTimer);
    if (reel.error) reloadReel();                    // 전에 오류가 났던 영상이면 새로 불러옴
    soundTapAt = 0;
    reel.currentTime = 0;
    lastProgress = Date.now();
    if (VOLUME_OK) reel.volume = 0;
    playReel();
    fadeVolume(1, FADE_MS);
    setView('fadein');                               // display:block, opacity 0
    void attract.offsetWidth;
    requestAnimationFrame(function () { setView('video'); });   // 서서히 나타남
  }

  function hideVideoInPlace(byTouch) {
    mode = 'site'; saveMode('site');
    revealAt = Date.now();
    if (VOLUME_OK) fadeVolume(0, FADE_MS);
    else if (byTouch) reel.pause();                  // 아이패드: 소리를 줄일 수 없으니 바로 멈춤 (무음 전환은 안 함)
    setView('fadeout');                              // 서서히 사라짐, 터치는 바로 사이트로 통과
    clearTimeout(fadeTimer);
    fadeTimer = setTimeout(function () {
      if (mode !== 'site') return;
      reel.pause();
      setView('none');                               // display:none → 스크롤에 전혀 관여하지 않음
    }, FADE_MS + 50);
  }

  // byTouch: 영상 도중 화면을 터치함 / 아니면 영상이 끝까지 재생됨
  function leaveVideo(byTouch) {
    if (mode !== 'video') return;
    touched = !!byTouch || manual;               // 사람이 있었는지 (▶ 버튼을 누른 사람 포함)
    saveTouched(touched);
    lastActivity = Date.now();
    if ((fresh && isHome && window.scrollY < 2) || manual) { manual = false; hideVideoInPlace(byTouch); return; }
    if (!byTouch) {
      // 영상이 끝까지 재생됨 = 주변에 사람 없음. 페이지를 새로 열면 다음 영상 소리가 막히므로
      // 그 자리에서 페이지 맨 위로 올리고 웹사이트를 보여 줌
      try { var a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); } catch (e) {}
      try { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); } catch (e) { window.scrollTo(0, 0); }
      fresh = isHome;
      hideVideoInPlace(false);
      return;
    }
    // 영상 도중 터치 + 이전 관람객이 보던 페이지 → 홈을 새로 열고, 검은 화면에서 서서히 홈이 나타나게
    mode = 'leaving';                            // 같은 터치의 pointerdown·touchstart 가 두 번 부르지 않게
    saveMode('enter');
    reel.pause();
    location.replace('index.html');
  }
  reel.addEventListener('ended', function () { if (mode === 'video') leaveVideo(false); });

  // 영상 화면 터치 → 웹사이트 (이 리스너는 영상 화면에만 걸리고, 영상이 꺼지면 display:none 이라 스크롤과 무관)
  ['touchstart', 'pointerdown', 'wheel'].forEach(function (t) {
    attract.addEventListener(t, function (e) {
      if (mode !== 'video') return;
      if (e.cancelable) e.preventDefault();
      // 소리 허락 전(무음 재생 중)이면 첫 터치는 소리 켜기 (손을 뗄 때 onGesture 가 켬)
      if (SOUND && audioBlocked && t !== 'wheel') {
        var now = Date.now();
        if (!soundTapAt) soundTapAt = now;
        if (now - soundTapAt < 500) return;      // 같은 첫 터치(pointerdown·touchstart 둘 다 옴)
      }
      leaveVideo(true);
    }, { passive: false });
  });
  playBtn.addEventListener('click', function (e) { e.stopPropagation(); showVideo(true); });

  // 사이트에서의 활동 기록: 전부 passive (스크롤을 절대 기다리게 하지 않음)
  function activity() {
    lastActivity = Date.now();
    if (mode === 'site' && !touched) { touched = true; saveTouched(true); }
  }
  ['touchstart', 'touchmove', 'pointerdown', 'wheel', 'keydown', 'input'].forEach(function (t) {
    window.addEventListener(t, activity, { capture: true, passive: true });
  });
  // 스크롤 자체는 "사람이 만짐"으로 치지 않음 (페이지가 스스로 움직이는 경우가 있어서). 관성 스크롤 중엔 시간만 연장
  window.addEventListener('scroll', function () { if (mode === 'site' && touched) lastActivity = Date.now(); }, { passive: true });
  ['touchend', 'click'].forEach(function (t) { document.addEventListener(t, onGesture, { capture: true, passive: true }); });
  window.addEventListener('keydown', function (e) {
    if (mode === 'video') { e.preventDefault(); leaveVideo(true); }
  });
  setInterval(function () {
    if (mode === 'site') {
      // 만지는 사람이 있으면 마지막 터치 뒤 30초, 아무도 안 만졌으면 웹사이트가 나온 뒤 1분
      var quiet = Date.now() - Math.max(lastActivity, revealAt);
      if (quiet > (touched ? IDLE_SECONDS : SITE_SECONDS) * 1000) showVideo(false);
    }
    if (mode === 'site') updatePlayBtnColor();
  }, 500);

  // 영상이 예기치 않게 멈추면 다시 재생, 오류 시 다시 불러오기
  reel.addEventListener('pause', function () {
    setTimeout(function () { if (mode === 'video' && reel.paused && !reel.ended && document.visibilityState === 'visible') playReel(); }, 300);
  });
  // 재생 오류·멈춤 복구: 새로 불러와 다시 시도, 두 번 실패하면 검은 화면에 갇히지 않게 웹사이트로
  var VIDEO_SRC = '../osmium_main.mp4', retries = 0, lastT = -1, lastProgress = Date.now();
  function reloadReel() { reel.src = VIDEO_SRC + '?r=' + Date.now(); reel.load(); }
  function recover() {
    if (mode !== 'video') return;
    if (++retries > 2) { retries = 0; leaveVideo(false); return; }
    reloadReel(); playReel();
    lastProgress = Date.now();
  }
  reel.addEventListener('error', function () { setTimeout(recover, 1000); });
  reel.addEventListener('playing', function () { retries = 0; });
  setInterval(function () {
    if (mode !== 'video' || document.visibilityState !== 'visible' || reel.ended) { lastProgress = Date.now(); return; }
    if (reel.currentTime !== lastT) { lastT = reel.currentTime; lastProgress = Date.now(); return; }
    if (Date.now() - lastProgress > 8000) recover();     // 8초 넘게 영상이 안 움직이면
  }, 1000);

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
    get mode() { return mode; }, get fresh() { return fresh; }, get touched() { return touched; },
    set idle(s) { IDLE_SECONDS = s; }, set siteIdle(s) { SITE_SECONDS = s; },
    get state() { return { mode: mode, muted: reel.muted, paused: reel.paused, blocked: audioBlocked, blessed: blessed, volOk: VOLUME_OK, t: reel.currentTime, w: reel.videoWidth }; } };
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
