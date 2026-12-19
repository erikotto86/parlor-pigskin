/* Parlor Pigskin online play: one player hosts, the other joins with a
   four-letter code. The host's browser owns the game and rolls every die; the
   guest sends its moves and both screens draw the host's state. Uses Supabase
   Realtime broadcast only (no database). The key below is a publishable key,
   public by design. */
(function () {
  'use strict';
  const App = window.App, E = window.Engine;
  const SUPABASE_URL = 'https://dvmhwmdavwpzxjfhyfyo.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_siMncGF3msSAFb1sTkkilg_jBxPiIP5';
  const SDK_URL = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js';
  const SAVE_KEY = 'parlor-pigskin:online';
  const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const GUEST_MOVES = ['choose', 'call', 'punt', 'fg', 'pat', 'roll'];

  let client = null, channel = null, sdkPromise = null, helloTimer = null, lastJSON = '';
  let connecting = false, hintTimer = null, lastEcho = 0;
  const myId = Math.random().toString(36).slice(2);
  const RESUME_MS = 3 * 60 * 60 * 1000;

  function loadSdk() {
    if (window.supabase) return Promise.resolve(window.supabase);
    if (!sdkPromise) {
      sdkPromise = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = SDK_URL;
        s.onload = () => (window.supabase ? resolve(window.supabase) : reject(new Error('SDK missing')));
        s.onerror = () => { sdkPromise = null; reject(new Error('Could not load the connection library')); };
        document.head.appendChild(s);
      });
    }
    return sdkPromise;
  }

  const guard = (fn) => { try { fn(); } catch (err) { console.error('[parlor-pigskin] online', err); } };

  async function connect() {
    const sb = await loadSdk();
    if (!client) {
      client = sb.createClient(SUPABASE_URL, SUPABASE_KEY, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        realtime: { params: { eventsPerSecond: 10 } },
      });
    }
    await disconnect();
    lastEcho = Date.now();
    const ch = client.channel(`parlor-pigskin-${App.code}`, { config: { broadcast: { self: true, ack: true } } });
    ch.on('broadcast', { event: 'state' }, (m) => guard(() => { if (!App.isHost) onState(m.payload); }))
      .on('broadcast', { event: 'act' }, (m) => guard(() => { if (App.isHost) onAct(m.payload); }))
      .on('broadcast', { event: 'hello' }, (m) => guard(() => { if (App.isHost) onHello(m.payload); }))
      // our own ping coming back proves the link really carries messages
      .on('broadcast', { event: 'ping' }, (m) => guard(() => {
        if (m.payload && m.payload.id === myId) { lastEcho = Date.now(); setLink(true); }
      }));
    channel = ch;
    await new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('Timed out connecting')), 10000);
      ch.subscribe((status) => {
        if (status !== 'SUBSCRIBED') return;
        clearTimeout(t);
        lastEcho = Date.now();
        setLink(true);
        resolve();
        // also runs when a dropped connection comes back
        if (App.isHost) { if (App.state) send('state', App.state); } else hello();
      });
    });
  }

  async function disconnect() {
    if (!channel || !client) return;
    const ch = channel; channel = null;
    try { await client.removeChannel(ch); } catch (_) { /* ignore */ }
  }

  async function send(event, payload) {
    if (!channel) return false;
    try { return (await channel.send({ type: 'broadcast', event, payload })) === 'ok'; } catch (_) { return false; }
  }

  function save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        code: App.code, isHost: App.isHost, myName: App.myName, halfMinutes: App.halfMinutes, at: Date.now(),
        state: App.isHost ? App.state : null,
      }));
    } catch (_) { /* ignore */ }
  }
  function saved() {
    try {
      const v = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      return v && /^[A-Z]{4}$/.test(v.code) ? v : null;
    } catch (_) { return null; }
  }
  function forget() { try { localStorage.removeItem(SAVE_KEY); } catch (_) { /* ignore */ } }

  // ---------- guest ----------
  function hello() {
    clearInterval(helloTimer);
    const ping = () => send('hello', { name: App.cleanName(App.myName, 'REDS') });
    ping();
    // quick retries until the host answers, then a slow heartbeat that also
    // repairs a missed update
    helloTimer = setInterval(ping, App.state ? 10000 : 2500);
  }

  function onState(st) {
    if (!st || typeof st !== 'object' || !st.phase || !Array.isArray(st.names)) return;
    const json = JSON.stringify(st);
    if (json === lastJSON) return;
    const first = !App.state;
    lastJSON = json;
    App.state = st; App.view = 'game'; App.message = '';
    if (first) hello();
    App.present();
  }

  // ---------- host ----------
  function onHello(p) {
    if (App.state) { send('state', App.state); return; }
    const mine = App.cleanName(App.myName, 'BLUES');
    let theirs = App.cleanName(p && p.name, 'REDS');
    if (theirs === mine) theirs = mine === 'VISITORS' ? 'REDS' : 'VISITORS';
    App.startGame([mine, theirs]);
  }

  function onAct(a) {
    const s = App.state;
    if (!s || !a || !GUEST_MOVES.includes(a.t) || E.owner(s) !== 1) return;
    if (!E.apply(s, a, Math.random)) return;
    pushState();
    App.present();
  }

  function pushState() {
    save();
    send('state', App.state);
  }

  // ---------- entry points ----------
  function fail(err) {
    App.view = 'title'; App.state = null;
    App.message = (err && err.message) || 'Could not connect';
    App.render();
  }

  function host() {
    let code = '';
    const rnd = new Uint32Array(4);
    crypto.getRandomValues(rnd);
    for (let i = 0; i < 4; i++) code += LETTERS[rnd[i] % LETTERS.length];
    App.myName = App.cleanName(App.myName, 'BLUES');
    Object.assign(App, { code, isHost: true, myTeam: 0, state: null, view: 'lobby', message: '', lobbyText: 'Connecting…' });
    lastJSON = '';
    App.render();
    connect().then(() => {
      App.lobbyText = 'Waiting for your opponent to join. Keep this page open until they do.';
      save();
      if (App.view === 'lobby') App.render();
    }).catch(fail);
  }

  function join(raw) {
    const code = String(raw || '').toUpperCase().replace(/[^A-Z]/g, '');
    if (code.length !== 4) { App.message = 'Type the four-letter game code first.'; App.render(); return; }
    App.myName = App.cleanName(App.myName, 'REDS');
    Object.assign(App, { code, isHost: false, myTeam: 1, state: null, view: 'lobby', message: '', lobbyText: 'Connecting…' });
    lastJSON = '';
    App.render();
    connect().then(() => {
      App.lobbyText = 'Waiting for the host. The game starts as soon as they are there.';
      save();
      if (App.view === 'lobby') App.render();
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => {
        if (App.view !== 'lobby' || App.isHost || App.state || App.code !== code) return;
        App.lobbyText = `No answer yet on code ${code}. Check the letters with the host, and ask them to have the game page open and showing this code. It will connect by itself when they do.`;
        App.render();
      }, 8000);
    }).catch(fail);
  }

  function resume() {
    const v = saved();
    if (!v) return;
    App.myName = v.myName || App.myName;
    App.halfMinutes = v.halfMinutes || App.halfMinutes;
    if (!v.isHost) { join(v.code); return; }
    Object.assign(App, { code: v.code, isHost: true, myTeam: 0, state: v.state || null, message: '', lobbyText: 'Connecting…' });
    App.view = App.state ? 'game' : 'lobby';
    App.shownSeq = App.state ? App.state.rollSeq : 0;
    if (App.state) App.lastBall = App.state.ballAbs;
    App.render();
    connect().then(() => {
      App.lobbyText = 'Waiting for your opponent to join. Keep this page open until they do.';
      if (App.view === 'lobby') App.render();
    }).catch(fail);
  }

  function setLink(ok) {
    if (App.linkOk === ok) return;
    App.linkOk = ok;
    if (App.view === 'lobby') App.render();
  }

  /** Reconnect if the link dropped (laptop slept, tab was in the background, wifi changed).
      A link can also look joined while carrying nothing, so we ping ourselves
      through the server and start over from scratch if the echo stops. */
  function ensure() {
    if (connecting || !App.code || App.view === 'title' || App.mode !== 'online') return;
    const joined = channel && channel.state === 'joined';
    if (joined && Date.now() - lastEcho < 12000) { send('ping', { id: myId }); return; }
    if (channel && channel.state === 'joining' && Date.now() - lastEcho < 12000) return;
    setLink(false);
    connecting = true;
    const fresh = joined ? reset() : Promise.resolve();
    fresh.then(connect).catch(() => {}).then(() => { connecting = false; });
  }

  async function reset() {
    const old = client;
    client = null; channel = null;
    try { await old.removeAllChannels(); old.realtime.disconnect(); } catch (_) { /* ignore */ }
  }
  setInterval(ensure, 5000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) ensure(); });
  window.addEventListener('online', ensure);

  function leave() {
    clearInterval(helloTimer);
    clearTimeout(hintTimer);
    forget();
    lastJSON = '';
    disconnect();
  }

  App.net = { host, join, resume, leave, pushState, saved, sendAct: (a) => send('act', a) };
  App.net._drop = () => { try { client.realtime.disconnect(); } catch (_) { /* test hook */ } };

  // Coming back to the page (reload, closed tab, link clicked again) picks a
  // recent online game up where it was instead of dropping to the title page.
  const prior = saved();
  const asked = new URLSearchParams(location.search).get('join');
  if (prior && Date.now() - (prior.at || 0) < RESUME_MS && (!asked || asked.toUpperCase() === prior.code)) {
    App.mode = 'online';
    resume();
  }
})();
