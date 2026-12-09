// Page shell: picks the view, mounts the prototype, and wires the help and start-over buttons.
//
// Views
//   computer   the website filling the browser window (at least 1200 x 680, scaled down below that). The real
//              address bar, Back and Forward follow its pages (?page=…&stroll=…). Its QR code opens the phone view.
//   phone      the phone app, full screen. Used on small screens, or on any screen when the link
//              carries a stroll (?s=…), a compare (?cmp=…) or a screen (?screen=…).
// Force one with ?view=phone or ?view=computer.
import './setup-globals.js';
import './ds/bundle.js';
import './ds/tokens.css';
import './ds/bundle.css';
import './page.css';
import './generated/prototype.css';
import { mountPrototype } from './runtime/player.js';

const STORE_KEY = 'strollto.prototype.v4.b4'; // V4 keeps its own progress, apart from V1, V2, V2.5, V3 and V3.5 // must match STROLL_KEY in design/Main.dc.html
const params = new URLSearchParams(location.search);
const forced = params.get('view');
const deepLink = () => ['s', 'cmp', 'screen'].some((k) => params.has(k));
// A website link (?page=stroll&stroll=…) opened on a phone opens that stroll in the phone app.
if (!params.has('s') && params.get('stroll') && matchMedia('(max-width: 760px)').matches && params.get('view') !== 'computer') {
  history.replaceState(null, '', location.pathname + '?s=' + encodeURIComponent(params.get('stroll')));
  params.set('s', params.get('stroll'));
}
// V4 (10 Dec): a narrow window on a computer (a side panel, a small browser window) keeps the drawn phone, scaled to fit;
// only a real phone-sized touch screen goes full screen.
const small = matchMedia('(max-width: 760px)').matches && (matchMedia('(pointer: coarse)').matches || window.innerWidth <= 520);
const phoneView = forced === 'phone' || (forced !== 'computer' && (small || deepLink()));
const fullScreenPhone = phoneView && small;
// Running as the installed app (Android: installed from Chrome; iPhone: added to the home screen). ?app=1 fakes it for testing.
const iosNative = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true || params.get('app') === '1';

// V3.5: which way the phone faces, for the blue beam on the map's "you" dot. It starts as soon as the walker shares
// their location (the page calls window.__strolltoCompass). iPhone needs one tap to allow it: the share tap itself,
// or after a reload the first tap anywhere. Nothing leaves the phone; without a compass the beam simply stays hidden.
(function compass() {
  let on = false, armed = false, last = null;
  const root = document.documentElement;
  const show = (deg) => {
    if (deg == null || isNaN(deg)) return;
    const d = Math.round(((deg % 360) + 360) % 360);
    if (d === last) return; last = d;
    root.style.setProperty('--st-heading', d + 'deg'); root.dataset.heading = '1';
  };
  const listen = () => {
    if (on) return; on = true;
    // Android Chrome: absolute alpha counts counter-clockwise from north. iPhone: webkitCompassHeading is clockwise.
    addEventListener('deviceorientationabsolute', (e) => { if (e.absolute && e.alpha != null) show(360 - e.alpha); });
    addEventListener('deviceorientation', (e) => {
      if (e.webkitCompassHeading != null) show(e.webkitCompassHeading);
      else if (e.absolute && e.alpha != null && !('ondeviceorientationabsolute' in window)) show(360 - e.alpha);
    });
  };
  const needsAsk = typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function';
  let asked = false;
  const ask = () => { if (asked) return; asked = true; try { DeviceOrientationEvent.requestPermission().catch(() => {}); } catch (e) { /* not allowed here */ } };
  window.__strolltoCompass = (mode) => {
    if (typeof DeviceOrientationEvent === 'undefined') return;
    listen();                                       // where no permission is needed, headings start arriving now
    if (!needsAsk || asked || last != null) return;
    if (mode !== 'auto') { ask(); return; }        // called from the walker's own tap: ask now
    if (armed) return; armed = true;                // after a reload: ask on the first tap anywhere
    const once = () => { removeEventListener('pointerup', once, true); if (last == null) ask(); };
    addEventListener('pointerup', once, true);
  };
})();

// The site's own address: QR codes and copied links point here.
const siteUrl = location.origin + location.pathname.replace(/index\.html$/, '');
const hosted = /^https?:/.test(location.protocol);

document.documentElement.dataset.view = fullScreenPhone ? 'phone' : phoneView ? 'phone-framed' : 'computer';
// Inside the website's phone preview (Tap to try) the phone app runs in a frame: no prototype bar there.
if (params.get('embed') === '1') document.documentElement.dataset.embed = '1';

// Phone: no page pinch-zoom or double-tap zoom (the maps keep their own pinch and double-tap zoom).
// Android honours the viewport setting and touch-action; iPhones ignore both, so their pinch gesture is cancelled here.
if (phoneView) {
  const vp = document.querySelector('meta[name="viewport"]');
  if (vp) vp.setAttribute('content', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover');
  const stop = (e) => { if (e.cancelable) e.preventDefault(); };
  ['gesturestart', 'gesturechange', 'gestureend'].forEach((t) => document.addEventListener(t, stop, { passive: false }));
  document.addEventListener('touchmove', (e) => { if (e.touches && e.touches.length > 1) stop(e); }, { passive: false });
  // (double-tap zoom is already off through touch-action, so taps are never held back)
}
document.getElementById('help-computer').hidden = phoneView;
document.getElementById('help-phone').hidden = !phoneView;

const frame = document.getElementById('frame');
const fit = document.getElementById('fit');
const bar = document.querySelector('.pg-bar');

function siteSize() {
  return { vw: Math.max(1200, window.innerWidth), vh: Math.max(680, window.innerHeight - bar.offsetHeight) };
}

// Full-screen phone: the page's layout (fixed to the screen edges) sets the app's size, and the app reads it back.
// No height is ever guessed from the window, so the keyboard, a turn or the toolbar can't leave a strip or push buttons off screen.
function phoneSize() {
  const probe = document.getElementById('inset-probe');
  const insetBottom = probe ? parseFloat(getComputedStyle(probe).paddingBottom) || 0 : 0;
  const r = frame.getBoundingClientRect();
  // V3.5: how much screen sits below the app (iPhone home-indicator strip, browser or Android system bars).
  // When the app already stops above the system's own area, the tab bar can sit right on the app's bottom edge.
  const sh = window.screen ? Math.max(window.screen.height || 0, window.screen.width || 0) : 0; // portrait height
  // The iPhone home-screen app starts below the status bar, so screen height minus the app's bottom would count the
  // status bar as a bottom strip: there the app always reaches the bottom of the screen, under the home indicator.
  const sysBottom = iosNative && installed ? 0 : sh && r.bottom ? Math.max(0, Math.round(sh - r.bottom)) : 0;
  return { frameWidth: Math.round(r.width) || Math.min(window.innerWidth, 560), frameHeight: Math.round(r.height) || Math.max(520, window.innerHeight - bar.offsetHeight), insetTop: 0, insetBottom, sysBottom };
}

const props = phoneView
  ? Object.assign({ v2: true, demo: true, persist: true, installed, sysBack: true, iosNative }, fullScreenPhone ? Object.assign({ bare: true, frameCss: '100%' }, phoneSize()) : { frameHeight: 812 })
  : Object.assign({ device: 'desktop', demo: true, persist: true, siteUrl: hosted ? siteUrl : '', phoneBase: siteUrl, realBrowser: true }, siteSize());

const app = mountPrototype(frame, { props });

let lastH = 0, lastW = 0, lastSys = -1, lastIn = -1;
function layout() {
  if (fullScreenPhone) { const z = phoneSize(); if (z.frameHeight !== lastH || z.frameWidth !== lastW || z.sysBottom !== lastSys || z.insetBottom !== lastIn) { lastSys = z.sysBottom; lastIn = z.insetBottom; lastH = z.frameHeight; lastW = z.frameWidth; app.setProps(z); } return; }
  if (!phoneView) {
    // the website fills the window under the prototype bar; narrower or shorter windows scale it down
    const z = siteSize(), k = Math.min(1, window.innerWidth / z.vw, (window.innerHeight - bar.offsetHeight) / z.vh);
    frame.style.width = z.vw + 'px'; frame.style.height = z.vh + 'px'; frame.style.transform = 'scale(' + k + ')';
    fit.style.width = Math.round(z.vw * k) + 'px'; fit.style.height = Math.round(z.vh * k) + 'px';
    app.setProps(z); return;
  }
  const w = phoneView ? 399 : 1440, h = phoneView ? 836 : 900;
  const availW = window.innerWidth - 32, availH = window.innerHeight - bar.offsetHeight - 32;
  const k = Math.min(1, availW / w, Math.max(availH, 480) / h);
  frame.style.width = w + 'px'; frame.style.height = h + 'px';
  frame.style.transform = 'scale(' + k + ')';
  fit.style.width = Math.round(w * k) + 'px'; fit.style.height = Math.round(h * k) + 'px';
}
window.addEventListener('resize', layout);
if (fullScreenPhone && window.ResizeObserver) new ResizeObserver(() => layout()).observe(frame);
if (window.visualViewport) window.visualViewport.addEventListener('resize', layout);
// Phones stay upright: the installed Android app is locked by its manifest (and here, where the browser allows it);
// an iPhone can't be locked by a web page, so a "Turn your phone upright" screen covers the app while it's sideways.
if (phoneView) {
  try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('portrait').catch(() => {}); } catch (e) { /* not allowed here */ }
}
const settle = () => { if (phoneView) window.scrollTo(0, 0); layout(); };
// after typing (the keyboard closes) iOS can leave the page shifted: put it back and re-measure
document.addEventListener('focusout', () => { if (phoneView) { setTimeout(settle, 60); setTimeout(settle, 400); } });
window.addEventListener('pageshow', () => setTimeout(settle, 100));
if (window.visualViewport) window.visualViewport.addEventListener('resize', () => { if (phoneView && !document.activeElement?.matches?.('input, textarea, select')) setTimeout(settle, 120); });
window.addEventListener('orientationchange', () => { setTimeout(settle, 300); setTimeout(settle, 800); setTimeout(settle, 1500); });
layout();

// Help dialog
const help = document.getElementById('help');
function showHelp(on) {
  help.hidden = !on;
  if (on) help.querySelector('[data-close]').focus();
}
// On the website the walking buddy shows how to try it (on Explore); the phone keeps the help pop-up.
let tourReq = 0;
const startTour = () => { tourReq += 1; app.setProps({ tourReq }); };

// Prototype bar switch: Buddy shows the walking buddy's how-to. It is off every time the app opens (not remembered),
// so the how-to never greets on its own; switching it on starts it.
const PREF_KEY = 'strollto.prototype.switches';
let prefs = { buddy: false };
try { prefs = Object.assign(prefs, JSON.parse(localStorage.getItem(PREF_KEY) || '{}')); } catch (e) { /* storage blocked */ }
prefs.buddy = false; // off on every opening
const savePrefs = () => { try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch (e) { /* storage blocked */ } };
const swBuddy = document.querySelector('[data-buddy]');
const paint = () => { swBuddy.setAttribute('aria-checked', String(prefs.buddy)); };
paint();
// V3.5: on a phone, the first opening turns the buddy on so it can greet ("Want to take a tour of this app?").
// Automated browser tests skip the greeting unless they ask for it with ?greet=1.
const greetOk = !navigator.webdriver || /[?&]greet=1/.test(location.search);
let firstOpen = false;
try { firstOpen = localStorage.getItem('strollto.help.seen') !== '1'; } catch (e) { /* storage blocked */ }
// V3.5: no prototype bar anywhere, so no Buddy switch: the buddy is on, and greets once on the first opening
// of the website and of the phone app (automated tests keep it off unless ?greet=1)
if (greetOk) prefs.buddy = true;
paint();
// the website greets on its first opening only (it keeps no progress of its own, so remember it here)
let webGreet = greetOk;
if (!phoneView) { try { webGreet = greetOk && localStorage.getItem('strollto.greet.web') !== '1'; localStorage.setItem('strollto.greet.web', '1'); } catch (e) { /* storage blocked */ } }
app.setProps({ buddyOn: prefs.buddy, greet: phoneView ? greetOk : webGreet });
swBuddy.addEventListener('click', () => {
  prefs.buddy = !prefs.buddy; savePrefs(); paint();
  app.setProps({ buddyOn: prefs.buddy });
  if (prefs.buddy) startTour();
});


// Website | Phone switch (computers only; never on a phone's own screen): opens the same prototype as the
// phone app in a drawn phone, worked with the mouse. A stroll open on one side opens on the other.
const switchView = (to) => {
  const now = new URLSearchParams(location.search);
  if (to === 'phone') {
    const st = now.get('page') === 'stroll' && now.get('stroll');
    location.href = location.pathname + '?view=phone' + (st ? '&s=' + encodeURIComponent(st) + '&from=switch' : '');
  } else {
    const st = now.get('s');
    location.href = location.pathname + '?view=computer' + (st ? '&page=stroll&stroll=' + encodeURIComponent(st) : '');
  }
};
// V3.5: no prototype bar on computers either; the website's You page and the drawn phone's Me page switch views
if (!small && params.get('embed') !== '1') app.setProps({ viewSwitch: phoneView ? 'phone' : 'computer', switchView });
const views = document.querySelector('.pg-views');
if (views && !small && params.get('embed') !== '1') {
  views.hidden = false;
  views.querySelectorAll('[data-view-btn]').forEach((b) => {
    const to = b.dataset.viewBtn, on = to === (phoneView ? 'phone' : 'computer');
    b.setAttribute('aria-pressed', String(on));
    b.addEventListener('click', () => {
      if (on) return;
      const now = new URLSearchParams(location.search);
      if (to === 'phone') {
        const st = now.get('page') === 'stroll' && now.get('stroll');
        location.href = location.pathname + '?view=phone' + (st ? '&s=' + encodeURIComponent(st) + '&from=switch' : '');
      } else {
        const st = now.get('s');
        location.href = location.pathname + '?view=computer' + (st ? '&page=stroll&stroll=' + encodeURIComponent(st) : '');
      }
    });
  });
  if (phoneView) {
    const note = document.querySelector('.pg-note');
    if (note) note.textContent = 'Phone view with a mouse: click to tap, drag to swipe, the wheel scrolls, hold the button to press and hold, Ctrl + wheel to pinch.';
  }
}
// The drawn phone on a computer: rows that only scroll sideways can be dragged with the mouse, like a finger would.
if (phoneView && !fullScreenPhone) {
  const skip = '.st-cmap, .v2dk-deck, .v2strip, .rmap-box, input, textarea, select, [role="slider"]';
  const sideScroller = (el) => {
    for (let n = el; n && n !== frame; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (/(auto|scroll)/.test(cs.overflowX) && n.scrollWidth > n.clientWidth + 2) return n;
    }
    return null;
  };
  let drag = null, eatClick = false;
  frame.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || (e.target.closest && e.target.closest(skip))) return;
    const sc = sideScroller(e.target); if (!sc) return;
    drag = { sc, x: e.clientX, y: e.clientY, left: sc.scrollLeft, on: false };
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) { if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)) return; drag.on = true; drag.sc.style.scrollSnapType = 'none'; }
    drag.sc.scrollLeft = drag.left - dx;
  });
  window.addEventListener('pointerup', () => {
    if (!drag) return;
    if (drag.on) { eatClick = true; const sc = drag.sc; setTimeout(() => { sc.style.scrollSnapType = ''; }, 50); }
    drag = null;
  });
  frame.addEventListener('click', (e) => { if (eatClick) { eatClick = false; e.stopPropagation(); e.preventDefault(); } }, true);
}

document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => showHelp(false)));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') showHelp(false); });
help.addEventListener('click', (e) => { if (e.target === help) showHelp(false); });

// Start over: forget this browser's progress and drop any link the page was opened with.
document.querySelectorAll('[data-restart]').forEach((b) => b.addEventListener('click', () => {
  try { localStorage.removeItem(STORE_KEY); localStorage.removeItem(STORE_KEY + '.photos'); localStorage.removeItem('strollto.help.seen'); localStorage.removeItem('strollto.greet.web'); } catch (e) { /* storage blocked */ }
  try { window.__v2ph = null; } catch (e) { /* ignore */ }
  if (location.search && !forced) { location.href = siteUrl; return; }
  if (forced && location.search !== '?view=' + forced) history.replaceState(null, '', location.pathname + '?view=' + forced);
  app.restart();
  if (greetOk) { prefs.buddy = true; paint(); app.setProps({ buddyOn: true }); } // the buddy greets again after Start over
  showHelp(false);
}));

// First visit on this device: show the steps once. Arriving from a QR code skips it.
let seen = false;
try { seen = localStorage.getItem('strollto.help.seen') === '1'; localStorage.setItem('strollto.help.seen', '1'); } catch (e) { /* storage blocked */ }
// (the website's buddy greets on every opening by itself)
// the phone's buddy greets on the first opening only (people arriving from a QR code skip it)
// (no automatic greeting: the Buddy switch starts the how-to)
