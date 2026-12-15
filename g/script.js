// Live open/closed status, Brisbane time (UTC+10, no daylight saving).
(function () {
  var el = document.querySelector('[data-status]');
  if (!el) return;
  var text = el.querySelector('[data-status-text]');
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var HOURS = { 1: [6, 13], 2: [6, 13], 3: [6, 13], 4: [6, 13], 5: [6, 13], 6: [6, 12] }; // Sun closed

  // "Brisbane clock" as a Date whose UTC fields read as Brisbane local time.
  function brisbaneNow() {
    var m = /[?&]now=(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(location.search);
    if (m) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]));
    return new Date(Date.now() + 10 * 3600 * 1000);
  }
  function ymd(d) { return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); }
  function onBreak(d) { var k = ymd(d); return k >= 20261225 && k <= 20270103; } // Christmas 2026
  function hoursFor(d) { return onBreak(d) ? null : HOURS[d.getUTCDay()] || null; }
  function clock(h) { return (h > 12 ? h - 12 : h) + (h >= 12 ? 'pm' : 'am'); }

  function render() {
    var now = brisbaneNow();
    var h = now.getUTCHours() + now.getUTCMinutes() / 60;
    var today = hoursFor(now);
    var open = !!today && h >= today[0] && h < today[1];
    var label;
    if (open) {
      label = 'Open now, till ' + clock(today[1]);
    } else if (onBreak(now)) {
      label = 'Closed, back Mon 4 Jan';
    } else if (today && h < today[0]) {
      label = 'Closed, opens ' + clock(today[0]);
    } else {
      var d = new Date(now.getTime());
      for (var i = 1; i <= 14; i++) {
        d = new Date(now.getTime() + i * 86400000);
        var next = hoursFor(d);
        if (next) {
          var far = i > 6;
          label = 'Closed, ' + (far ? 'back ' : 'opens ') + (i === 1 ? clock(next[0]) : DAYS[d.getUTCDay()] + (far ? ' ' + d.getUTCDate() + ' Jan' : ' ' + clock(next[0])));
          break;
        }
      }
    }
    var rows = document.querySelectorAll('[data-days]');
    for (var r = 0; r < rows.length; r++) {
      rows[r].classList.toggle('today', rows[r].getAttribute('data-days').indexOf(String(now.getUTCDay())) > -1);
    }
    el.setAttribute('data-open', open ? 'true' : 'false');
    text.textContent = label;
  }
  render();
  setInterval(render, 30000);
})();

// Scroll reveals. Nothing is hidden in the markup or the CSS defaults: a [data-r] piece only waits
// if it is below the fold when the page loads. One IntersectionObserver releases it: its root reaches
// far above the viewport, so a piece counts as arrived once its top is 64px above the bottom of
// the screen, whether it scrolled in, was jumped past, or the frame grew tall enough to show it.
(function () {
  var pieces = Array.prototype.slice.call(document.querySelectorAll('[data-r]'));
  if (!pieces.length || !('IntersectionObserver' in window)) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var io = new IntersectionObserver(function (entries) {
    for (var i = 0; i < entries.length; i++) {
      if (!entries[i].isIntersecting) continue;
      io.unobserve(entries[i].target);
      arrive(entries[i].target);
    }
  }, { rootMargin: '100000px 0px -64px 0px', threshold: 0 });

  // a photo is loaded and decoded before it moves, so it never pops in or stutters halfway; 1.2s at most
  function arrive(el) {
    var done = false;
    function go() {
      if (done) return;
      done = true;
      requestAnimationFrame(function () { el.classList.remove('r-wait'); el.classList.add('r-in'); });
    }
    var imgs = el.tagName === 'IMG' ? [el] : Array.prototype.slice.call(el.querySelectorAll('img:not(.pop)'));
    if (!imgs.length || !imgs[0].decode) return go();
    Promise.all(imgs.map(function (im) { im.loading = 'eager'; return im.decode().catch(function () {}); })).then(go);
    setTimeout(go, 800);
  }

  // read every position first, then write the classes: one layout pass
  var h = window.innerHeight || document.documentElement.clientHeight;
  var below = [];
  for (var i = 0; i < pieces.length; i++) below.push(pieces[i].getBoundingClientRect().top > h);
  for (var k = 0; k < pieces.length; k++) {
    if (!below[k]) continue;
    pieces[k].classList.add('r-wait');
    io.observe(pieces[k]);
  }
})();

// The walking mascots rest while the first screen is out of view.
(function () {
  var first = document.querySelector('.first');
  if (!first || !('IntersectionObserver' in window)) return;
  new IntersectionObserver(function (entries) {
    first.classList.toggle('offstage', !entries[entries.length - 1].isIntersecting);
  }).observe(first);
})();

// Loyalty card: tap a slot to stamp the next one; six stamps and the 7th is on the house. State lives in memory only.
(function () {
  var card = document.querySelector('[data-card]');
  if (!card) return;
  var slots = card.querySelectorAll('.slot');
  var reset = card.querySelector('[data-card-reset]');
  var say = card.querySelector('[data-card-say]');
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var count = card.querySelectorAll('.slot[aria-pressed="true"]').length;

  function move(frames, ms) { if (!calm && card.animate) card.animate(frames, { duration: ms, easing: 'linear' }); }
  function tell(text) { if (say) say.textContent = text; }
  // the orange outline sits on the next empty slot only
  function mark() { for (var i = 0; i < slots.length; i++) slots[i].classList.toggle('next', i === count); }
  function stamp() {
    if (count >= slots.length) return;
    card.classList.remove('r-in'); // the arrival animation is long done; keeps it from ever replaying
    var hadFocus = card.contains(document.activeElement);
    var slot = slots[count];
    count++;
    var left = slots.length - count;
    slot.style.setProperty('--rot', (Math.random() * 28 - 14).toFixed(1) + 'deg');
    slot.setAttribute('aria-pressed', 'true');
    slot.classList.remove('hit');
    void slot.offsetWidth; // restarts the stamp animation
    slot.classList.add('hit');
    mark();
    move([{ rotate: '0deg', translate: '0 0', easing: 'ease-out' }, { rotate: '-1.4deg', translate: '0 2px', easing: 'ease-in-out' }, { rotate: '0.7deg', translate: '0 0', easing: 'ease-in-out' }, { rotate: '0deg', translate: '0 0' }], 480);
    if (left > 0) {
      tell('Stamped. ' + left + ' to go.');
      if (hadFocus) slots[count].focus({ preventScroll: true });
      return;
    }
    tell('Free coffee! This one’s on us.');
    setTimeout(function () {
      card.classList.add('won');
      if (hadFocus && reset) reset.focus({ preventScroll: true });
      var up = 'cubic-bezier(0.33, 0.67, 0.67, 1)', down = 'cubic-bezier(0.33, 0, 0.67, 0.33)';
      move([{ translate: '0 0', easing: up }, { translate: '0 -14px', easing: down, offset: 0.32 }, { translate: '0 0', easing: up, offset: 0.64 }, { translate: '0 -4px', easing: down, offset: 0.82 }, { translate: '0 0' }], 800);
    }, 400);
  }
  for (var i = 0; i < slots.length; i++) slots[i].addEventListener('click', stamp);
  if (reset) reset.addEventListener('click', function () {
    count = 0;
    card.classList.remove('won');
    for (var i = 0; i < slots.length; i++) { slots[i].setAttribute('aria-pressed', 'false'); slots[i].classList.remove('hit'); }
    mark();
    tell('New card. 6 stamps to go.');
    slots[0].focus({ preventScroll: true });
  });
  card.classList.add('live');
  mark();
})();

// The mug in "coffee" spins once when clicked.
(function () {
  var mug = document.querySelector('.mug');
  var photo = mug && mug.querySelector('.mug-photo');
  if (!photo || !photo.animate) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var busy = false;
  mug.addEventListener('click', function () {
    if (busy) return;
    busy = true;
    var a = photo.animate([{ transform: 'rotate(-18deg)' }, { transform: 'rotate(342deg)' }], { duration: 1200, easing: 'cubic-bezier(0.45, 0, 0.2, 1)' });
    a.onfinish = a.oncancel = function () { busy = false; };
  });
})();

// Tap or click a mascot and it jumps. It plays on top of the walk, so the stride never resets.
(function () {
  if (!Element.prototype.animate) return;
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  var cast = document.querySelectorAll('.walker, .foot-pair');
  Array.prototype.forEach.call(cast, function (who) {
    var art = who.tagName === 'IMG' ? who : who.querySelector('img');
    var jump = null;
    who.addEventListener('click', function () {
      if ((calm && calm.matches) || (jump && jump.playState === 'running')) return;
      jump = art.animate([
        { transform: 'none', easing: 'ease-out' },
        { transform: 'scale(1.06, 0.9)', offset: 0.14, easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' },
        { transform: 'translateY(' + (art === who ? '-16%' : '-34%') + ') rotate(' + (art === who ? -4 : -7) + 'deg)', offset: 0.48, easing: 'cubic-bezier(0.6, 0, 0.8, 0.4)' },
        { transform: 'scale(1.05, 0.93)', offset: 0.82, easing: 'ease-out' },
        { transform: 'none' }
      ], { duration: 620 });
    });
  });
})();

// The heart on "Leave a review" pulses three times whenever its button scrolls into view.
// If it is already in view when the page opens, it waits for the hero's xoxo to finish.
(function () {
  if (!Element.prototype.animate || !('IntersectionObserver' in window)) return;
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  Array.prototype.forEach.call(document.querySelectorAll('.review'), function (button) {
    var heart = button.querySelector('.heart'), timer = 0, pulse = null;
    function beat() {
      if ((calm && calm.matches) || (pulse && pulse.playState === 'running')) return;
      pulse = heart.animate([
        { transform: 'scale(1)' },
        { transform: 'scale(1.35)', offset: 0.35 },
        { transform: 'scale(1)', offset: 0.8 },
        { transform: 'scale(1)' }
      ], { duration: 750, iterations: 3, easing: 'ease-in-out' });
    }
    new IntersectionObserver(function (entries) {
      clearTimeout(timer);
      if (entries[entries.length - 1].isIntersecting) timer = setTimeout(beat, Math.max(250, button.closest('.first') ? 3300 - performance.now() : 0));
    }, { threshold: 0.99 }).observe(button);
  });
})();
