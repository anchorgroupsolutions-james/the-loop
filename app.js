const { createClient } = window.supabase; // vendor/supabase-2.49.4.js

const SB_URL = 'https://ljcztrdbjiuiaosqrjfz.supabase.co';
const SB_KEY = 'sb_publishable_08X_tUd_g_ET7tJS2z-dPA_FwUih44h';
const DOMAIN = 'family.theloop.app';
const sb = createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true } });

const DAY = 864e5;
const TOPICS = ['Football','Outdoors','Cooking','Making & fixing','Art & drawing','Music','Gaming','Animals','Money & business','Science','Reading & stories','Helping others','Film & video','Fashion & beauty','History','Gardening','Dance','Travel','Coding & AI'];
const LV = { comfy: 'Comfy', stretch: 'Stretch', brave: 'Brave' };
const KIND = { problem: 'I need help', idea: 'Idea', win: 'A win!', whatif: 'What if…', answer: 'Answer' };
const ROLE = { parent: 'Parent', adult: 'Adult', child: 'Child', grandparent: 'Grandparent' };
const I = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  spark: '<path d="M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4z"/>',
  mic: '<path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3"/>',
  chat: '<path d="M4 4h16v12H8l-4 4z"/>',
  inbox: '<path d="M3 13l3-8h12l3 8v6H3zM3 13h5l1 3h6l1-3h5"/>',
  wall: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',
  build: '<path d="M14 6l4 4-9 9H5v-4zM16 4l4 4"/>',
  people: '<path d="M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20c0-3 3-5 6-5s6 2 6 5M14 15c3 0 8 1 8 5"/>',
  me: '<path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 4-6 8-6s8 2 8 6"/>',
  share: '<path d="M12 3v12M7 8l5-5 5 5M5 14v6h14v-6"/>',
};
const icon = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${I[n]}</svg>`;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ago = (t) => { const d = (Date.now() - new Date(t)) / DAY; return d < 0.04 ? 'just now' : d < 1 ? Math.round(d * 24) + 'h ago' : Math.round(d) + 'd ago'; };
const lvTag = (l) => `<span class="lv ${LV[l] ? l : 'comfy'}">${LV[l] || 'Comfy'}</span>`;
const $ = (s) => document.querySelector(s);
const app = $('#app');
/* Dark unless this phone chose otherwise. */
const setLook = () => { document.documentElement.dataset.look = lsGet('loop.look') || 'dark'; };

let S = { me: null, members: [], challenges: [], posts: [], replies: [], stories: [], projects: [], threads: [], flagged: [], drafts: [], tab: null, thread: null, chat: [], whatif: null, plan: null, viewChats: null, focus: null, openPost: null, status: null, questions: [], newLogin: null, ask: { text: '', reply: '', actions: [], busy: false } };
const M = (id) => S.members.find((m) => m.id === id) || { name: 'Someone' };
const isParent = () => S.me?.role === 'parent';
const parentNames = () => S.members.filter((m) => m.role === 'parent').map((m) => m.name).join(' and ') || 'Your parents';
const little = () => S.me?.age && S.me.age <= 7;
const big = () => little() || S.me?.role === 'grandparent';
const HOME = location.origin + location.pathname.replace(/index\.html$/, '');
const ptsOf = (id) => S.challenges.filter((c) => c.to_member === id && c.status === 'done').reduce((a, c) => a + c.pts, 0);

function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 3200); }

/* ---------- notifications ---------- */
const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
function b64ToU8(b) { const p = '='.repeat((4 - (b.length % 4)) % 4); const r = atob((b + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...r].map((c) => c.charCodeAt(0))); }
let swReg = null;
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').then((r) => (swReg = r)).catch(() => {});
async function subscribePush() {
  const reg = swReg || (await navigator.serviceWorker.ready);
  const { key } = await fn('push_key');
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(key) });
  await fn('push_subscribe', { sub: sub.toJSON() });
  lsSet('loop.push.' + S.me.id, 'on');
}
async function enablePush() {
  if (!pushSupported()) throw new Error(isIOS && !standalone() ? 'Add The Loop to your Home Screen first, then open it from there.' : 'This phone or browser can\'t do notifications.');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('Notifications weren\'t allowed. You can switch them on in your phone\'s settings for The Loop.');
  await subscribePush();
  if (S.me.notify === false) { const { error } = await sb.from('members').update({ notify: true }).eq('id', S.me.id); if (!error) S.me.notify = true; }
  toast('Notifications are on');
}
/* on, ask (can be turned on), blocked (turned off in the phone's settings), ios (needs the Home Screen first) or none. */
function pushState() {
  if (isIOS && !standalone()) return 'ios';
  if (!pushSupported()) return 'none';
  return Notification.permission === 'denied' ? 'blocked' : Notification.permission === 'granted' && lsGet('loop.push.' + S.me.id) === 'on' && S.me.notify !== false ? 'on' : 'ask';
}
const PUSH_HELP = {
  ios: 'On iPhone: tap the Share button in Safari, choose “Add to Home Screen”, then open The Loop from there and turn them on.',
  blocked: 'They\'re switched off for The Loop. Open your phone\'s settings, find this app or your browser under Notifications, and allow them.',
  none: 'This browser can\'t do notifications. Try Chrome on Android, or Safari on iPhone.',
  ask: 'So you know when someone sets you a challenge or replies.',
};
let installer = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installer = e; if (S.me) render(true); });
addEventListener('appinstalled', () => { installer = null; if (S.me) render(true); });
const DAYS_OFF = 3, snoozed = (k) => Date.now() - (+lsGet(`loop.snooze.${k}.${S.me.id}`) || 0) < DAYS_OFF * DAY;
/* First things to do, ticked off as they go. Goes away by itself once they're all done. */
function startCard() {
  const st = pushState(), likes = Object.keys(S.me.interests || {}).length, steps = [];
  if (isParent()) {
    steps.push({ done: S.members.length > 1, title: 'Add your family', text: 'Give each person a username and PIN.', go: 'family/addOne' });
    steps.push({ done: S.challenges.length > 0, title: 'Set the first challenge', text: 'Write your own, or let the coach suggest some.', go: 'coach' });
  } else if (!little()) steps.push({ done: likes >= 3, title: 'Pick 3 things you like', text: 'So your challenges suit you.', go: 'me/likes' });
  if (st !== 'none') steps.push({ done: st === 'on', title: st === 'on' ? 'Notifications are on' : 'Turn on notifications', text: PUSH_HELP[st] || '', act: st === 'ask' ? 'pushon' : '' });
  if (S.members.length > 1 && todaysQuestion()) steps.push({ done: !!lsGet('loop.sawq.' + S.me.id) || S.posts.some((p) => p.kind === 'answer' && p.from_member === S.me.id), title: 'See the family question', text: 'Only answer if you want to. You pick who sees it.', go: 'question' });
  if (installer) steps.push({ done: false, title: 'Put The Loop on your home screen', text: 'So it opens like any other app.', act: 'install' });
  const left = steps.filter((x) => !x.done);
  if (!left.length || snoozed('steps')) return '';
  const next = left.find((x) => x.go || x.act), done = steps.length - left.length;
  const row = (x) => {
    if (x.done) return `<div class="stepdone">${x.title}<span class="sr"> (done)</span></div>`;
    const words = `<b>${x.title}</b><span>${esc(x.text)}</span>`, to = x.go ? `data-go="${x.go}"` : `data-act="${x.act}"`;
    return `<div class="gorow ${x === next ? 'next' : ''}">${x.go || x.act ? `<button class="gomain" ${to}>${words}</button>` : `<div class="gomain">${words}</div>`}</div>`;
  };
  return `<div class="box start first"><div class="row between"><h2>Get started</h2><button class="btn ghost sm" data-act="snooze" data-k="steps">Later</button></div>
   <p>${done ? `${done} of ${steps.length} done. ` : ''}${next ? 'Tap the orange one next.' : ''}</p><div class="bar" aria-hidden="true"><i style="width:${Math.max(6, done / steps.length * 100)}%"></i></div>
   <div class="list">${steps.map(row).join('')}</div></div>`;
}
const notify = (event, id) => { if (id) fn('notify', { event, id }, 'loop-notify').catch(() => {}); };

async function fn(action, payload = {}, name = 'loop') {
  const { data } = await sb.auth.getSession();
  const h = { 'content-type': 'application/json', apikey: SB_KEY };
  if (data.session) h.Authorization = 'Bearer ' + data.session.access_token;
  const r = await fetch(`${SB_URL}/functions/v1/${name}`, { method: 'POST', headers: h, body: JSON.stringify({ action, ...payload }) });
  const j = await r.json().catch(() => ({ error: 'No answer from the server' }));
  if (!r.ok || j.error) throw new Error(j.error || 'Something went wrong');
  return j;
}
async function busy(btn, work) {
  const old = btn?.textContent; if (btn) { btn.disabled = true; btn.textContent = 'Working…'; }
  try { return await work(); } catch (e) { toast(e.message || String(e)); } finally { if (btn?.isConnected) { btn.disabled = false; if (btn.textContent === 'Working…') btn.textContent = old; } }
}

/* ---------- auth ---------- */
async function start() {
  const { data } = await sb.auth.getSession();
  if (data.session) return boot();
  let status = { needsSetup: false };
  try { status = await fn('setup_status'); } catch {}
  const [place, who] = location.hash.slice(1).split('/');
  if (place === 'newfamily') return setupView('', true);
  status.needsSetup ? setupView() : loginView('', place === 'join' ? decodeURIComponent(who || '') : '');
}
function loginView(err = '', user = '') {
  app.innerHTML = `<div class="hero"><h1>The Loop</h1><p>Our family's challenges, problems, wins and AI projects.</p></div>
  <form class="login" id="loginF"><h2>Sign in</h2>
   <label class="f" for="u">Username</label><input id="u" value="${esc(user)}" autocomplete="username" autocapitalize="none" required>
   <label class="f" for="p">Password or PIN</label><input id="p" type="password" autocomplete="current-password" required>
   <p class="err">${esc(err)}</p><button class="btn acc" style="width:100%">Sign in</button>
   <p class="muted">Forgotten it? Ask a parent in your family to reset it.</p>
   <hr style="border:0;border-top:2px solid var(--line);margin:22px 0">
   <p class="muted">New to The Loop and setting it up for your own family?</p>
   <button type="button" class="btn ghost" style="width:100%" id="newFam">Start a new family</button></form>`;
  $('#newFam').onclick = () => setupView('', true);
  $('#loginF').onsubmit = async (e) => {
    e.preventDefault();
    const u = $('#u').value.trim().toLowerCase();
    const { error } = await sb.auth.signInWithPassword({ email: `${u}@${DOMAIN}`, password: $('#p').value });
    error ? loginView(/fetch|network/i.test(error.message) ? 'Can\'t reach The Loop. Check your signal and try again.' : 'That username or PIN didn\'t work.', u) : boot();
  };
}
function setupView(err = '', needCode = false) {
  app.innerHTML = `<div class="hero"><h1>Set up The Loop</h1><p>Create your family and your own parent login.</p></div>
  <form class="login" id="setF">
   ${needCode ? `<label class="f" for="code">Family code</label><input id="code" autocapitalize="characters" placeholder="From the person who invited you" required>` : ''}
   <label class="f" for="fam">Family name</label><input id="fam" placeholder="e.g. The Taylors" required>
   <label class="f" for="nm">What the family calls you</label><input id="nm" placeholder="e.g. Dad" required>
   <label class="f" for="u">Your username</label><input id="u" autocapitalize="none" placeholder="e.g. alex" required>
   <label class="f" for="p">Your password (6+ characters)</label><input id="p" type="password" autocomplete="new-password" minlength="6" required>
   <p class="err">${esc(err)}</p><button class="btn acc" style="width:100%">Create family</button>
   ${needCode ? `<button type="button" class="btn ghost" style="width:100%;margin-top:8px" id="back">Back to sign in</button>` : ''}</form>`;
  if (needCode) $('#back').onclick = () => loginView();
  $('#setF').onsubmit = async (e) => {
    e.preventDefault();
    const u = $('#u').value.trim().toLowerCase(), p = $('#p').value;
    try {
      await fn('setup', { familyName: $('#fam').value, name: $('#nm').value, username: u, password: p, code: needCode ? $('#code').value : '' });
      await sb.auth.signInWithPassword({ email: `${u}@${DOMAIN}`, password: p });
      boot();
    } catch (er) { const f = Object.fromEntries(['code', 'fam', 'nm', 'u'].map((k) => [k, $('#' + k)?.value || ''])); setupView(er.message, needCode); Object.entries(f).forEach(([k, v]) => { if ($('#' + k)) $('#' + k).value = v; }); }
  };
}

/* ---------- data ---------- */
async function load() {
  const uid = (await sb.auth.getSession()).data.session?.user.id;
  const [mem, ch, po, re, st, pr] = await Promise.all([
    sb.from('members').select('*').order('created_at'),
    sb.from('challenges').select('*').order('created_at', { ascending: false }).limit(400),
    sb.from('posts').select('*').order('created_at', { ascending: false }).limit(200),
    sb.from('replies').select('*').order('created_at'),
    sb.from('stories').select('*').order('created_at', { ascending: false }).limit(100),
    sb.from('projects').select('*').order('created_at', { ascending: false }).limit(50),
  ]);
  const fs = await sb.from('family_stories').select('*').order('created_at', { ascending: false }).limit(1);
  if (!fs.error) S.famStory = fs.data?.[0] || null;
  // With no signal these come back as errors, not exceptions. Keep what's on screen.
  const bad = [mem, ch, po, re, st, pr].find((x) => x.error); if (bad) throw bad.error;
  S.members = mem.data || []; S.me = S.members.find((m) => m.id === uid) || null;
  S.challenges = ch.data || []; S.posts = po.data || []; S.replies = re.data || []; S.stories = st.data || []; S.projects = pr.data || [];
  if (S.me && isParent()) {
    const since = new Date(Date.now() - 14 * DAY).toISOString();
    const fl = await sb.from('ai_messages').select('*').eq('flagged', true).gte('created_at', since).order('created_at', { ascending: false });
    S.flagged = (fl.data || []).filter((x) => x.member_id !== S.me.id);
    fn('family_status', {}, 'loop-notify').then((j) => { const was = JSON.stringify(S.status); S.status = j; if (S.me && was !== JSON.stringify(j) && ['home', 'family'].includes(S.tab)) render(true); }).catch(() => {});
  }
}
async function boot() {
  try { await load(); } catch (e) { return offlineView(); }
  if (!S.me) { await sb.auth.signOut(); return loginView('This login isn\'t linked to a family.'); }
  sb.from('members').update({ last_seen: new Date().toISOString() }).eq('id', S.me.id).then(() => {});
  if (!S.questions.length) S.questions = await fetch('questions.json').then((x) => x.json()).catch(() => []);
  S.tab = S.tab || 'home';
  const link = location.hash.slice(1);
  S.welcome = !lsGet(WELCOME + S.me.id) && !link.startsWith('chats/'); // a worry about a child never waits
  if (S.welcome) render(); else openHash();
  if (pushSupported() && Notification.permission === 'granted' && S.me.notify !== false) subscribePush().then(() => render(true)).catch(() => {});
}
async function refresh(keep) { await load(); render(keep); }
function offlineView() {
  app.innerHTML = `<div class="hero"><h1>The Loop</h1><p>Can't reach your family's page just now. You're still signed in.</p></div><div class="login"><button class="btn acc" style="width:100%" id="retry">Try again</button></div>`;
  $('#retry').onclick = (e) => busy(e.target, boot);
}
/* Follow a notification's link once, so opening the same one again still works. */
function openHash() { const h = location.hash.slice(1); if (h) history.replaceState(null, '', location.pathname); go(h); }
/* Go to a tab, or straight to one thing: post/<id>, today/<id>, done/<id>, chats/<member>, set/<member>, question. */
const ALIAS = { digest: 'home', today: 'home', coach: 'challenges', build: 'challenges', inbox: 'wall', share: 'wall' };
function go(where) {
  const [place, id] = String(where || '').split('/');
  S.focus = null; S.flagId = null; S.openPost = null;
  if (place === 'chats' && id && isParent()) return actions.viewchats({ dataset: { id } });
  if (place === 'post' && id) { S.tab = 'wall'; S.openPost = id; S.focus = `post-${id}`; }
  else if ((place === 'today' || place === 'done') && id) { S.tab = isParent() ? 'challenges' : 'home'; S.focus = `ch-${id}`; }
  else if (place === 'set' && id && isParent()) { S.tab = 'challenges'; S.setFor = id; S.focus = 'setOne'; }
  else if (place === 'story') { S.tab = 'home'; S.focus = 'famstory'; }
  else if (place === 'question') { lsSet('loop.sawq.' + S.me.id, '1'); S.tab = 'home'; S.focus = 'question'; }
  else if (place) { S.tab = ALIAS[place] || place; if (id) S.focus = id; else if (place === 'build') S.focus = 'projects'; }
  if (S.tab === 'ai') loadThreads().then(() => render(true));
  render();
  if (!S.focus && !where?.includes?.('/')) scrollTo({ top: 0 });
}
window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (S.me && h.startsWith('chats/')) S.welcome = false; if (S.me && h && !S.welcome) refresh().catch(() => {}).then(openHash); });
document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); if (!document.hidden && S.me) refresh(true).catch(() => {}); });

/* Things already dealt with on this phone, so they don't come back. */
const sorted = () => { try { return JSON.parse(lsGet('loop.sorted.' + S.me.id)) || []; } catch { return []; } };
const markSorted = (key) => lsSet('loop.sorted.' + S.me.id, JSON.stringify([...sorted().filter((k) => k !== key), key].slice(-300)));
/* Half-typed words survive a redraw. */
const fieldKey = (e) => e.id ? '#' + e.id : e.dataset.rt ? `[data-rt="${e.dataset.rt}"]` : e.dataset.note ? `[data-note="${e.dataset.note}"]` : e.dataset.dt ? `[data-dt="${e.dataset.dt}"]` : '';
function holdFields() {
  const on = document.activeElement, held = [...app.querySelectorAll('textarea,input:not([type=checkbox]):not([type=radio]),select')].map((e) => [fieldKey(e), e.value, e === on, e.dataset.ai]).filter((x) => x[0]);
  const kind = app.querySelector('input[name=kind]:checked')?.value;
  return () => {
    held.forEach(([k, v, focused, ai]) => { const e = $(k); if (!e) return; if (e.value !== v) e.value = v; if (e.tagName === 'SELECT' && e.selectedIndex < 0) e.selectedIndex = 0; if (ai) e.dataset.ai = ai; if (focused) e.focus({ preventScroll: true }); });
    const k = kind && $(`input[name=kind][value="${kind}"]`); if (k) k.checked = true;
  };
}

/* Shown once to everyone on each phone. Change the key to show it again after a big update. */
const WELCOME = 'loop.welcome.2026-12b.';
function vWelcome() {
  const st = pushState(), old = new Date(S.me.created_at) < new Date('2026-12-24');
  const what = isParent()
    ? ['See who needs you, first thing', 'Set challenges yourself or with the coach', 'Say or type what you want done', 'Join in with the family question']
    : little() ? ['Do your jobs and win points', 'Tell the family your news', 'See the family question']
      : ['Take on challenges and earn points', 'Share a win, an idea or ask for a hand', 'Say or type what you want done', 'Join in with the family question'];
  return `<div class="hero"><h1>${old ? 'The Loop\'s been updated' : 'Welcome to The Loop'}</h1><p>Hi ${esc(S.me.name)}. ${old ? 'Same idea, easier to use. Your points and posts are all still here.' : 'It\'s your family\'s own place.'}</p></div>
   <div class="login ${big() ? 'big' : ''}"><h2>What you can do</h2><ul class="ticks">${what.map((x) => `<li>${x}</li>`).join('')}</ul>
   <div class="box start bell"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20a2 2 0 0 0 4 0"/></svg>
    <h2>${st === 'on' ? 'Notifications are on' : 'Turn on notifications'}</h2><p>${st === 'on' ? 'You\'ll hear when someone sets you a challenge or replies.' : PUSH_HELP[st]}</p>
    ${st === 'ask' ? '<button class="btn acc" style="width:100%" data-act="pushon">Turn on notifications</button>' : ''}</div>
   <button class="btn ${st === 'ask' ? 'ghost' : 'acc'}" style="width:100%" data-act="welcomed">${st === 'ask' ? 'Not now, take me in' : 'Next'}</button></div>`;
}

/* ---------- shell ---------- */
function tabs() {
  return isParent()
    ? [['home', 'Home', 'home'], ['challenges', 'Challenges', 'spark'], ['ai', 'Ask AI', 'mic'], ['wall', 'Wall', 'wall'], ['family', 'Family', 'people']]
    : [['home', 'Home', 'home'], ['wall', 'Wall', 'wall'], ['ai', 'Ask AI', 'mic'], ['me', 'Me', 'me']];
}
function render(keep) {
  if (S.welcome) { app.innerHTML = vWelcome(); return; }
  const putBack = keep === true ? holdFields() : null;
  const t = tabs(), views = { home: isParent() ? vDigest : vToday, challenges: vCoach, wall: vWall, ai: vAI, family: vFamily, me: vMe };
  if (!(S.tab === 'me' || t.some((x) => x[0] === S.tab))) S.tab = 'home';
  const cur = S.tab, moved = cur !== S.shown; S.shown = cur;
  if (moved) hush();
  app.innerHTML = `<header class="top"><div class="row"><div><h1>The Loop</h1><small>Hi ${esc(S.me.name)}${isParent() ? '' : ` · ${ptsOf(S.me.id)} pts`}</small></div>${isParent() ? `<button class="mebtn" data-tab="me" ${cur === 'me' ? 'aria-current="page"' : ''}>${icon('me')}Me</button>` : ''}</div></header>
   <main class="wrap ${big() ? 'big' : ''} ${moved ? 'enter' : ''}">${views[cur]()}</main>
   <nav class="tabs">${t.map(([id, lab, ic]) => `<button data-tab="${id}" class="t-${id}" ${id === cur ? 'aria-current="page"' : ''}>${icon(ic)}${lab}</button>`).join('')}</nav>`;
  putBack?.();
  if (cur === 'ai' && !putBack && S.chat.length) { const c = $('#chatEnd'); c && c.scrollIntoView({ block: 'end' }); }
  if (S.focus && !putBack) {
    const el = document.getElementById(S.focus); S.flagId = S.focus; S.focus = null;
    if (el) { el.closest('details')?.setAttribute('open', ''); el.classList.add('flag'); el.scrollIntoView({ block: 'center' }); el.querySelector('textarea,input')?.focus({ preventScroll: true }); }
    else scrollTo({ top: 0 });
  } else if (S.flagId) document.getElementById(S.flagId)?.classList.add('flag');
}

/* ---------- shared bits ---------- */
function challengeCard(c, mine) {
  return `<div class="item ${c.status}" id="ch-${c.id}"><div class="row between"><h3>${esc(c.title)}</h3><span class="row">${lvTag(c.level)}<span class="pts">${c.pts} pts</span></span></div>
   <div class="muted">${mine ? 'From ' + esc(c.from_label) : 'For ' + esc(M(c.to_member).name)} · ${ago(c.created_at)}</div>
   ${c.why && !mine ? `<div class="muted">${esc(c.why)}</div>` : ''}
   ${c.status === 'done' ? `<p style="margin:6px 0 0">✓ Done${c.note ? ' — ' + esc(c.note) : ''}</p>${mine ? `<button class="btn ghost sm" style="margin-top:6px" data-act="undone" data-id="${c.id}">Not done yet</button>` : ''}` :
     mine ? `${little() ? '' : `<input data-note="${c.id}" placeholder="How did it go? (optional)" style="margin-top:8px">`}<div class="row" style="margin-top:8px"><button class="btn acc" data-act="done" data-id="${c.id}">${little() ? 'I did it!' : 'Mark done'}</button></div>`
       : isParent() ? `<div class="row" style="margin-top:6px"><button class="btn ghost sm" data-act="delch" data-id="${c.id}">Remove</button></div>` : ''}</div>`;
}
const QUICK = ['👏 Well done!', '❤️ Love it', '💪 You\'ve got this'];
function postCard(p) {
  const rs = S.replies.filter((x) => x.post_id === p.id), mine = p.from_member === S.me.id, open = S.openPost === p.id, said = rs.some((x) => x.author === S.me.id);
  return `<div class="item" id="post-${p.id}"><div class="row between"><span><b>${esc(M(p.from_member).name)}</b> <span class="tag ${p.kind}">${KIND[p.kind] || 'Post'}</span></span><span class="muted">${seenBy(p)} · ${ago(p.created_at)}</span></div>
   ${p.question ? `<p class="muted" style="margin:6px 0 0">${esc(p.question)}</p>` : ''}
   <p style="margin:6px 0;white-space:pre-wrap">${esc(p.text)}</p>
   ${rs.map((x) => `<div class="reply"><b>${esc(M(x.author).name)}${x.with_ai ? ' + AI' : ''}:</b> ${esc(x.text)}</div>`).join('')}
   ${open ? `<textarea data-rt="${p.id}" placeholder="${mine ? 'Add to this…' : `Reply to ${esc(M(p.from_member).name)}…`}" style="min-height:60px;margin-top:8px"></textarea>
   <div class="row" style="margin-top:6px"><button class="btn acc" data-act="reply" data-id="${p.id}">Send reply</button>${isParent() && !mine && p.kind !== 'answer' ? `<button class="btn ghost" data-act="draft" data-id="${p.id}">Draft with AI</button>` : ''}</div>`
     : `<div class="row" style="margin-top:8px">${!mine && !said && p.kind !== 'problem' ? QUICK.map((q) => `<button class="btn ghost sm" data-act="quick" data-id="${p.id}" data-t="${esc(q)}" aria-label="Reply ${esc(q)}">${esc(q)}</button>`).join('') : ''}${mine && !rs.length ? '' : `<button class="btn ${p.kind === 'problem' && !said && !mine ? '' : 'ghost'} sm" data-act="openreply" data-id="${p.id}">Reply</button>`}${mine ? `<button class="btn ghost sm" data-act="delpost" data-id="${p.id}">Delete</button>` : ''}</div>`}${mine && p.kind === 'answer' ? answerTools(p, open) : ''}</div>`;
}
/* Who can see a post. Someone who wasn't picked never receives it, so nothing here can give it away. */
const seenBy = (p) => {
  const some = p.seen_by || [];
  if (p.share === 'family') return 'Whole family';
  if (p.share === 'parents') return 'Parents';
  if (!some.length) return 'Just for me';
  return p.from_member === S.me.id ? `Only you and ${some.map((id) => M(id).name).join(', ')}` : 'Only some people';
};
const others = () => S.members.filter((m) => m.id !== S.me.id);
/* Choosing who sees an answer. Nobody is ticked to start with, so nothing is shared by accident. */
function pickBox() {
  const who = S.pick.who, n = others().filter((m) => who.has(m.id)).length, all = n === others().length, out = others().filter((m) => !who.has(m.id));
  return `<div class="item picker" id="picker"><h3>Who can see this?</h3><p style="margin:6px 0;white-space:pre-wrap">“${esc(S.pick.text)}”</p>
   ${others().map((m) => `<label class="row pickrow"><input type="checkbox" id="pk-${m.id}" data-who="${m.id}" ${who.has(m.id) ? 'checked' : ''}><span>${esc(m.name)}</span></label>`).join('')}
   <button class="btn ghost sm" data-act="pickall">${all ? 'Untick everyone' : 'Tick everyone'}</button>
   <p class="muted" aria-live="polite">${!n ? 'Nobody else will see it.' : all ? 'The whole family will see it.' : `${esc(out.map((m) => m.name).join(', '))} won't see it or be told about it.`}</p>
   <div class="row"><button class="btn acc" data-act="picksave" ${n || S.pick.id ? '' : 'disabled'}>${S.pick.id ? 'Save' : !n ? 'Pick who sees it' : all ? 'Share with everyone' : `Share with ${n} ${n === 1 ? 'person' : 'people'}`}</button><button class="btn ghost" data-act="pickcancel">${S.pick.id ? 'Cancel' : 'Don\'t share'}</button></div></div>`;
}
const answerTools = (p, del) => S.pick?.id === p.id ? pickBox() : `<div class="row" style="margin-top:8px"><button class="btn ghost sm" data-act="pickwho" data-id="${p.id}">Change who sees it</button>${del ? `<button class="btn ghost sm" data-act="delpost" data-id="${p.id}">Delete</button>` : ''}</div>`;
/* One light question a day, the same for the whole family. Answering is optional. */
const londonDate = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const todaysQuestion = () => S.questions.length ? S.questions[Math.floor(Date.parse(londonDate()) / DAY) % S.questions.length] : '';
function questionCard() {
  const q = todaysQuestion(); if (!q || S.members.length < 2) return '';
  const all = S.posts.filter((p) => p.kind === 'answer' && p.question === q && Date.now() - new Date(p.created_at) < 2 * DAY), mine = all.find((p) => p.from_member === S.me.id), rest = all.filter((p) => p !== mine);
  const theirs = rest.map((p) => `<div class="reply"><b>${esc(M(p.from_member).name)}:</b> ${esc(p.text)}</div>`).join('');
  return `<div class="box" id="question"><p class="muted" style="margin:0">Today's family question</p><h2>${esc(q)}</h2>
   ${mine ? `<div class="reply"><b>You:</b> ${esc(mine.text)}<br><span class="muted">${esc(seenBy(mine))}</span></div>${answerTools(mine, true)}` : S.pick && !S.pick.id ? pickBox()
     : `<input id="qIn" maxlength="500" placeholder="${little() ? 'A grown-up can type it for you' : 'Your answer, if you want to'}" aria-label="Your answer"><div class="row" style="margin-top:8px"><button class="btn acc" data-act="answer">Next: pick who sees it</button></div>`}
   ${theirs}</div>`;
}
function storyCard(s) {
  const steps = Array.isArray(s.steps) ? s.steps : [];
  return `<div class="item"><div class="row between"><h3>${esc(s.title)}</h3><span class="muted">${esc(M(s.member_id).name)} · ${ago(s.created_at)}</span></div>
   <p class="muted" style="margin:4px 0 0">How we did it</p>
   <ol class="steps">${steps.map((x) => `<li><b>${esc(x.step)}</b>${x.detail ? ' — ' + esc(x.detail) : ''}</li>`).join('')}</ol>
   ${s.result ? `<p style="margin:8px 0 0"><b>Result:</b> ${esc(s.result)}</p>` : ''}
   ${s.member_id === S.me.id || isParent() ? `<div class="row" style="margin-top:6px"><button class="btn ghost sm" data-act="delstory" data-id="${s.id}">Remove</button></div>` : ''}</div>`;
}
function projectCard(p) {
  const roles = Array.isArray(p.roles) ? p.roles : [];
  return `<div class="item"><div class="row between"><h3>${esc(p.title)}</h3><span class="tag">${esc(p.status)}</span></div>
   ${p.goal ? `<p style="margin:6px 0">${esc(p.goal)}</p>` : ''}
   <div class="list">${roles.map((r, i) => `<label class="row" style="align-items:flex-start;gap:10px"><input type="checkbox" data-act="role" data-id="${p.id}" data-i="${i}" ${r.done ? 'checked' : ''} style="width:22px;height:22px;flex:none;margin-top:3px"><span><b>${esc(M(r.member).name)}:</b> ${esc(r.role)}</span></label>`).join('')}</div>
   ${isParent() ? `<div class="row" style="margin-top:8px">${['planning', 'doing', 'done'].map((s) => `<button class="btn ${p.status === s ? '' : 'ghost'} sm" data-act="pstatus" data-id="${p.id}" data-s="${s}">${s}</button>`).join('')}<button class="btn ghost sm" data-act="delproj" data-id="${p.id}">Delete</button></div>` : ''}</div>`;
}
const memberOptions = (sel) => S.members.filter((m) => m.id !== S.me.id).map((m) => `<option value="${m.id}" ${m.id === sel ? 'selected' : ''}>${esc(m.name)}</option>`).join('');

/* ---------- parent views ---------- */
/* What needs a parent first, then what's nice to know. Each row opens the thing itself. */
function homeItems() {
  const need = [], quiet = [], good = [], wk = Date.now() - 7 * DAY, gone = sorted();
  const answered = (p) => S.replies.some((r) => r.post_id === p.id && r.author !== p.from_member);
  const lastFlag = {}; S.flagged.forEach((f) => { if (!lastFlag[f.member_id] || f.created_at > lastFlag[f.member_id]) lastFlag[f.member_id] = f.created_at; });
  Object.entries(lastFlag).forEach(([id, at]) => need.push({ key: `flag-${id}-${at}`, go: `chats/${id}`, tone: 'problem', title: `Check in with ${M(id).name}`, text: 'Something in their AI chat may need a grown-up', can: true }));
  S.posts.filter((p) => p.from_member !== S.me.id && p.kind !== 'answer' && !answered(p)).forEach((p) => {
    const who = M(p.from_member).name, text = p.text.slice(0, 110);
    if (p.kind === 'problem') need.push({ key: p.id, go: `post/${p.id}`, tone: 'problem', title: `${who} needs a hand`, text, can: true });
    else if (p.kind === 'win') need.push({ key: p.id, go: `post/${p.id}`, tone: 'win', title: `Give ${who} a well done`, text, can: true });
    else need.push({ key: p.id, go: `post/${p.id}`, tone: 'idea', title: `${who} has an idea`, text, can: true });
  });
  const rank = { problem: 0, idea: 1, win: 2 }; need.sort((x, y) => rank[x.tone] - rank[y.tone]);
  S.members.filter((m) => m.id !== S.me.id).forEach((m) => {
    const days = Math.round((Date.now() - new Date(m.last_seen)) / DAY), open = S.challenges.filter((c) => c.to_member === m.id && c.status === 'open').length;
    if (days > 4) quiet.push({ go: `set/${m.id}`, title: `${m.name} hasn't been on for ${days} days`, text: open ? `${open} challenge${open > 1 ? 's' : ''} waiting for them` : 'Tap to set them something' });
    else if (!open && m.role !== 'parent') quiet.push({ go: `set/${m.id}`, title: `${m.name} has nothing on the go`, text: 'Tap to set them something' });
  });
  S.challenges.filter((c) => c.status === 'done' && new Date(c.done_at) > wk && c.to_member !== S.me.id).forEach((c) => good.push({ go: `set/${c.to_member}`, title: `${M(c.to_member).name} finished “${c.title}”`, text: c.note || 'Tap to set the next one' }));
  S.stories.filter((x) => new Date(x.created_at) > wk && x.member_id !== S.me.id).forEach((x) => good.push({ go: 'wall', title: `${M(x.member_id).name} shared how they did it`, text: x.title }));
  return { need: need.filter((x) => !gone.includes(x.key)), quiet, good };
}
const goRow = (x) => `<div class="gorow ${x.tone || ''}"><button class="gomain" data-go="${esc(x.go)}"${x.seen ? ` data-seen="${esc(x.seen)}"` : ''}><b>${esc(x.title)}</b><span>${esc(x.text)}</span></button>${x.can ? `<button class="gook" data-act="sorted" data-key="${esc(x.key)}" aria-label="Mark sorted: ${esc(x.title)}">Sorted</button>` : ''}</div>`;
const fold = (title, rows) => rows.length ? `<details class="fold"><summary>${title}</summary><div class="list">${rows.map(goRow).join('')}</div></details>` : '';
function vDigest() {
  const fam = S.members.filter((m) => m.id !== S.me.id), max = Math.max(40, ...fam.map((m) => ptsOf(m.id)));
  const { need, quiet, good } = homeItems(), off = S.status ? fam.filter((m) => !S.status.on.includes(m.id)) : [];
  if (off.length) quiet.unshift({ go: 'family', title: `${off.length} of your family won't get notifications yet`, text: off.map((m) => m.name).join(', ') });
  return `${startCard()}${freshStory() ? storyWeek() : ''}${familyLoop()}${askBox()}${fam.length ? `<div class="box"><h2>${need.length ? `${need.length} thing${need.length > 1 ? 's' : ''} for you` : 'Nothing needs you'}</h2>
   ${need.length ? `<div class="list">${need.slice(0, 5).map(goRow).join('')}</div>${fold(`${need.length - 5} more`, need.slice(5))}` : '<p style="margin:0">You\'re all caught up.</p>'}
   ${fold(`Good news this week (${good.length})`, good)}${fold(`Could do with a nudge (${quiet.length})`, quiet)}</div>` : ''}
   ${freshStory() ? '' : storyWeek()}
   ${questionCard()}
   ${fam.length ? `<div class="box"><h2>Points board</h2>${fam.map((m) => `<div class="bar"><span>${esc(m.name)}</span><div class="track"><div class="fill" style="width:${(ptsOf(m.id) / max) * 100}%"></div></div><span class="pts">${ptsOf(m.id)}</span></div>`).join('')}
   <div class="row" style="margin-top:12px"><button class="btn ghost" data-act="starters">Give me conversation starters</button></div><div id="startOut"></div></div>` : ''}`;
}

/* ---------- assistant ---------- */
const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
const MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
const mic = (field) => Speech ? `<button type="button" class="btn ghost mic" data-act="talk" data-for="${field}" aria-label="Talk instead of typing">${MIC}</button>` : '';
const TABNAME = { home: 'Home', coach: 'Challenges', inbox: 'Wall', ai: 'Ask AI', build: 'Projects', wall: 'Wall', family: 'Family', me: 'Me', share: 'Wall' };
function askBox() {
  const a = S.ask, eg = isParent() ? 'e.g. Get Jo to cook tea on Sunday for 30 points' : little() ? 'Tell me something' : 'e.g. I finished my challenge, it went well';
  return `<form class="box ask" id="askF"><label for="askIn"><b>What do you need?</b></label>
   <div class="askrow"><textarea id="askIn" rows="1" maxlength="1500" placeholder="${eg}">${esc(a.text)}</textarea>
    ${mic('askIn')}
    <button class="btn acc" ${a.busy ? 'disabled' : ''}>${a.busy ? 'Working…' : 'Go'}</button></div>
   ${isParent() ? '' : `<p class="muted" style="margin:6px 0 0">${esc(parentNames())} can see what you ask here.</p>`}
   <div aria-live="polite">${a.reply ? `<p style="margin:12px 0 0;white-space:pre-wrap">${esc(a.reply)}</p>` : ''}</div>
   ${a.actions.length ? `<div class="list">${a.actions.map(askAction).join('')}</div>` : ''}
   ${a.actions.length > 1 ? `<button type="button" class="btn acc" style="margin-top:10px" data-act="askall">Do all ${a.actions.length}</button>` : ''}
   ${a.reply && !a.actions.length ? '<button type="button" class="btn ghost sm" style="margin-top:8px" data-act="askclear">Clear</button>' : ''}</form>`;
}
function askAction(x, i) {
  const c = S.challenges.find((y) => y.id === x.challenge_id), p = S.posts.find((y) => y.id === x.post_id);
  const what = { set_challenge: `Set a challenge for ${M(x.member_id).name}`, mark_done: `Mark done: ${c?.title || 'challenge'}`, reply: `Reply to ${M(p?.from_member).name}`,
    post: `Post to ${x.share === 'private' ? 'just me' : x.share === 'family' ? 'the whole family' : parentNames()}`, plan_project: 'Plan a family project', open: `Open ${TABNAME[x.tab]}` }[x.type];
  const words = x.type === 'set_challenge' ? x.title : x.text;
  return `<div class="item"><div class="row between"><b>${esc(what)}</b>${x.type === 'set_challenge' ? `<span class="row">${lvTag(x.level)}<span class="pts">${x.pts} pts</span></span>` : ''}</div>
   ${x.type === 'open' ? '' : `<textarea id="askw${i}" rows="2" maxlength="${x.type === 'set_challenge' ? 200 : x.type === 'mark_done' ? 500 : 2000}" aria-label="Wording" ${x.type === 'mark_done' ? 'placeholder="How did it go? (optional)"' : ''} style="min-height:52px;margin-top:6px">${esc(words)}</textarea>`}
   <div class="row" style="margin-top:8px"><button type="button" class="btn" data-act="askdo" data-i="${i}">Do it</button><button type="button" class="btn ghost" data-act="askskip" data-i="${i}">No thanks</button></div></div>`;
}
async function askSend(text) {
  text = String(text || '').trim(); if (!text) return toast('Say or type what you need first');
  if (S.ask.busy) return;
  S.ask = { text, reply: '', actions: [], busy: true }; render(true);
  try {
    const j = await fn('assist', { text }, 'loop-assist');
    S.ask = { text: '', reply: j.reply, actions: j.actions || [], busy: false };
    if (S.ask.actions.length === 1 && S.ask.actions[0].type === 'open') { const t = S.ask.actions[0].tab; S.ask = { text: '', reply: '', actions: [], busy: false }; return go(t); }
  } catch (e) { S.ask = { text, reply: '', actions: [], busy: false }; toast(e.message); }
  render();
}
/* Runs as the signed-in person, so the database decides what's allowed. */
async function askRun(x, words) {
  if (x.type === 'set_challenge') {
    const { data, error } = await sb.from('challenges').insert({ to_member: x.member_id, title: words || x.title, why: x.why || null, level: x.level, pts: x.pts, from_label: S.me.name }).select('id').single();
    if (error) throw error; notify('challenge', data.id); return `Sent to ${M(x.member_id).name}`;
  }
  if (x.type === 'mark_done') {
    const { data, error } = await sb.from('challenges').update({ status: 'done', note: words || null, done_at: new Date().toISOString() }).eq('id', x.challenge_id).select('pts');
    if (error) throw error; if (!data.length) throw new Error('That challenge isn\'t there any more'); return `Done, +${data[0].pts} points`;
  }
  if (x.type === 'reply') {
    if (!words) throw new Error('Write the reply first');
    const { data, error } = await sb.from('replies').insert({ post_id: x.post_id, text: words, with_ai: words === x.text }).select('id').single();
    if (error) throw error; notify('reply', data.id); return 'Reply sent';
  }
  if (x.type === 'post') {
    if (!words) throw new Error('Write something first');
    const { data, error } = await sb.from('posts').insert({ kind: x.kind, text: words, share: x.share }).select('id').single();
    if (error) throw error; notify('post', data.id); return 'Posted';
  }
  if (x.type === 'plan_project') { S.plan = await fn('project_plan', { idea: words || x.text }, 'loop-ai'); return 'Plan ready'; }
}
const askWords = (i) => $(`#askw${i}`)?.value.trim() ?? '';
let hearing = null;
/* Talking fills the box it sits beside. Only the assistant and Ask AI send it on; anything the family would see waits for a tap. */
function talk(b) {
  if (hearing) return hearing.stop();
  const field = b.dataset.for, before = field === 'askIn' || field === 'chatIn' ? '' : val('#' + field);
  const r = new Speech(); let said = ''; hearing = r; hush();
  if (field === 'chatIn' && window.speechSynthesis) speechSynthesis.speak(new SpeechSynthesisUtterance('')); // iPhones only allow speaking after a tap
  r.lang = 'en-GB'; r.interimResults = true; b.classList.add('on'); orbSay();
  const typeInstead = (why) => { toast(why); $('#' + field)?.focus(); };
  r.onresult = (e) => { said = [...e.results].map((x) => x[0].transcript).join(' '); const t = $('#' + field); if (t) t.value = [before, said].filter(Boolean).join(' '); };
  r.onerror = (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') typeInstead('The microphone isn\'t allowed. Use the mic on your keyboard instead.'); else if (e.error !== 'aborted') toast('I didn\'t catch that. Try again.'); said = ''; };
  r.onend = () => {
    hearing = null; document.querySelectorAll('.mic.on,.orb.on').forEach((x) => x.classList.remove('on')); orbSay();
    if (!said.trim()) return;
    if (field === 'askIn') askSend(said); else if (field === 'chatIn') busy(null, () => chatSend(said, true));
  };
  try { r.start(); } catch { hearing = null; b.classList.remove('on'); orbSay(); typeInstead('Talking isn\'t working on this phone. Use the mic on your keyboard.'); }
}
/* Reading answers aloud. */
let speaking = null;
function hush() { if (speaking === null) return; speaking = null; speechSynthesis.cancel(); sayButtons(); }
/* key is a chat bubble's number, or "story". */
function say(key) {
  const text = key === 'story' ? S.famStory?.text : S.chat[key]?.content;
  if (!window.speechSynthesis || !text) return;
  if (speaking === key) return hush();
  hush(); speaking = key;
  const parts = text.replace(/[*_#`>]/g, '').match(/[^.!?]+[.!?]*\s*/g) || [text]; // sentence by sentence, as some phones cut long speech off
  parts.forEach((t, i) => { const u = new SpeechSynthesisUtterance(t); u.lang = 'en-GB'; const end = () => { if (speaking === key && i === parts.length - 1) { speaking = null; sayButtons(); } }; u.onend = end; u.onerror = end; speechSynthesis.speak(u); });
  sayButtons();
}
const orbWords = () => hearing ? 'Listening. Tap when you\'re done' : S.thinking ? 'Thinking…' : typeof speaking === 'number' ? 'Tap to reply' : 'Tap and talk';
function orbSay() { const t = $('#orbSay'); if (t) t.textContent = orbWords(); }
function sayButtons() { document.querySelectorAll('[data-act="say"]').forEach((b) => { b.textContent = b.dataset.i === String(speaking) ? 'Stop' : b.dataset.i === 'story' ? 'Play the story' : 'Read aloud'; }); $('.orb')?.classList.toggle('speaking', typeof speaking === 'number'); orbSay(); }
async function chatSend(message, spoken) {
  if (!message || S.thinking) return;
  hush(); S.chat.push({ role: 'user', content: message }); S.thinking = true; const box = $('#chatIn'); if (box) box.value = ''; render();
  try { const j = await fn('chat', { message, thread_id: S.thread }, 'loop-ai'); S.thread = j.thread_id; S.chat.push({ role: 'assistant', content: j.reply }); await loadThreads(); }
  catch (e) { S.chat.pop(); S.thinking = false; render(); const t = $('#chatIn'); if (t) t.value = message; throw e; }
  S.thinking = false; render();
  if (spoken && S.tab === 'ai' && !document.hidden) say(S.chat.length - 1);
}

/* ---------- the loop: everyone in the family, lit up when they've been on this week ---------- */
const HUES = ['#ff7a59', '#f25fa8', '#a77bff', '#5aa9ff', '#36cfc0', '#ffc24b', '#8bd450', '#ff9d6e'];
const inLoop = (m) => m.id === S.me.id || Date.now() - new Date(m.last_seen) < 7 * DAY;
function familyLoop() {
  const all = [...S.members].sort((a, b) => (a.created_at < b.created_at ? -1 : 1)).slice(0, 12), n = all.length; if (n < 2) return '';
  const on = all.filter(inLoop).length, p = all.find((m) => m.id === S.person);
  const nodes = all.map((m, i) => {
    const a = (i / n) * 2 * Math.PI - Math.PI / 2;
    return `<button class="node ${inLoop(m) ? 'lit' : ''}" style="left:${50 + 41 * Math.cos(a)}%;top:${50 + 41 * Math.sin(a)}%;--hue:${HUES[i % HUES.length]}" data-act="person" data-id="${m.id}" aria-expanded="${S.person === m.id}" aria-label="${esc(m.id === S.me.id ? 'You' : m.name)}, ${inLoop(m) ? 'in the loop this week' : 'not been on this week'}">${esc([...m.name][0].toUpperCase())}</button>`;
  }).join('');
  const left = 100 * on / n;
  return `<div class="box loop"><div class="ring ${on === n ? 'closed' : ''}"><svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ff7a59"/><stop offset=".55" stop-color="#f25fa8"/><stop offset="1" stop-color="#8a5bff"/></linearGradient></defs><circle cx="50" cy="50" r="41" class="off"/><circle cx="50" cy="50" r="41" class="on" pathLength="100" stroke-dasharray="${left} 100" transform="rotate(-90 50 50)"/></svg>
    <div class="mid"><b>${on} of ${n}</b><span>${on === n ? 'The loop is complete' : 'in the loop this week'}</span></div>${nodes}</div>${p ? personCard(p) : ''}</div>`;
}
const freshStory = () => S.famStory && Date.now() - new Date(S.famStory.created_at) < 7 * DAY ? S.famStory : null;
/* Sunday's recap of the week, made from what everyone could already see. */
function storyWeek() {
  const x = freshStory();
  if (!x) return isParent() && S.members.length > 1 ? `<div class="box"><h2>Family story</h2><p class="muted">Every Sunday evening, a short recap of the week for everyone to hear. It uses wins and ideas shared with the whole family, and how many challenges people finished.</p><button class="btn ghost" data-act="makestory">Make one now</button></div>` : '';
  return `<div class="box famstory" id="famstory"><h2>This week's family story</h2>
   ${window.speechSynthesis ? `<button class="btn play" data-act="say" data-i="story">${speaking === 'story' ? 'Stop' : 'Play the story'}</button>` : ''}
   <details ${window.speechSynthesis ? '' : 'open'}><summary>Read it</summary><p style="white-space:pre-wrap">${esc(x.text)}</p>${isParent() ? '<button class="btn ghost sm" data-act="delstoryweek">Remove for everyone</button>' : ''}</details></div>`;
}
function personCard(m) {
  const likes = Object.entries(m.interests || {}), love = likes.filter(([, v]) => v === 'love').map(([k]) => k).slice(0, 4), self = m.id === S.me.id;
  const win = S.posts.find((p) => p.from_member === m.id && p.kind === 'win');
  return `<div class="item" id="person"><div class="row between"><h3>${esc(self ? 'You' : m.name)}</h3><button class="btn ghost sm" data-act="person" data-id="${m.id}">Close</button></div>
   <p class="muted" style="margin:4px 0">${love.length ? 'Loves ' + esc(love.join(', ').toLowerCase()) : self ? 'Pick what you like so your challenges suit you.' : 'Hasn\'t picked what they like yet.'}</p>
   ${win ? `<p style="margin:6px 0">Latest win: ${esc(win.text.slice(0, 120))}</p>` : ''}
   <div class="row" style="margin-top:8px">${self ? '<button class="btn acc" data-go="me/likes">What I\'m into</button>' : `<button class="btn acc" data-act="together" data-id="${m.id}">Ideas for us two</button>${isParent() ? `<button class="btn ghost" data-go="set/${m.id}">Set a challenge</button>` : ''}`}</div></div>`;
}
/* A little cheer when something's finished. */
function celebrate() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  navigator.vibrate?.(40);
  const d = document.createElement('div'); d.className = 'burst'; d.setAttribute('aria-hidden', 'true');
  d.innerHTML = [...Array(18).keys()].map((i) => `<i style="--a:${i * 20}deg;--d:${90 + (i % 3) * 45}px;background:${HUES[i % HUES.length]}"></i>`).join('');
  document.body.append(d); setTimeout(() => d.remove(), 1200);
}
function vCoach() {
  const open = S.challenges.filter((c) => c.status === 'open'), done = S.challenges.filter((c) => c.status === 'done').slice(0, 10);
  if (S.members.length < 2) return `<div class="box"><h2>Challenges</h2><p>Add someone to your family first, then you can set them a challenge.</p><button class="btn acc" data-go="family/addOne">Add your family</button></div>`;
  return `<div class="box"><h2>Tell the coach</h2>
   <p class="muted">Say what's on your mind about the family. The AI suggests challenges sized to each person's age and interests. Nothing goes out until you send it.</p>
   <div class="askrow"><textarea id="coachIn" placeholder="e.g. The boys are on the Xbox all weekend. I want them outdoors, and one of them learning to handle money."></textarea>${mic('coachIn')}</div>
   <div class="row" style="margin-top:8px"><button class="btn acc" data-act="coach">Suggest challenges</button><button class="btn" data-act="stretch">Stretch everyone</button></div>
   <p class="muted" style="margin:8px 0 0">“Stretch everyone” needs no typing: it uses what each person loves, what they're curious about and what they've been finishing, then nudges them one step further.</p>
   <div class="list">${S.drafts.map((d, i) => `<div class="item"><div class="row between"><b>${esc(M(d.to).name)}</b><span class="row">${lvTag(d.level)}<span class="pts">${d.pts} pts</span></span></div>
     <input data-dt="${i}" value="${esc(d.title)}" aria-label="Challenge" style="margin:6px 0"><div class="muted">${esc(d.why || '')}</div>
     <div class="row" style="margin-top:6px"><button class="btn" data-act="senddraft" data-i="${i}">Send to ${esc(M(d.to).name)}</button><button class="btn ghost" data-act="bindraft" data-i="${i}">Bin it</button></div></div>`).join('')}
   ${S.drafts.length > 1 ? `<button class="btn acc" data-act="sendall">Send all ${S.drafts.length}</button>` : ''}</div></div>
   <div class="box" id="setOne"><h2>Set one yourself</h2>
    <label class="f" for="mTo">For</label><select id="mTo">${memberOptions(S.setFor)}</select>
    <label class="f" for="mTitle">Challenge</label><input id="mTitle" maxlength="200" placeholder="e.g. Cook breakfast for Nana on Saturday">
    <div class="row" style="margin-top:8px"><select id="mLv" style="flex:1">${Object.keys(LV).map((k) => `<option value="${k}">${LV[k]}</option>`).join('')}</select><input id="mPts" type="number" min="5" max="100" value="20" style="flex:1" aria-label="Points"></div>
    <button class="btn" style="margin-top:8px" data-act="manual">Send challenge</button></div>
   ${open.length ? `<div class="box"><h2>On the go</h2><div class="list">${open.slice(0, 30).map((c) => challengeCard(c, c.to_member === S.me.id)).join('')}</div></div>` : ''}
   ${done.length ? `<details class="box fold"><summary>Finished (${done.length})</summary><div class="list">${done.map((c) => challengeCard(c, false)).join('')}</div></details>` : ''}
   ${vBuild()}`;
}
function vBuild() {
  const pl = S.plan;
  return `<div class="box" id="projects"><h2>Family project</h2><p class="muted">A bigger project with a role for everyone, and AI as a teammate on each step.</p>
   <div class="askrow"><textarea id="projIn" placeholder="e.g. Make and sell Christmas gift bags from clearance finds"></textarea>${mic('projIn')}</div>
   <div class="row" style="margin-top:8px"><button class="btn acc" data-act="plan">Plan it with AI</button></div>
   ${pl ? `<div class="item" style="margin-top:10px"><h3>${esc(pl.title)}</h3><p style="margin:6px 0">${esc(pl.goal)}</p><ul>${(pl.roles || []).map((r) => `<li><b>${esc(M(r.member).name)}:</b> ${esc(r.role)}</li>`).join('')}</ul>
     <div class="row"><button class="btn" data-act="saveplan">Start this project</button><button class="btn ghost" data-act="binplan">Bin it</button></div></div>` : ''}</div>
   ${S.projects.length ? `<div class="box"><h2>Your projects</h2><div class="list">${S.projects.map(projectCard).join('')}</div></div>` : ''}`;
}
function vFamily() {
  const vc = S.viewChats;
  return `<div class="box"><h2>Your family</h2><div class="list">${S.members.map((m) => `<div class="item"><div class="row between"><b>${esc(m.name)}</b><span class="muted">${ROLE[m.role]}${m.age ? ', ' + m.age : ''}</span></div>
     <div class="muted">Username: ${esc(m.username)} · seen ${ago(m.last_seen)} · ${ptsOf(m.id)} pts</div>
     ${m.id !== S.me.id && S.status && !S.status.on.includes(m.id) ? '<div class="muted">Notifications not on yet. Open The Loop on their phone and tap “Turn on notifications”.</div>' : ''}
     ${m.id !== S.me.id ? `<div class="row" style="margin-top:6px"><button class="btn ghost sm" data-act="sharelogin" data-id="${m.id}">Send link</button><button class="btn ghost sm" data-act="viewchats" data-id="${m.id}">AI chats</button><button class="btn ghost sm" data-act="resetpw" data-id="${m.id}">New PIN</button><button class="btn ghost sm" data-act="remove" data-id="${m.id}">Remove</button></div>` : ''}</div>`).join('')}</div></div>
   ${vc ? `<div class="box" id="chats"><div class="row between"><h2>${esc(M(vc.id).name)}'s AI chats</h2><button class="btn ghost sm" data-act="closechats">Close</button></div>
     ${vc.threads.length ? vc.threads.map((t) => `<details class="item" ${vc.open === t.id ? 'open' : ''}><summary>${esc(t.title)} <span class="muted">· ${ago(t.created_at)}</span></summary><div class="chat">${(vc.msgs[t.id] || []).map((x) => `<div class="bubble ${x.role}" ${x.flagged ? 'style="outline:3px solid var(--acc)"' : ''}>${esc(x.content)}</div>`).join('')}</div></details>`).join('') : '<p class="muted">No AI chats yet.</p>'}</div>` : ''}
   <div class="box" id="addOne"><h2>Add someone</h2>
    ${S.newLogin ? `<div class="item"><b>${esc(S.newLogin.name)} is ready to sign in</b><p style="margin:6px 0">Username: <b>${esc(S.newLogin.username)}</b>. Tell them their PIN yourself.</p><button class="btn acc" data-act="sharelogin" data-id="${S.newLogin.id}">Send them the link</button></div>` : ''}
    <label class="f" for="aName">Name they go by</label><input id="aName" maxlength="40" placeholder="e.g. Sam or Nana">
    <label class="f" for="aRole">They are a</label><div class="row"><select id="aRole" style="flex:1">${Object.keys(ROLE).map((k) => `<option value="${k}" ${k === 'child' ? 'selected' : ''}>${ROLE[k]}</option>`).join('')}</select><input id="aAge" type="number" min="1" max="120" placeholder="Age" aria-label="Age" style="flex:1"></div>
    <label class="f" for="aUser">Username to sign in with</label><input id="aUser" autocapitalize="none" maxlength="30" placeholder="Fills in from their name">
    <label class="f" for="aPw">PIN (6 or more numbers or letters)</label><input id="aPw" autocomplete="off" placeholder="Something they'll remember">
    <button class="btn acc" style="margin-top:10px" data-act="addmember">Add to family</button></div>
   ${S.status?.code ? `<div class="box"><h2>Invite another family to try it</h2><p class="muted">They get their own private space. They can't see your family and you can't see theirs. Their AI use goes on your bill.</p><p>Family code: <b>${esc(S.status.code)}</b></p><button class="btn" data-act="invite">Send an invite</button></div>` : ''}`;
}

/* ---------- member views ---------- */
function vToday() {
  const mine = S.challenges.filter((c) => c.to_member === S.me.id);
  const open = mine.filter((c) => c.status === 'open'), done = mine.filter((c) => c.status === 'done').slice(0, 10);
  const projs = S.projects.filter((p) => p.status !== 'done' && (p.roles || []).some((r) => r.member === S.me.id));
  const gone = sorted(), news = S.replies.filter((x) => x.author !== S.me.id && new Date(x.created_at) > Date.now() - 7 * DAY && !gone.includes(x.id) && S.posts.some((p) => p.id === x.post_id && p.from_member === S.me.id))
    .map((x) => ({ go: `post/${x.post_id}`, seen: x.id, tone: 'win', title: `${M(x.author).name} replied to you`, text: x.text.slice(0, 110) }));
  return `${startCard()}${freshStory() ? storyWeek() : ''}${familyLoop()}${askBox()}${news.length ? `<div class="box"><h2>New for you</h2><div class="list">${news.map(goRow).join('')}</div></div>` : ''}
   <div class="box"><div class="row between"><h2>${little() ? 'Your jobs' : 'Your challenges'}</h2><span class="pts" style="font-size:22px">${ptsOf(S.me.id)} pts</span></div>
   ${little() ? '<p class="muted">Ask a grown-up to help you tick them off.</p>' : ''}
   <div class="list">${open.map((c) => challengeCard(c, true)).join('') || '<p class="muted">Nothing new right now. Tell the family something on the Wall.</p>'}</div></div>
   ${questionCard()}
   ${projs.length ? `<div class="box"><h2>Your projects</h2><div class="list">${projs.map(projectCard).join('')}</div></div>` : ''}
   ${done.length ? `<div class="box"><h2>Done</h2><div class="list">${done.map((c) => challengeCard(c, true)).join('')}</div></div>` : ''}`;
}
function vAI() {
  const w = S.whatif;
  return `${!isParent() ? `<p class="notice">${esc(parentNames())} can see your AI chats. That's so they can help, not to spy.</p>` : ''}
   <div class="box talkbox"><div class="row between"><h2>Ask AI</h2>${S.chat.length ? '<button class="btn ghost sm" data-act="newchat">New chat</button>' : ''}</div>
    ${S.threads.length && !S.thread && !S.chat.length ? `<div class="chips">${S.threads.slice(0, 5).map((t) => `<button class="chip" data-act="openthread" data-id="${t.id}">${esc(t.title.slice(0, 30))}</button>`).join('')}</div>` : ''}
    <div class="chat" aria-live="polite">${S.chat.map((x, i) => `<div class="bubble ${x.role}">${esc(x.content.replace(/\*\*/g, ''))}${x.role === 'assistant' && window.speechSynthesis ? `<button class="saybtn" data-act="say" data-i="${i}">${i === speaking ? 'Stop' : 'Read aloud'}</button>` : ''}</div>`).join('') || `<p class="muted">Ask for help with a problem, a plan, homework you're stuck on, or an idea. It'll help you work it out rather than doing it for you.</p>`}${S.thinking ? '<div class="bubble assistant dots" aria-label="Thinking"><i></i><i></i><i></i></div>' : ''}<span id="chatEnd"></span></div>
    ${Speech ? `<button class="orb ${hearing ? 'on' : ''} ${S.thinking ? 'thinking' : ''} ${S.chat.length ? 'small' : ''}" data-act="talk" data-for="chatIn" aria-labelledby="orbSay" ${S.thinking ? 'disabled' : ''}>${MIC}</button><p id="orbSay" class="orbsay">${orbWords()}</p>` : '<p class="muted">To talk instead of typing, use the microphone on your keyboard.</p>'}
    <div class="askrow"><textarea id="chatIn" rows="1" maxlength="1500" aria-label="Your question" placeholder="${Speech ? 'Or type it here' : 'Type your question'}"></textarea><button class="btn acc" data-act="send" ${S.thinking ? 'disabled' : ''}>Send</button></div>
    ${S.thread && S.chat.length >= 2 ? `<button class="btn ghost sm" style="margin-top:10px" data-act="story">Make a “How we did it” card</button>` : ''}</div>
   <div class="box"><h2>What if…?</h2><p class="muted">Got a wild idea? See how it could actually happen.</p>
    <div class="askrow"><textarea id="wiIn" rows="2" maxlength="800" aria-label="Your wild idea" placeholder="e.g. What if I started my own YouTube channel about football skills?"></textarea>${mic('wiIn')}</div>
    <div class="row" style="margin-top:8px"><button class="btn acc" data-act="whatif">Show me how</button></div>
    ${w ? `<div class="item" style="margin-top:10px"><h3>${esc(w.title)}</h3><ol class="steps">${(w.steps || []).map((x) => `<li><b>${esc(x.title)}</b>: ${esc(x.how)}</li>`).join('')}</ol>
      <p><b>Today:</b> ${esc(w.first_step)}</p><div class="row"><button class="btn" data-act="sharewi">Share with the family</button><button class="btn ghost" data-act="binwi">Clear</button></div></div>` : ''}</div>`;
}
function vWall() {
  const seen = S.posts.filter((p) => p.kind !== 'answer' || p.id === S.openPost), waits = (p) => p.kind === 'problem' && p.from_member !== S.me.id && !S.replies.some((x) => x.post_id === p.id && x.author !== p.from_member);
  const list = [...seen].sort((a, b) => waits(b) - waits(a)), at = Math.max(20, list.findIndex((p) => p.id === S.openPost) + 1);
  return `<div class="box"><h2>${little() ? 'Tell the family' : 'Share something'}</h2>
   <div class="row" role="radiogroup" aria-label="What is it?">${['win', 'idea', 'problem'].map((k, i) => `<label class="tag ${k} pick"><input type="radio" name="kind" value="${k}" ${i === 0 ? 'checked' : ''}>${KIND[k]}</label>`).join('')}</div>
   <div class="askrow"><textarea id="postIn" rows="2" maxlength="2000" aria-label="What's going on?" placeholder="What's going on?"></textarea>${mic('postIn')}</div>
   <label class="f" for="shareSel">Who can see it</label>
   <select id="shareSel"><option value="parents">${isParent() ? 'Just parents' : esc(parentNames())}</option><option value="family" ${isParent() ? 'selected' : ''}>The whole family</option><option value="private">Just me (a note to myself)</option></select>
   <div class="row" style="margin-top:8px"><button class="btn acc" data-act="post">Share</button></div></div>
   <div class="box"><h2>What's been shared</h2><div class="list">${list.slice(0, at).map(postCard).join('') || '<p class="muted">Nothing yet. Be the first.</p>'}</div></div>
   <div class="box"><div class="row between"><h2>How we did it</h2><button class="btn ghost sm" data-act="togglestory">Add one</button></div>
   <p class="muted">The steps behind something you made or solved.</p>
   <div id="storyForm" hidden><label class="f" for="stT">What did you make or solve?</label><input id="stT" maxlength="120">
    <label class="f" for="stS">Steps (one per line)</label><textarea id="stS" placeholder="First I…&#10;Then I…"></textarea>
    <label class="f" for="stR">Result</label><input id="stR" maxlength="1000"><button class="btn acc" style="margin-top:8px" data-act="savestory">Share it</button></div>
   <div class="list">${S.stories.map(storyCard).join('')}</div></div>`;
}
function vMe() {
  const it = S.me.interests || {};
  const st = pushState();
  return `<div class="box" id="likes"><h2>${little() ? 'Things I like' : 'What I\'m into'}</h2><p class="muted">Tap once: I love it. Tap again: I'd like to try it. Again to clear. Challenges are picked from these.</p>
   <div class="chips">${TOPICS.map((k) => { const v = it[k] || ''; return `<button class="chip ${v}" data-act="topic" data-k="${esc(k)}" aria-label="${esc(k)}: ${v === 'love' ? 'love it' : v === 'curious' ? 'want to try' : 'not set'}">${v === 'curious' ? '? ' : ''}${esc(k)}</button>`; }).join('')}</div></div>
   ${(() => { const mine = S.posts.filter((p) => p.kind === 'answer' && p.from_member === S.me.id); return mine.length ? `<div class="box"><h2>My question answers</h2><p class="muted">Tap one to change who sees it, or delete it.</p><div class="list">${mine.map((p) => `<div class="gorow"><button class="gomain" data-go="post/${p.id}"><b>${esc(p.text)}</b><span>${esc(seenBy(p))} · ${ago(p.created_at)}</span></button></div>`).join('')}</div></div>` : ''; })()}
   <div class="box"><h2>Notifications</h2>
    <p class="muted">${st === 'on' ? 'On for this phone.' : PUSH_HELP[st]}</p>
    <label class="row" style="margin:8px 0"><input type="checkbox" id="nOn" ${S.me.notify !== false ? 'checked' : ''} style="width:22px;height:22px"> Send me notifications</label>
    <p class="muted" style="margin:0 0 6px">You'll hear when someone sets you something, replies, or shares a win. At most one friendly reminder a day. Anything in your quiet time waits until it ends.</p><div class="row"><span>Quiet from</span><select id="qS" style="width:auto">${[...Array(24).keys()].map((h) => `<option value="${h}" ${h === (S.me.quiet_start ?? 21) ? 'selected' : ''}>${String(h).padStart(2, '0')}:00</option>`).join('')}</select>
     <span>to</span><select id="qE" style="width:auto">${[...Array(24).keys()].map((h) => `<option value="${h}" ${h === (S.me.quiet_end ?? 7) ? 'selected' : ''}>${String(h).padStart(2, '0')}:00</option>`).join('')}</select></div>
    <div class="row" style="margin-top:10px">${st === 'ask' ? '<button class="btn acc" data-act="pushon">Turn on for this phone</button>' : ''}<button class="btn" data-act="savenotif">Save</button><button class="btn ghost" data-act="pushtest">Send me a test</button></div></div>
   <div class="box"><h2>Look</h2><div class="chips">${[['dark', 'Dark'], ['light', 'Light'], ['auto', 'Match my phone']].map(([v, t]) => `<button class="chip ${(lsGet('loop.look') || 'dark') === v ? 'love' : ''}" data-act="look" data-v="${v}" aria-pressed="${(lsGet('loop.look') || 'dark') === v}">${t}</button>`).join('')}</div></div>
   <div class="box"><h2>Change my password or PIN</h2><input id="newPw" type="password" autocomplete="new-password" placeholder="6+ characters"><button class="btn" style="margin-top:8px" data-act="mypw">Save</button></div>
   <div class="box"><button class="btn ghost" data-act="signout">Sign out</button><p class="muted">${standalone() ? '' : 'To add The Loop to your home screen: on iPhone tap Share then “Add to Home Screen”; on Android tap ⋮ then “Add to Home screen”.'}</p></div>`;
}

/* ---------- actions ---------- */
async function openThread(id) {
  S.thread = id;
  const { data } = await sb.from('ai_messages').select('role,content,created_at').eq('thread_id', id).order('created_at');
  S.chat = data || []; render();
}
async function loadThreads() {
  const { data } = await sb.from('ai_threads').select('*').eq('member_id', S.me.id).order('created_at', { ascending: false }).limit(20);
  S.threads = data || [];
}
const val = (sel) => ($(sel)?.value || '').trim();

const actions = {
  async done(b) { const c = S.challenges.find((x) => x.id === b.dataset.id); const note = $(`[data-note="${c.id}"]`)?.value.trim() || null;
    const { error } = await sb.from('challenges').update({ status: 'done', note, done_at: new Date().toISOString() }).eq('id', c.id);
    if (error) throw error; notify('done', c.id); celebrate(); toast(`+${c.pts} points!`); await refresh(); },
  answer() { const text = val('#qIn'); if (!text) return toast('Write your answer first'); S.pick = { text, question: todaysQuestion(), who: new Set() }; $('#qIn').value = ''; render(true); },
  pickwho(b) { const p = S.posts.find((x) => x.id === b.dataset.id); S.pick = { id: p.id, text: p.text, who: new Set(others().filter((m) => p.share === 'family' || (p.share === 'parents' && m.role === 'parent') || (p.seen_by || []).includes(m.id)).map((m) => m.id)) }; render(true); },
  pickall() { S.pick.who = new Set(S.pick.who.size === others().length ? [] : others().map((m) => m.id)); render(); },
  pickcancel() { S.pick = null; render(true); },
  async picksave() {
    const { id, text, question, who } = S.pick, all = others().every((m) => who.has(m.id));
    const seen = all ? { share: 'family', seen_by: [] } : { share: 'private', seen_by: others().filter((m) => who.has(m.id)).map((m) => m.id) };
    const { error } = id ? await sb.from('posts').update(seen).eq('id', id) : await sb.from('posts').insert({ kind: 'answer', text, question, ...seen });
    if (error) throw error;
    S.pick = null; toast(id ? 'Saved' : 'Shared'); await refresh(true);
  },
  openreply(b) { S.openPost = b.dataset.id; S.focus = `post-${b.dataset.id}`; const back = holdFields(); render(); const on = document.activeElement; back(); on?.focus?.({ preventScroll: true }); },
  async quick(b) { const { data, error } = await sb.from('replies').insert({ post_id: b.dataset.id, text: b.dataset.t }).select('id').single(); if (error) throw error; notify('reply', data.id); toast('Sent'); await refresh(true); },
  async delpost(b) { if (b.dataset.sure !== '1') { b.dataset.sure = '1'; setTimeout(() => { b.textContent = 'Tap again to delete'; }); return; } const { error } = await sb.from('posts').delete().eq('id', b.dataset.id); if (error) throw error; await refresh(true); },
  snooze(b) { lsSet(`loop.snooze.${b.dataset.k}.${S.me.id}`, String(Date.now())); render(true); },
  async install() { const i = installer; installer = null; await i.prompt(); render(true); },
  async sharelogin(b) { const m = M(b.dataset.id); await send(`${m.name}, here's The Loop, our family app: ${HOME}#join/${m.username}\n\nYour username is ${m.username}. Ask me for your PIN.`); },
  async invite() { await send(`Come and try The Loop, a private app for families: ${HOME}#newfamily\n\nYour family code is ${S.status.code}.`); },
  async undone(b) { const { error } = await sb.from('challenges').update({ status: 'open', done_at: null }).eq('id', b.dataset.id); if (error) throw error; toast('Back on your list'); await refresh(true); },
  sorted(b) { markSorted(b.dataset.key); render(true); },
  talk(b) { talk(b); },
  askclear() { S.ask = { text: '', reply: '', actions: [], busy: false }; render(); },
  askskip(b) { const i = +b.dataset.i; S.ask.actions = S.ask.actions.map((x, j) => reword(x, j)).filter((_, j) => j !== i); if (!S.ask.actions.length) S.ask.reply = ''; render(); },
  async askdo(b) { const i = +b.dataset.i, x = S.ask.actions[i];
    if (x.type === 'open') { S.ask = { text: '', reply: '', actions: [], busy: false }; return go(x.tab); }
    toast(await askRun(x, askWords(i))); S.ask.actions = S.ask.actions.map(reword).filter((_, j) => j !== i); if (!S.ask.actions.length) S.ask.reply = '';
    if (x.type === 'plan_project') return go('build'); await refresh(); },
  async askall() { S.ask.actions = S.ask.actions.map(reword); let plan = false, n = 0;
    try { while (S.ask.actions.length) { const x = S.ask.actions[0]; if (x.type !== 'open') { await askRun(x, x.type === 'set_challenge' ? x.title : x.text); n++; } plan = plan || x.type === 'plan_project'; S.ask.actions.shift(); } S.ask.reply = ''; toast(`All ${n} done`); }
    finally { await refresh(); } if (plan) go('build'); },
  async delch(b) { await sb.from('challenges').delete().eq('id', b.dataset.id); await refresh(); },
  async post() { const text = val('#postIn'); if (!text) return toast('Write something first');
    const kind = document.querySelector('input[name=kind]:checked')?.value || 'idea';
    const { data: np, error } = await sb.from('posts').insert({ kind, text, share: val('#shareSel') || 'parents' }).select('id').single(); if (error) throw error; notify('post', np.id); toast('Posted'); await refresh(); },
  async reply(b) { const ta = $(`[data-rt="${b.dataset.id}"]`), text = ta.value.trim(); if (!text) return;
    const { data: nr, error } = await sb.from('replies').insert({ post_id: b.dataset.id, text, with_ai: ta.dataset.ai === '1' }).select('id').single(); if (error) throw error; notify('reply', nr.id); S.openPost = null; ta.value = ''; ta.dataset.ai = ''; toast('Reply sent'); await refresh(true); },
  async draft(b) { const ta = $(`[data-rt="${b.dataset.id}"]`); const j = await fn('draft_reply', { post_id: b.dataset.id }, 'loop-ai'); ta.value = j.reply || ''; ta.dataset.ai = '1'; ta.focus(); },
  async starters() { const j = await fn('starters', {}, 'loop-ai'); $('#startOut').innerHTML = `<ul>${(j.starters || []).map((s) => `<li style="margin:6px 0"><b>${esc(s.who)}:</b> “${esc(s.line)}”</li>`).join('')}</ul>`; },
  async coach() { const text = val('#coachIn'); if (!text) return toast('Type what\'s on your mind first'); const j = await fn('coach', { text }, 'loop-ai'); addDrafts(j.challenges); },
  async stretch() { const j = await fn('coach', { stretch: true }, 'loop-ai'); addDrafts(j.challenges); },
  async senddraft(b) { await sendDraft(+b.dataset.i); S.drafts.splice(+b.dataset.i, 1); await refresh(); },
  async sendall() { for (let i = 0; i < S.drafts.length; i++) await sendDraft(i); S.drafts = []; toast('All sent'); await refresh(); },
  bindraft(b) { S.drafts.splice(+b.dataset.i, 1); render(); },
  async manual() { const title = val('#mTitle'); if (!title) return toast('Write the challenge first');
    const { data: nc, error } = await sb.from('challenges').insert({ to_member: val('#mTo'), title, level: val('#mLv'), pts: Math.max(0, Math.min(100, +val('#mPts') || 20)), from_label: S.me.name }).select('id').single();
    if (error) throw error; notify('challenge', nc.id); toast('Sent'); await refresh(); },
  async plan() { const idea = val('#projIn'); if (!idea) return toast('Describe the project first'); S.plan = await fn('project_plan', { idea }, 'loop-ai'); render(); },
  binplan() { S.plan = null; render(); },
  async saveplan() { const p = S.plan; const { data: npj, error } = await sb.from('projects').insert({ title: String(p.title).slice(0, 120), goal: String(p.goal || '').slice(0, 1000), roles: p.roles, status: 'doing' }).select('id').single(); if (error) throw error; notify('project', npj.id); S.plan = null; toast('Project started'); await refresh(); },
  async role(b) { const p = S.projects.find((x) => x.id === b.dataset.id); const roles = [...p.roles]; roles[+b.dataset.i] = { ...roles[+b.dataset.i], done: b.checked };
    const { error } = await sb.from('projects').update({ roles }).eq('id', p.id); if (error) throw error; await refresh(); },
  async pstatus(b) { await sb.from('projects').update({ status: b.dataset.s }).eq('id', b.dataset.id); await refresh(); },
  async delproj(b) { await sb.from('projects').delete().eq('id', b.dataset.id); await refresh(); },
  async whatif() { const idea = val('#wiIn'); if (!idea) return toast('Type your idea first'); S.whatif = await fn('whatif', { idea }, 'loop-ai'); S.whatif.idea = idea; render(); },
  binwi() { S.whatif = null; render(); },
  async sharewi() { const w = S.whatif; const text = `${w.idea}\n\nHow it could work:\n${(w.steps || []).map((x, i) => `${i + 1}. ${x.title}: ${x.how}`).join('\n')}\n\nFirst step today: ${w.first_step}`;
    const { error } = await sb.from('posts').insert({ kind: 'whatif', text: text.slice(0, 2000), share: 'family' }); if (error) throw error; S.whatif = null; toast('Shared on the wall'); await refresh(); },
  newchat() { hush(); S.thread = null; S.chat = []; render(); },
  async openthread(b) { await openThread(b.dataset.id); },
  async send() { await chatSend(val('#chatIn')); },
  say(b) { say(b.dataset.i === 'story' ? 'story' : +b.dataset.i); },
  async makestory() { await fn('make', {}, 'loop-story'); await refresh(true); document.getElementById('famstory')?.scrollIntoView({ block: 'center' }); },
  async delstoryweek(b) { if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Tap again to remove'; return; } const { error } = await sb.from('family_stories').delete().eq('id', S.famStory.id); if (error) throw error; hush(); toast('Removed for everyone'); await refresh(true); },
  person(b) { S.person = S.person === b.dataset.id ? null : b.dataset.id; render(true); document.querySelector(`.node[data-id="${b.dataset.id}"]`)?.focus({ preventScroll: true }); },
  together(b) { const m = M(b.dataset.id), love = Object.entries(m.interests || {}).filter(([, v]) => v === 'love').map(([k]) => k.toLowerCase()).slice(0, 4);
    S.person = null; S.thread = null; S.chat = []; go('ai'); const t = $('#chatIn'); t.value = `Give me three things ${m.name} and I could do together this week.${love.length ? ` ${m.name} loves ${love.join(', ')}.` : ''}`; t.focus(); },
  look(b) { lsSet('loop.look', b.dataset.v); setLook(); render(true); },
  async story() { const j = await fn('story', { thread_id: S.thread }, 'loop-ai');
    const { error } = await sb.from('stories').insert({ title: String(j.title).slice(0, 120), steps: (j.steps || []).slice(0, 8), result: String(j.result || '').slice(0, 1000) });
    if (error) throw error; toast('Posted to the wall'); S.tab = 'wall'; await refresh(); },
  togglestory() { const f = $('#storyForm'); f.hidden = !f.hidden; },
  async savestory() { const title = val('#stT'); if (!title) return toast('Give it a title');
    const steps = val('#stS').split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 10).map((s) => ({ step: s.slice(0, 300) }));
    const { error } = await sb.from('stories').insert({ title, steps, result: val('#stR') || null }); if (error) throw error; await refresh(); },
  async delstory(b) { await sb.from('stories').delete().eq('id', b.dataset.id); await refresh(); },
  async topic(b) { const it = { ...(S.me.interests || {}) }, k = b.dataset.k, v = it[k];
    if (!v) it[k] = 'love'; else if (v === 'love') it[k] = 'curious'; else delete it[k];
    S.me.interests = it; render(true); const { error } = await sb.from('members').update({ interests: it }).eq('id', S.me.id); if (error) throw error; },
  welcomed() { lsSet(WELCOME + S.me.id, '1'); S.welcome = false; openHash(); },
  async pushon() { await enablePush(); render(true); },
  async savenotif() { const upd = { notify: $('#nOn').checked, quiet_start: +$('#qS').value, quiet_end: +$('#qE').value };
    const { error } = await sb.from('members').update(upd).eq('id', S.me.id); if (error) throw error; Object.assign(S.me, upd); toast('Saved'); },
  async pushtest() { if (pushSupported() && Notification.permission === 'granted') await subscribePush().catch(() => {}); const j = await fn('push_test'); toast(j.sent ? 'Sent — check your notifications' : 'Nothing sent. Turn notifications on for this phone first.'); },
  async mypw() { const p = val('#newPw'); if (p.length < 6) return toast('At least 6 characters'); const { error } = await sb.auth.updateUser({ password: p }); if (error) throw error; toast('Saved'); $('#newPw').value = ''; },
  async signout() { S.welcome = false; // A shared phone mustn't keep getting the last person's messages.
    try { const sub = await (await navigator.serviceWorker?.getRegistration())?.pushManager?.getSubscription(); if (sub) { await fn('push_unsubscribe', { endpoint: sub.endpoint }); await sub.unsubscribe(); lsSet('loop.push.' + S.me.id, 'off'); } } catch {}
    await sb.auth.signOut(); S = { ...S, me: null, tab: null, drafts: [], chat: [], thread: null, threads: [], flagged: [], viewChats: null, whatif: null, plan: null, setFor: null, openPost: null, status: null, newLogin: null, ask: { text: '', reply: '', actions: [], busy: false } }; loginView(); },
  async addmember() { const name = val('#aName'), username = val('#aUser').toLowerCase(), password = val('#aPw');
    if (!name) return toast('Add their name first'); if (!/^[a-z0-9_-]{2,30}$/.test(username)) return toast('Username: 2 or more letters or numbers, no spaces'); if (password.length < 6) return toast('The PIN needs at least 6 numbers or letters');
    try { await fn('add_member', { name, username, password, role: val('#aRole'), age: val('#aAge') || null }); }
    catch (e) { if (!/taken/.test(e.message)) throw e; const next = username.replace(/\d+$/, '').slice(0, 27) + (10 + Math.floor(Math.random() * 90)); $('#aUser').value = next; userTyped = true; throw new Error(`Someone already has “${username}”. Try “${next}”.`); }
    userTyped = false; await load(); S.newLogin = S.members.find((m) => m.username === username) || null; S.focus = 'addOne'; render(); toast(`${name} added`); },
  async resetpw(b) { const box = b.closest('.item'); if (box.querySelector('.pwrow')) return;
    box.insertAdjacentHTML('beforeend', `<div class="row pwrow" style="margin-top:6px"><input placeholder="New PIN (6+)" style="flex:1" data-pw="${b.dataset.id}"><button class="btn sm" data-act="savepw" data-id="${b.dataset.id}">Save</button></div>`); },
  async savepw(b) { const v = $(`[data-pw="${b.dataset.id}"]`).value.trim(); await fn('reset_password', { member_id: b.dataset.id, password: v }); toast(`New PIN saved for ${M(b.dataset.id).name}`); render(); },
  async remove(b) { const box = b.closest('.item'); if (box.querySelector('.confirm')) return;
    box.insertAdjacentHTML('beforeend', `<div class="row confirm" style="margin-top:6px"><span class="err">Remove ${esc(M(b.dataset.id).name)} and all their posts?</span><button class="btn acc sm" data-act="removeyes" data-id="${b.dataset.id}">Yes, remove</button></div>`); },
  async removeyes(b) { await fn('remove_member', { member_id: b.dataset.id }); toast('Removed'); await refresh(); },
  async viewchats(b) { const id = b.dataset.id;
    const { data: threads } = await sb.from('ai_threads').select('*').eq('member_id', id).order('created_at', { ascending: false }).limit(30);
    const { data: msgs } = await sb.from('ai_messages').select('*').eq('member_id', id).order('created_at').limit(600);
    const by = {}; (msgs || []).forEach((m) => (by[m.thread_id] = by[m.thread_id] || []).push(m));
    const flaggedThread = (msgs || []).find((m) => m.flagged)?.thread_id;
    S.viewChats = { id, threads: threads || [], msgs: by, open: flaggedThread }; S.tab = 'family'; S.focus = 'chats'; render(); },
  closechats() { S.viewChats = null; render(); },
};
let userTyped = false;
async function send(text) {
  if (navigator.share) { try { return await navigator.share({ text }); } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text); toast('Copied. Paste it into a message.'); } catch { toast(text); }
}
const reword = (x, i) => { const w = $(`#askw${i}`)?.value.trim(); return w === undefined ? x : x.type === 'set_challenge' ? { ...x, title: w || x.title } : { ...x, text: w }; };
function addDrafts(list) {
  (list || []).forEach((c) => S.drafts.push({ to: c.to, title: String(c.title || '').slice(0, 200), why: String(c.why || '').slice(0, 300), level: LV[c.level] ? c.level : 'stretch', pts: Math.max(5, Math.min(50, +c.pts || 20)) }));
  if (!list?.length) toast('No suggestions came back. Try saying it another way.'); render();
}
async function sendDraft(i) {
  const d = S.drafts[i], title = $(`[data-dt="${i}"]`)?.value.trim() || d.title;
  const { data: nc, error } = await sb.from('challenges').insert({ to_member: d.to, title, why: d.why, level: d.level, pts: d.pts, from_label: S.me.name + ' + AI' }).select('id').single();
  if (error) throw error; notify('challenge', nc.id);
}

document.addEventListener('click', (e) => {
  const tab = e.target.closest('[data-tab]');
  if (tab) { S.setFor = null; return go(tab.dataset.tab); }
  const to = e.target.closest('[data-go]');
  if (to) { if (to.dataset.seen) markSorted(to.dataset.seen); return go(to.dataset.go); }
  const b = e.target.closest('[data-act]'); if (!b || b.tagName === 'INPUT') return;
  const a = actions[b.dataset.act]; if (a) b.dataset.act === 'talk' ? a(b) : busy(b, async () => a(b));
});
document.addEventListener('submit', (e) => { if (e.target.id === 'askF') { e.preventDefault(); askSend($('#askIn').value); } });
document.addEventListener('input', (e) => { const t = e.target;
  if (t.id === 'askIn') S.ask.text = t.value;
  if (t.id === 'aUser') userTyped = !!t.value;
  if (t.id === 'aName' && !userTyped) $('#aUser').value = t.value.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 30);
});
document.addEventListener('keydown', (e) => { if (e.target.id === 'qIn' && e.key === 'Enter') { e.preventDefault(); return $('[data-act=answer]')?.click(); }
  if (e.target.id === 'askIn' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); askSend(e.target.value); } });
document.addEventListener('change', (e) => {
  const w = e.target.dataset.who; if (w && S.pick) { S.pick.who[e.target.checked ? 'add' : 'delete'](w); render(); document.getElementById('pk-' + w)?.focus({ preventScroll: true }); return; }
  const b = e.target.closest('input[data-act="role"]'); if (b) busy(null, () => actions.role(b));
});

setLook();
start();
