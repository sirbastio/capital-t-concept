/* F · The Window Opens — Capital T Espresso & Eats (private concept draft)
   All on scroll: awning lifts (video) → shutter rolls up (code) → camera move (video)
   → pour (code) → pull back → the counter. Then the rest of the site, laid out along the counter. */
(() => {
  'use strict';

  const qs = new URLSearchParams(location.search);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STATIC = qs.has('static') || reduce;
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ───────── open / closed, Brisbane time (UTC+10, no DST) ───────── */
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // A Date whose UTC fields read as the Brisbane wall clock. ?now=YYYY-MM-DDTHH:MM overrides.
  function brisbaneNow() {
    const m = (qs.get('now') || '').match(/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/);
    if (m) return new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5]));
    return new Date(Date.now() + 10 * 3600 * 1000);
  }
  function hoursFor(d) {                               // [open, close] in minutes, or null
    const key = d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
    if (key >= 20261225 && key <= 20270103) return null;   // Christmas: closed 25 Dec – 3 Jan
    const dow = d.getUTCDay();
    if (dow === 0) return null;
    return dow === 6 ? [360, 720] : [360, 780];
  }
  const clock = (mins) => {
    const h = Math.floor(mins / 60), m = mins % 60;
    return `${h > 12 ? h - 12 : h}${m ? ':' + String(m).padStart(2, '0') : ''}${h >= 12 ? 'pm' : 'am'}`;
  };
  function status() {
    const now = brisbaneNow();
    const mins = now.getUTCHours() * 60 + now.getUTCMinutes();
    const today = hoursFor(now);
    if (today && mins >= today[0] && mins < today[1]) {
      return {
        open: true,
        bar: `Open till ${clock(today[1])}`,
        long: `Open now, till ${clock(today[1])}.`,
        paint: ['Drink coffee', 'you cowards.'], note: 'Thank you. :) xoxo',
      };
    }
    if (today && mins < today[0]) {
      return { open: false, bar: `Closed · opens ${clock(today[0])}`, long: `Closed right now. Opens ${clock(today[0])}.`,
        paint: ['Back at', `${clock(today[0])}.`], note: 'xoxo' };
    }
    for (let i = 1; i <= 21; i++) {
      const d = new Date(now.getTime() + i * 86400000);
      const h = hoursFor(d);
      if (!h) continue;
      const day = DAYS[d.getUTCDay()], at = clock(h[0]);
      if (i === 1) return { open: false, bar: `Closed · back ${at} tomorrow`, long: `Closed right now. Back ${at} tomorrow.`,
        paint: [`Back ${at}`, 'tomorrow.'], note: 'xoxo' };
      if (i <= 3) return { open: false, bar: `Closed · back ${at} ${day.slice(0, 3)}`, long: `Closed right now. Back ${at} ${day}.`,
        paint: [`Back ${at}`, `${day}.`], note: 'xoxo' };
      const date = `${day.slice(0, 3)} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
      return { open: false, bar: `Closed · back ${date}`, long: `Closed for a bit. Back ${at} ${date}.`,
        paint: ['Back', `${date}.`], note: 'xoxo' };
    }
    return { open: false, bar: 'Closed', long: 'Closed right now.', paint: ['Back', 'soon.'], note: 'xoxo' };
  }

  const st = status();
  root.classList.toggle('is-open', st.open);
  $$('[data-status-text]').forEach((el) => { el.textContent = st.bar; });
  $$('[data-status-long]').forEach((el) => { el.textContent = st.long; });
  $('[data-shutter-sr]').textContent = 'Drink coffee you cowards. Thank you. :) xoxo';

  /* ───────── the film: geometry ───────── */
  const FRAME = { w: 1440, h: 810 };
  // video/intro-<width>.mp4: 86 frames of the awning lifting, then 136 of the camera move, 24 a second, a keyframe every 8
  const SEQ = { a: 86, m: 136 }, FPS = 24;
  const SHUT = { x0: 805 / 2880, y0: 429 / 1620, x1: 2335 / 2880, y1: 1002 / 1620 };   // window opening in the frame
  const SLAT0 = 30.5 / 541, SLAT = 39.55 / 541;         // slat pitch measured on the shutter photo
  const MASTER = { w: 3504, h: 4672, cx: 1035, cy: 1371 };            // top-down photo; crema centre
  const CROP = { x: 430, y: 564, w: 2870, h: 1614 };    // the part of it the move's last frame shows
  // px of scroll per beat on a wide screen; narrow screens get shorter tracks (down to half), so a few thumb flicks do it
  const BEATS = { awning: 900, roll: 700, move: 2800, pour: 1000, pull: 800, hold: 260 };
  const TRACK = {}, AT = {};                            // this screen's tracks, and where each beat starts
  let TOTAL = 0;
  let PRE = 0;      // phones: px of page above the intro, so the scene can reach under the status bar at rest
  function tracks(vw) {
    const k = Math.min(1, Math.max(0.5, 0.5 + 0.5 * (vw - 390) / 1050));
    TOTAL = 0;
    for (const b of Object.keys(BEATS)) { TRACK[b] = Math.round(BEATS[b] * k); AT[b] = TOTAL; TOTAL += TRACK[b]; }
  }
  // where the mug's centre is across the frame, at eight even steps through the camera move
  const MUGX = [0.60, 0.613, 0.62, 0.553, 0.303, 0.224, 0.218, 0.211];
  const mugX = (t) => { const f = Math.min(1, Math.max(0, t)) * (MUGX.length - 1), i = Math.min(MUGX.length - 2, Math.floor(f)); return MUGX[i] + (MUGX[i + 1] - MUGX[i]) * (f - i); };
  const FIT = 0.83;                                     // the share of the frame's width the window and its open awning need
  const PLATE = { top: 1915 / 1721.25, h: 6140 / 1721.25 };   // images/front-tall.avif: the same shopfront, taller; where the frame sits in it
  // Phones (portrait) get their own video, video/intro-phone-780.mp4: the same frames re-framed for a 390x844 screen
  // (tools/bake-phone.py), so the picture is sharp. fw/fx/fy: where the 16:9 frame sits in it while the window opens.
  const PHONE = { w: 390, h: 844, fw: 1408 / 3, fx: -204 / 3, fy: 870 / 3 };

  const intro = $('[data-intro]'), stage = $('[data-stage]');
  const plate = $('[data-plate]'), film = $('[data-film]'), stillShut = $('[data-still-shut]'), stillOpen = $('[data-still-open]');
  const shutter = $('[data-shutter]'), curtain = $('[data-curtain]');
  const cam = $('[data-cam]'), camImg = $('.cam__img'), foam = $('[data-foam]'), milk = $('[data-milk]'), blob = $('[data-blob]');
  const disp = $('[data-disp]'), wobble = $('.foam__wobble');
  const proof = $('[data-proof]'), proofParts = [...$$('.proof__row'), $('.proof__by')];
  const hint = $('[data-hint]'), bar = $('.bar');

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  let G = null;                                          // layout, recomputed on resize
  const stackedMQ = window.matchMedia('(max-width: 899px), (max-aspect-ratio: 1/1)');
  // phones whose browser can hold the scene with scroll-driven CSS (see styles.css)
  const holdMQ = window.matchMedia(CSS.supports('animation-timeline: scroll()') ? '(max-width: 899px)' : 'not all');
  const EXT = 110;                                       // px of scene under each of Safari's bars
  function layout() {
    const vw = root.clientWidth, vh = window.innerHeight;
    tracks(vw);
    root.style.setProperty('--vh', vh + 'px');
    root.style.setProperty('--track', (STATIC ? 0 : TOTAL) + 'px');
    PRE = holdMQ.matches && !STATIC ? EXT : 0;
    root.style.setProperty('--pre', PRE + 'px');

    // Framing follows the screen's shape. Wide screens: the frame covers the stage, as a film does.
    // Narrower than the window needs: the frame shrinks until the whole window fits the width,
    // and a taller picture of the same shopfront (the plate) carries on above and below it.
    const cw = FRAME.w * Math.max(vw / FRAME.w, vh / FRAME.h), ch = cw * FRAME.h / FRAME.w;   // cover size
    const seen = vw / cw;                                // share of a covering frame's width that is on screen
    const fr = { w: Math.min(cw, vw / FIT) };
    fr.h = fr.w * FRAME.h / FRAME.w;
    const c0 = lerp(0.5, 0.56, clamp((0.88 - seen) / 0.05));          // drift toward the window's centre as the crop tightens
    fr.x = clamp(vw / 2 - c0 * fr.w, vw - fr.w, 0);
    fr.y = fr.h >= vh ? (vh - fr.h) / 2 : Math.min((vh - fr.h) * 0.5, 1.1 * fr.h);    // centred, within the plate
    let tall = fr.h < vh - 0.5;
    // Once the camera moves in, the frame grows back to cover and, on narrow screens, follows the mug.
    const follow = clamp((0.8 - seen) / 0.3);
    let coverAt = (t) => ({ w: cw, h: ch, y: (vh - ch) / 2, x: clamp(vw / 2 - lerp(0.5, mugX(t), follow) * cw, vw - cw, 0) });
    let last = coverAt(1), pic = fr, win = fr;           // pic: where the video sits; win: where its 16:9 frame is at the start
    let key = cw * (window.devicePixelRatio || 1) <= 1800 ? '1440' : '2560';
    if (vw / vh <= 0.62) {
      // phone, portrait: the baked video covers the screen; the same framing is already inside it
      // it also covers a strip above and below the screen: nothing is pinned on phones (see styles.css), so
      // Safari shows the page through its status and address bars, and there the scene carries on
      const ext = holdMQ.matches ? EXT : 0;
      root.style.setProperty('--ext', ext + 'px');
      const sp = Math.max(vw / PHONE.w, (vh + 2 * ext) / PHONE.h);
      pic = { w: PHONE.w * sp, h: PHONE.h * sp }; pic.x = (vw - pic.w) / 2; pic.y = (vh - pic.h) / 2;
      win = { x: pic.x + PHONE.fx * sp, y: pic.y + PHONE.fy * sp, w: PHONE.fw * sp, h: PHONE.fw * sp * FRAME.h / FRAME.w };
      const lw = PHONE.h * FRAME.w / FRAME.h;            // the frame at the end of the move: full height, centred on the mug
      last = { w: lw * sp, x: pic.x + clamp(PHONE.w / 2 - MUGX[MUGX.length - 1] * lw, PHONE.w - lw, 0) * sp, y: pic.y };
      coverAt = () => pic; tall = false; key = 'phone';
    }
    setFilm(key);

    for (const el of [film, stillShut, stillOpen]) {
      Object.assign(el.style, { left: pic.x + 'px', top: pic.y + 'px', width: pic.w + 'px', height: pic.h + 'px' });
    }
    root.classList.toggle('is-tall', tall);
    if (tall && !STATIC) {
      if (!plate.getAttribute('src')) plate.src = 'images/front-tall.avif';
      Object.assign(plate.style, { left: fr.x + 'px', top: fr.y - PLATE.top * fr.h + 'px', width: fr.w + 'px', height: PLATE.h * fr.h + 'px' });
    }

    const sw = (SHUT.x1 - SHUT.x0) * win.w, sh = (SHUT.y1 - SHUT.y0) * win.h;
    Object.assign(shutter.style, {
      left: win.x + SHUT.x0 * win.w + 'px', top: win.y + SHUT.y0 * win.h + 'px', width: sw + 'px', height: sh + 'px',
    });

    // The top-down photo, laid out at its close-up size so the latte art stays sharp;
    // pulling back scales it down to "endW" wide.
    const m0 = last.w / CROP.w;                          // screen px per photo px, close up
    const camW = MASTER.w * m0;
    // Pulled back, the mug and the jaffle sit under the bar with Tim's line below them. On wide screens the photo is
    // pinned to the left edge and reaches under the fold for the next section; on narrow ones it is kept small enough
    // for mug and jaffle to fit side by side, centred, and plain counter (a wood tile) carries on around it.
    const R = 0.128, NEED = 0.52, stacked = stackedMQ.matches;
    const endW = Math.min(1.29 * vw, Math.max(1.05 * vw, (vh + NEED * vw - 84) / (MASTER.h / MASTER.w - MASTER.cy / MASTER.w + R)));
    const offX = clamp((endW / vw - 1.05) / 0.24) * Math.max(0, 0.5304 * endW - 0.5 * vw);
    const short = vw > vh && vh < 480;                   // a phone on its side
    // stacked: the first card of the coffee section peeks up over the bottom of the stage once the intro is done
    const peek = stacked && !short ? Math.round(Math.min(170, vh * 0.2)) : 0;
    root.style.setProperty('--peek', peek + 'px');
    // px above the mug: under the bar on wide screens; on tall ones the group sits midway between the bar and the peek
    const TOP = short ? 64 : stacked ? Math.max(84, 56 + (vh - peek - 56 - 0.66 * endW) / 2) : Math.max(84, 0.4 * (vh - 0.49 * endW));
    const offY = stacked ? (MASTER.cy / MASTER.w - R) * endW - TOP : Math.max(0, (MASTER.cy / MASTER.w - R) * endW - TOP);
    cam.style.width = camW + 'px'; cam.style.height = MASTER.h * m0 + 'px';
    const end = { x: MASTER.cx * endW / MASTER.w - offX, y: MASTER.cy * endW / MASTER.w - offY };
    root.style.setProperty('--endw', endW + 'px');
    root.style.setProperty('--endoff', offY + 'px');
    root.style.setProperty('--endx', offX + 'px');
    root.style.setProperty('--mugx', end.x + 'px');
    root.style.setProperty('--mugy', end.y + 'px');
    // where the photo's edges would show in the end state, it fades into the wood tile
    root.classList.toggle('is-fill', stacked);
    const mh = endW * MASTER.h / MASTER.w, f2 = Math.min(1, (vh + offY) / mh);
    // the wood behind is the photo's own lower counter (and its mirror), laid at the photo's scale and place,
    // so photo and tile are the same pixels where they meet; above the photo, its mirrored top strip
    root.style.setProperty('--tile-y', (mh - offY - 2072 / MASTER.w * endW).toFixed(2) + 'px');
    root.style.setProperty('--top-y', (offY < 0 ? -offY - 850 / MASTER.w * endW : -9999).toFixed(2) + 'px');
    root.style.setProperty('--f0', (offY < 0 ? 14 / mh * 100 : 0).toFixed(3) + '%');
    root.style.setProperty('--f1', ((f2 - 120 / mh) * 100).toFixed(3) + '%');
    root.style.setProperty('--f2', (f2 * 100).toFixed(3) + '%');

    G = {
      vw, vh, fr: pic, m0, sh, tall, coverAt,
      k1: endW / camW,
      close: { x: last.x + (MASTER.cx - CROP.x) * m0, y: last.y + (MASTER.cy - CROP.y) * m0 },
      end,
    };
    framed = '';
    if (rollAnims.length) buildRoll();
  }

  /* ───────── the film: one video, scrubbed ───────── */
  // The source follows the screen: portrait phones get the baked portrait video; others the 16:9 one, at the size
  // the covering frame needs in device pixels. layout() calls setFilm() with the right key.
  const SOURCES = {
    phone: ['video/intro-phone-780.mp4', 'images/phone-closed.avif', 'images/phone-open.avif'],
    1440: ['video/intro-1440.mp4', 'images/front-closed-1440.avif', 'images/front-open-1440.avif'],
    2560: ['video/intro-2560.mp4', 'images/front-closed-2560.avif', 'images/front-open-2560.avif'],
  };
  let filmKey = '';
  let shown = -1, want = 0;
  let filmReady = false;            // once the video has shown a frame it keeps it while seeking
  // Latest seek wins: one seek at a time, and when it lands we go straight to wherever the scroll is by then.
  function seek(i) {
    want = i;
    if (film.readyState < 1 || film.seeking || shown === want) return;
    shown = want;
    film.currentTime = (want + 0.5) / FPS;
  }
  function loadFilm() {
    film.addEventListener('seeked', () => { if (shown !== want) seek(want); kick(); });
    film.addEventListener('loadedmetadata', () => { shown = -1; seek(want); });
    film.addEventListener('loadeddata', () => { filmReady = true; kick(); });
  }
  function setFilm(key) {
    if (STATIC || key === filmKey) return;
    filmKey = key; filmReady = false; shown = -1;
    const [url, shut, open] = SOURCES[key];
    stillShut.src = shut; stillOpen.src = open;
    const use = (src) => { if (filmKey === key) { film.src = src; film.load(); } };
    // fetch the whole file first so a seek never waits on the network, then play it from memory
    // (from disk there is nothing to wait for, and fetch is not allowed there)
    if (location.protocol === 'file:') { use(url); return; }
    fetch(url).then((r) => (r.ok ? r.blob() : Promise.reject(r.status)))
      .then((b) => use(URL.createObjectURL(b)))
      .catch(() => use(url));
  }

  /* ───────── the shutter ───────── */
  const slats = [];
  function buildShutter() {
    const face = document.createElement('div');
    face.className = 'slat__face';
    for (let i = 0, top = 0; top < 0.999; i++) {
      const h = Math.min(i === 0 ? SLAT0 : SLAT, 1 - top);
      const slat = document.createElement('div');
      slat.className = 'slat';
      slat.style.top = top * 100 + '%';
      slat.style.height = h * 100 + 0.08 + '%';          // hairline overlap, no seams
      const f = face.cloneNode(true);
      f.style.height = 100 / h + '%';
      f.style.top = -(top / h) * 100 + '%';
      const shade = document.createElement('div');
      shade.className = 'slat__shade';
      slat.append(f, shade);
      curtain.append(slat);
      slats.push({ el: slat, shade, top, h });
      top += h;
    }
  }

  // The roll-up is a set of paused animations that the scroll position scrubs:
  // the door takes up its slack (a small clunk), then the curtain runs up into the roll,
  // each slat travelling to the head and flattening against it as it turns over the drum.
  let rollAnims = [];
  const ROLL_MS = 1000;
  function buildRoll() {
    rollAnims.forEach((a) => a.cancel());
    rollAnims = [];
    const H = G.sh, opt = { duration: ROLL_MS, fill: 'both', easing: 'linear' };
    const c0 = 0.1;                                       // the clunk takes the first tenth
    rollAnims.push(curtain.animate(
      [{ transform: 'translateY(0)' }, { transform: 'translateY(3px)', offset: c0 * 0.55 },
        { transform: 'translateY(0)', offset: c0 }, { transform: 'translateY(0)' }], opt));
    slats.forEach(({ el, shade, top, h }) => {
      const span = 1 - c0, a = c0 + top * span, b = Math.min(1, c0 + (top + h) * span), y = -top * H;
      const kf = [{ offset: 0, transform: 'translateY(0px) scaleY(1)' }], sk = [{ offset: 0, opacity: 0 }];
      kf.push({ offset: c0, transform: 'translateY(0px) scaleY(1)' }); sk.push({ offset: c0, opacity: 0 });
      if (a > c0) { kf.push({ offset: a, transform: `translateY(${y}px) scaleY(1)` }); sk.push({ offset: a, opacity: 0 }); }
      kf.push({ offset: b, transform: `translateY(${y}px) scaleY(0.015)` }); sk.push({ offset: b, opacity: 0.7 });
      if (b < 1) { kf.push({ offset: 1, transform: `translateY(${y}px) scaleY(0.015)` }); sk.push({ offset: 1, opacity: 0.7 }); }
      rollAnims.push(el.animate(kf, opt), shade.animate(sk, opt));
    });
    rollAnims.forEach((a) => a.pause());
    rolled = -1;
  }
  let rolled = -1;
  function roll(t) {
    if (t === rolled) return;
    rolled = t;
    const ms = clamp(t) * ROLL_MS;
    rollAnims.forEach((a) => { a.currentTime = ms; });
    shutter.classList.toggle('is-moving', t > 0);
  }

  /* ───────── scroll → picture ───────── */
  let sy = 0;                        // smoothed scroll position
  // The counter photo is a big picture: decoded on demand it can take several frames to appear, and with the video
  // already hidden that gap showed the stage behind (a dark flash). So it is decoded up front, then kept painted
  // at 1% (unseeable) so its layer is ready, and the video is only taken away once the photo has been up a while.
  let camReady = false, camSince = 0;
  function warmCam() {
    const ok = () => { camReady = true; kick(); };
    const art = $('.foam__art');
    if (art && art.decode) art.decode().catch(() => {});
    if (camImg.decode) camImg.decode().then(ok, ok); else if (camImg.complete) ok(); else camImg.addEventListener('load', ok, { once: true });
  }
  let ticking = false;
  let framed = '', graded = '';
  const LIFT = 1.14;                 // how much brighter the counter photo and wood are than the film's last frame

  function render() {
    ticking = true;
    const y = STATIC ? TOTAL : Math.max(0, window.scrollY - PRE);
    // ease toward the scroll position so wheel steps don't stutter the picture
    sy += (y - sy) * (STATIC ? 1 : 0.2);
    if (Math.abs(y - sy) < 0.4) sy = y;

    const awT = clamp((sy - AT.awning) / TRACK.awning);
    const rollT = clamp((sy - AT.roll) / TRACK.roll);
    const moveT = clamp((sy - AT.move) / TRACK.move);
    const pourT = clamp((sy - AT.pour) / (TRACK.pour * 0.86));   // the last 14% is a held beat
    const pullT = clamp((sy - AT.pull) / TRACK.pull);

    const ai = awT * (SEQ.a - 1), mi = moveT * (SEQ.m - 1);
    const camIn = clamp((mi - (SEQ.m - 6)) / 5);         // the move's last frames cross-dissolve to the photo
    const now = performance.now();
    const camShow = STATIC ? 1 : Math.max(camIn, camReady ? 0.01 : 0);
    if (camShow > 0) { if (!camSince) camSince = now; } else camSince = 0;
    const camSolid = camIn >= 1 && camReady && now - camSince > 300;
    // arriving through the dissolve, the video (on the move's last frames, the same picture) waits under the photo
    const hold = camIn >= 1 && !camSolid && shown >= SEQ.a + SEQ.m - 12;
    const filmOn = camIn < 1 || hold;
    film.style.visibility = filmOn ? 'visible' : 'hidden';
    const playing = filmReady;                           // the video has a picture to show (stays true while seeking)

    // 1 · the awning, 2 · the shutter
    const inFront = rollT < 1;                           // still out on the footpath
    // the video stays on the awning's last frame until the open still has faded in over it (the shutter's first clunk)
    seek(rollT < 0.08 ? Math.round(ai) : SEQ.a + Math.round(mi));
    // sharp closed still, at rest only (and for as long as the video has nothing to show)
    const a0 = awT < 1 ? (playing ? 1 - clamp(ai / 2) : 1) : 0;
    stillShut.style.opacity = a0; stillShut.style.visibility = a0 > 0 ? 'visible' : 'hidden';
    // the open front waits behind the shutter, sharp, until the camera starts to move
    const a1 = awT >= 1 ? clamp(rollT / 0.08) * (playing ? 1 - clamp(mi / 2.5) : (moveT < 1 ? 1 : 0)) : 0;
    stillOpen.style.opacity = a1; stillOpen.style.visibility = a1 > 0 ? 'visible' : 'hidden';
    // the code shutter takes over from the video's own (identical) picture of it once the awning is up
    const door = awT >= 1 && inFront;
    shutter.style.display = door ? '' : 'none';
    if (door) roll(rollT);
    hint.classList.toggle('is-on', armed && sy < 6);

    // the frame eases from the window framing to cover over the first part of the move (wide screens: no change)
    const g = easeInOut(clamp(moveT / 0.3)), F0 = G.fr, FC = G.coverAt(moveT);
    const fw = lerp(F0.w, FC.w, g), fx = lerp(F0.x, FC.x, g), fy = lerp(F0.y, FC.y, g);
    const tf = `translate3d(${(fx - F0.x).toFixed(2)}px, ${(fy - F0.y).toFixed(2)}px, 0) scale(${(fw / F0.w).toFixed(5)})`;
    if (tf !== framed) {
      framed = tf;
      film.style.transform = stillOpen.style.transform = plate.style.transform = tf;
      if (G.tall) stage.style.setProperty('--fe', ((1 - g) * 3.5).toFixed(2) + '%');
    }
    plate.style.visibility = G.tall && g < 1 ? 'visible' : 'hidden';

    // 3 · over the counter: the photo, then the pull back
    cam.style.opacity = camShow;
    cam.style.visibility = camShow > 0 ? 'visible' : 'hidden';
    // the camera already eases back a touch while the milk goes in, then pulls back properly
    const e = 0.12 * easeInOut(clamp(pourT)) + 0.88 * easeInOut(pullT);
    const s = Math.pow(G.k1, e);
    const px = lerp(G.close.x, G.end.x, e), py = lerp(G.close.y, G.end.y, e);
    const tx = px - MASTER.cx * G.m0 * s, ty = py - MASTER.cy * G.m0 * s;
    cam.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${s.toFixed(5)})`;
    // the photo is graded a touch brighter than the film (a sunny counter): it takes over at the film's exposure,
    // then the light comes up as the camera pulls back
    const dim = STATIC ? 1 : lerp(1 / LIFT, 1, easeInOut(pullT));
    const grade = dim < 0.999 ? `brightness(${dim.toFixed(4)})` : '';
    if (grade !== graded) { graded = grade; cam.style.filter = grade; }

    // 4 · the pour
    const p = pourT;
    const on = p > 0.001, set = p > 0.999;
    foam.classList.toggle('is-on', on);
    foam.classList.toggle('is-set', set);
    if (on && !set) {
      // milk lands as a dot, spreads as a soft disc, and thins out as the latte art resolves
      const spread = easeOut(clamp(p / 0.8));
      blob.style.transform = `scale(${(0.05 + spread * 1.0).toFixed(4)})`;
      blob.style.opacity = (Math.min(1, p * 16) * (1 - easeInOut(clamp((p - 0.2) / 0.5)))).toFixed(3);
      milk.style.setProperty('--r', (easeOut(clamp((p - 0.12) / 0.74)) * 135).toFixed(2) + '%');
      const settle = easeInOut(clamp((p - 0.2) / 0.8));
      wobble.style.setProperty('--soft', ((1 - easeOut(clamp((p - 0.12) / 0.6))) * 7 * G.m0 / 0.725).toFixed(2) + 'px');
      disp.setAttribute('scale', ((1 - settle) * 36 * G.m0 / 0.725).toFixed(2));
      wobble.style.transform = `rotate(${((1 - settle) * -8).toFixed(2)}deg) scale(${(0.93 + 0.07 * settle).toFixed(4)})`;
    } else {
      wobble.style.transform = '';
      blob.style.opacity = 0;
    }

    // 5 · Tim's line arrives with the last part of the pull back: first row, second row, then the stars
    proof.classList.toggle('is-on', pullT > 0.55);
    proofParts.forEach((el, i) => {
      const t = easeOut(clamp((pullT - 0.6 - i * 0.06) / 0.25));
      el.style.opacity = t;
      el.style.transform = `translate3d(0, ${((1 - t) * (i === 2 ? 12 : 30)).toFixed(2)}px, 0)`;
    });

    bar.classList.toggle('is-past', y >= TOTAL - 4);

    if (sy === y && !hold) ticking = false; else requestAnimationFrame(render);
  }
  function kick() { if (!ticking) { ticking = true; requestAnimationFrame(render); } }
  let armed = false;                 // the hint waits for the first picture

  /* ───────── things arriving on the counter ─────────
     Nothing is hidden in the markup or the CSS defaults: a [data-r] piece only waits if it is below the fold
     when the page loads. One IntersectionObserver releases it; its root reaches far above the screen, so a
     piece counts as arrived once its top is 64px above the bottom of the screen, whether it scrolled in or
     was jumped past. */
  function arrivals() {
    const pieces = $$('[data-r]');
    if (STATIC || !pieces.length || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        en.target.classList.remove('r-wait');
        en.target.classList.add('r-in');
      });
    }, { rootMargin: '100000px 0px -64px 0px', threshold: 0 });
    const h = window.innerHeight;
    const below = pieces.map((el) => el.getBoundingClientRect().top > h);     // read all, then write
    pieces.forEach((el, i) => { if (below[i]) { el.classList.add('r-wait'); io.observe(el); } });
  }

  /* ───────── the hours card: today's row ───────── */
  function markToday() {
    const day = String(brisbaneNow().getUTCDay());
    $$('[data-days]').forEach((row) => row.classList.toggle('today', row.dataset.days.includes(day)));
  }

  /* ───────── the loyalty card: tap a slot to stamp the next one; six stamps and the 7th is on the house.
     State lives in memory only. ───────── */
  function loyaltyCard() {
    const card = $('[data-card]');
    if (!card) return;
    const slots = $$('.slot', card), reset = $('[data-card-reset]', card), say = $('[data-card-say]', card);
    let count = $$('.slot[aria-pressed="true"]', card).length;
    const move = (frames, ms) => { if (!reduce && card.animate) card.animate(frames, { duration: ms, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }); };
    const tell = (text) => { if (say) say.textContent = text; };
    const mark = () => slots.forEach((el, i) => el.classList.toggle('next', i === count));   // the orange outline sits on the next empty slot only
    function stamp() {
      if (count >= slots.length) return;
      card.classList.remove('r-in');                    // the arrival is long done; keeps it from ever replaying
      const hadFocus = card.contains(document.activeElement);
      const slot = slots[count];
      count++;
      const left = slots.length - count;
      slot.style.setProperty('--rot', (Math.random() * 28 - 14).toFixed(1) + 'deg');
      slot.setAttribute('aria-pressed', 'true');
      slot.classList.remove('hit');
      void slot.offsetWidth;                            // restarts the stamp animation
      slot.classList.add('hit');
      mark();
      // the card takes the knock of the stamp
      move([{ rotate: '0deg' }, { rotate: '-1.6deg', translate: '0 2px' }, { rotate: '1deg' }, { rotate: '0deg' }], 340);
      if (left > 0) {
        tell('Stamped. ' + left + ' to go.');
        if (hadFocus) slots[count].focus({ preventScroll: true });
        return;
      }
      tell('Free coffee! This one’s on us.');
      setTimeout(() => {
        card.classList.add('won');
        if (hadFocus && reset) reset.focus({ preventScroll: true });
        move([{ translate: '0 0' }, { translate: '0 -14px' }, { translate: '0 0' }, { translate: '0 -5px' }, { translate: '0 0' }], 720);
      }, 240);
    }
    slots.forEach((el) => el.addEventListener('click', stamp));
    if (reset) reset.addEventListener('click', () => {
      count = 0;
      card.classList.remove('won');
      slots.forEach((el) => { el.setAttribute('aria-pressed', 'false'); el.classList.remove('hit'); });
      mark();
      tell('New card. 6 stamps to go.');
      slots[0].focus({ preventScroll: true });
    });
    card.classList.add('live');
    mark();
  }

  /* ───────── go ───────── */
  root.classList.toggle('is-static', STATIC);
  buildShutter();
  layout();
  markToday();
  loyaltyCard();

  if (STATIC) {
    sy = TOTAL;
    render();
  } else {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    buildRoll();
    // start just past the strip above the intro, so the street already runs under the status bar
    if (PRE && window.scrollY < PRE) window.scrollTo(0, PRE);
    sy = Math.max(0, window.scrollY - PRE);
    loadFilm();
    warmCam();
    // the hint waits for the first picture
    const first = new Promise((r) => { stillShut.addEventListener('load', r, { once: true }); stillShut.addEventListener('error', r, { once: true }); });
    Promise.race([first, new Promise((r) => setTimeout(r, 3000))]).then(() => { armed = true; kick(); });
    render();
    window.addEventListener('scroll', kick, { passive: true });
    // past the intro (phones unpin the bar there, see styles.css)
    const past = () => {
      root.classList.toggle('is-beyond', window.scrollY > PRE + TOTAL);
      root.classList.toggle('is-gone', window.scrollY > PRE + TOTAL + window.innerHeight);
    };
    window.addEventListener('scroll', past, { passive: true }); past();
    // iOS will not show seeks on a video that has never played: play and pause it once on the first touch
    window.addEventListener('touchstart', () => {
      const p = film.play();
      if (p && p.then) p.then(() => { film.pause(); shown = -1; seek(want); }).catch(() => {});
    }, { once: true, passive: true });
  }

  arrivals();

  window.addEventListener('resize', () => { layout(); intro.dataset.total = TOTAL; kick(); });
  intro.dataset.total = TOTAL;      // read by the test scripts

  stackedMQ.addEventListener('change', () => { layout(); kick(); });

  $('[data-skip]').addEventListener('click', (ev) => {
    ev.preventDefault();
    window.scrollTo({ top: PRE + TOTAL, behavior: 'instant' });
    sy = TOTAL;
    kick();
  });
})();
