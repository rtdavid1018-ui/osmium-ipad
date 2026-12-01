/* OSMIUM 아이패드 전시: 오프라인 사본.
   파일을 고쳐서 다시 올릴 때는 VERSION 을 바꾸세요 (바뀐 버전을 아이패드가 새로 받아 저장함). */
const VERSION = 'osmium-ipad-2026-12-01-1959';
const VIDEO = 'osmium_main.mp4';
/* [경로, 바이트] : 자동 생성 목록 */
const FILES = [["icons/apple-touch-icon.png", 4149], ["icons/favicon-32.png", 794], ["icons/icon-192.png", 4048], ["icons/icon-512.png", 13712], ["icons/icon-maskable-512.png", 10512], ["index.html", 1039], ["kiosk.js", 14633], ["manifest.webmanifest", 625], ["osmium_main.mp4", 93348861], ["site/1.webp", 121344], ["site/2.webp", 136300], ["site/3.webp", 57618], ["site/4.webp", 27240], ["site/5.webp", 151406], ["site/6.webp", 192726], ["site/7.webp", 52332], ["site/8.webp", 187428], ["site/_next/static/bPChCYI79-s_KVj6VivMm/_buildManifest.js", 651], ["site/_next/static/bPChCYI79-s_KVj6VivMm/_ssgManifest.js", 108], ["site/_next/static/chunks/12eb88f9-2c6f622481068a63.js", 333501], ["site/_next/static/chunks/2c2406e2-4e3ed64d69842097.js", 173019], ["site/_next/static/chunks/307-19b28608def40697.js", 14285], ["site/_next/static/chunks/343-5b068b44fd741fb0.js", 8533], ["site/_next/static/chunks/507-a4f88bc0900fb086.js", 173874], ["site/_next/static/chunks/75.d7ec520d41c2d816.js", 739], ["site/_next/static/chunks/805-b906a1474581de8d.js", 20146], ["site/_next/static/chunks/846.1f8b92e409553fda.js", 5444], ["site/_next/static/chunks/8a1a4aef-b450d275ca614752.js", 362842], ["site/_next/static/chunks/969-94bd41917e17eedd.js", 25736], ["site/_next/static/chunks/a22f03c4-7705237404e83ccb.js", 148060], ["site/_next/static/chunks/app/layout-caf034fe49b60a6e.js", 8674], ["site/_next/static/chunks/app/page-28c6be26888c2b97.js", 1542796], ["site/_next/static/chunks/app/products/[slug]/page-e44575f201695c80.js", 5275], ["site/_next/static/chunks/app/products/page-5f6a337093fb16e5.js", 3455], ["site/_next/static/chunks/framework-efdbc449e95b97b8.js", 182716], ["site/_next/static/chunks/main-3c4eafd330eb7ef5.js", 131076], ["site/_next/static/chunks/main-app-1d953d82b23d33ba.js", 557], ["site/_next/static/chunks/pages/_app-9610c6a0c1819816.js", 913], ["site/_next/static/chunks/pages/_error-b514d0e552bbfde3.js", 5652], ["site/_next/static/chunks/polyfills-42372ed130431b0a.js", 112594], ["site/_next/static/chunks/webpack-d1d746634bf3df45.js", 3483], ["site/_next/static/css/ded07a20213b5c1f.css", 90002], ["site/_next/static/media/c735f8191a2e2463-s.p.otf", 24520], ["site/_next/static/media/e218e736f0496a67-s.p.otf", 25168], ["site/apple-icon.png", 2626], ["site/fonts/carbonplus-light.otf", 24520], ["site/fonts/carbonplus-regular.otf", 25168], ["site/footer-logo.png", 33738], ["site/icon-dark-32x32.png", 585], ["site/icon-light-32x32.png", 566], ["site/icon.svg", 1304], ["site/index.html", 221333], ["site/os-about-hero.jpg", 182982], ["site/os-about_01.jpg", 343312], ["site/os-deskmat-hero.jpg", 823816], ["site/os-deskmat-loop.jpg", 257670], ["site/os-deskmat-loop_02.jpg", 290554], ["site/os-footer-bg.jpg", 239681], ["site/os-home-brand_01.jpg", 160719], ["site/os-kb-65-02.jpg", 101994], ["site/os-kb-65_01.jpg", 115260], ["site/os-kb-65_02.jpg", 838612], ["site/os-kb-65_03.jpg", 95844], ["site/os-keyboard-detail_01.jpg", 136944], ["site/os-keyboard-detail_02.jpg", 82590], ["site/os-keyboard-hero.jpg", 1376312], ["site/os-keyboard-loop.png", 838612], ["site/os-mat_01.jpg", 257670], ["site/os-mat_02.jpg", 290554], ["site/os-wrist-support-hero.jpg", 360924], ["site/os-wrist-support-loop.jpg", 610409], ["site/os-wrs_01.jpg", 360924], ["site/osmium-angle.png", 147134], ["site/osmium-blue.png", 113495], ["site/osmium-exploded.png", 111525], ["site/osmium-logo.png", 19902], ["site/osmium-profile.png", 184060], ["site/osmium-robot.png", 112264], ["site/osmium-switch.png", 145133], ["site/osmium-top.png", 115260], ["site/osmium-wordmark.png", 4388], ["site/osmium-xray.png", 203569], ["site/placeholder-logo.png", 568], ["site/placeholder-logo.svg", 3208], ["site/placeholder-user.jpg", 1635], ["site/placeholder.jpg", 1064], ["site/placeholder.svg", 3253], ["site/products-deskmat.html", 217018], ["site/products-keyboard.html", 217668], ["site/products-wrist-support.html", 216244], ["site/products.html", 241836]];
const TOTAL = FILES.reduce((s, f) => s + f[1], 0);

async function tell(msg) {
  const all = await self.clients.matchAll({ includeUncontrolled: true, type: 'window' });
  all.forEach((c) => c.postMessage(msg));
}

/* 설치: 모든 파일을 내려받아 저장하면서 진행률을 화면에 알림 */
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    let done = 0, lastTold = 0;
    const progress = (n) => {
      done += n;
      const now = Date.now();
      if (now - lastTold > 400) { lastTold = now; tell({ osmiumCache: 'progress', percent: 100 * done / TOTAL }); }
    };
    async function save(path, size) {
      if (await cache.match(path)) { progress(size); return; }
      if (path === VIDEO) {          // 이전 버전에 저장된 영상이 있으면 다시 받지 않음 (영상은 바뀌지 않음)
        for (const k of await caches.keys()) {
          if (k === VERSION) continue;
          const old = await (await caches.open(k)).match(path);
          if (old) { await cache.put(path, old); progress(size); return; }
        }
      }
      const res = await fetch(new Request(path, { cache: 'reload' }));
      if (!res.ok || res.status !== 200) throw new Error(path + ' ' + res.status);
      if (res.body && res.body.tee && path === VIDEO) {
        const [a, b] = res.body.tee();
        const put = cache.put(path, new Response(a, { headers: res.headers }));
        const reader = b.getReader();
        let got = 0;
        for (;;) { const { done: end, value } = await reader.read(); if (end) break; got += value.byteLength; progress(value.byteLength); }
        await put;
        if (got < size) progress(size - got);
      } else {
        await cache.put(path, res);
        progress(size);
      }
    }
    try {
      const queue = FILES.slice().sort((x, y) => (x[0] === VIDEO) - (y[0] === VIDEO));
      let i = 0;
      const worker = async () => { while (i < queue.length) { const f = queue[i++]; await save(f[0], f[1]); } };
      await Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]);
    } catch (err) {
      await tell({ osmiumCache: 'error', message: String(err) });
      throw err;                      // 설치 실패: 다음에 앱을 열 때 처음부터 다시 시도
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k);
    // clients.claim() 을 하지 않음: 처음 설치할 때 인터넷으로 재생 중인 영상을 도중에 넘겨받으면
    // 영상 데이터가 인터넷·저장본에서 섞여 재생 오류가 난다. 저장본은 다음 페이지부터 쓴다.
    await tell({ osmiumCache: 'ready' });
  })());
});

/* 영상: Safari는 영상을 바이트 구간(Range)으로 요청하므로, 저장된 영상에서 요청한 구간만 잘라 줌(206).
   Blob.slice 를 써서 93MB 영상을 메모리에 통째로 복사하지 않음 */
let videoBlob = null;
async function clip(req) {
  if (!videoBlob) {
    const hit = await (await caches.open(VERSION)).match(VIDEO);
    if (!hit) return fetch(req);      // 아직 저장 전: 인터넷에서 그대로
    videoBlob = await hit.blob();
  }
  const blob = videoBlob, size = blob.size, type = 'video/mp4';
  const m = /^bytes=(\d*)-(\d*)$/.exec((req.headers.get('range') || '').trim());
  if (!m) return new Response(blob, { headers: { 'Content-Type': type, 'Content-Length': String(size), 'Accept-Ranges': 'bytes' } });
  let start, end;
  if (m[1] === '') { start = Math.max(0, size - Number(m[2] || 0)); end = size - 1; }
  else { start = Number(m[1]); end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1); }
  if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
  return new Response(blob.slice(start, end + 1), { status: 206, statusText: 'Partial Content', headers: {
    'Content-Type': type, 'Content-Length': String(end - start + 1),
    'Content-Range': 'bytes ' + start + '-' + end + '/' + size, 'Accept-Ranges': 'bytes' } });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.endsWith('/' + VIDEO)) { e.respondWith(clip(req)); return; }
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    let hit = await cache.match(req, { ignoreSearch: true });
    if (!hit) {   // 파일 이름에 [ ] 가 있으면 요청은 %5B %5D 로 오고 저장 이름은 [ ] 라서 한 번 더 찾음
      let plain = url.pathname;
      try { plain = decodeURI(url.pathname); } catch (err) {}
      if (plain !== url.pathname) hit = await cache.match(url.origin + plain, { ignoreSearch: true });
    }
    if (!hit && url.pathname.endsWith('/')) hit = await cache.match(new URL('index.html', url).href);
    if (hit) return hit;
    try {
      return await fetch(req);
    } catch (err) {
      if (req.mode === 'navigate') {   // 저장 안 된 페이지: 사이트 안이면 사이트 홈, 아니면 전시 첫 화면
        const home = await cache.match(url.pathname.includes('/site/') ? 'site/index.html' : 'index.html');
        if (home) return home;
      }
      return Response.error();
    }
  })());
});
