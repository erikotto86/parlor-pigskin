/* Parlor Pigskin screens. Draws the whole board from the game state and turns
   clicks into engine actions. online.js plugs in through App.net. */
(function () {
  'use strict';
  const E = window.Engine;
  const stage = document.getElementById('stage');
  const W = 1280, H = 840;

  const App = window.App = {
    view: 'title',            // title | lobby | game
    mode: 'coach',            // coach | local | online
    names: ['BLUES', 'REDS'],
    myName: 'BLUES',
    halfMinutes: 15,
    state: null,
    myTeam: 0,
    isHost: false,
    code: '',
    joinCode: '',
    message: '',
    lobbyText: '',
    showRules: false,
    net: null,                // set by online.js
    shownSeq: 0,
    animating: false,
    lastBall: 50,
    coachTimer: null,
  };

  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const cleanName = (v, fallback) => (String(v || '').toUpperCase().replace(/[^A-Z0-9 ]/g, '').trim().slice(0, 10) || fallback);
  App.cleanName = cleanName;

  // ---------- drawing helpers ----------
  function football(w, cls) {
    const h = w * 0.56, l = Math.max(1.5, w * 0.018), t = l * 1.4;
    const d = `M0 ${h / 2} Q ${w / 2} ${-h * 0.42} ${w} ${h / 2} Q ${w / 2} ${h * 1.42} 0 ${h / 2} Z`;
    const cap = (cx) => `<rect x="${cx - w * 0.0225}" y="${h * 0.19}" width="${w * 0.045}" height="${h * 0.62}" rx="${w * 0.0225}" fill="#f1ebdd"/>`;
    const ly = h / 2 - h * 0.16;
    let ticks = '';
    const span = 5 * t + 4 * w * 0.045;
    for (let i = 0; i < 5; i++) {
      ticks += `<rect x="${w / 2 - span / 2 + i * (t + w * 0.045)}" y="${ly - h * 0.08}" width="${t}" height="${h * 0.16}" fill="#f1ebdd"/>`;
    }
    return `<svg class="${cls || 'ball'}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" overflow="visible">
      <path d="${d}" fill="#783b26" transform="translate(${w * 0.02} ${w * 0.02})"/>
      <path d="${d}" fill="none" stroke="#1a1714" stroke-width="${l}"/>
      ${cap(w / 2 - w * 0.2725)}${cap(w / 2 + w * 0.2725)}
      <rect x="${w / 2 - w * 0.13}" y="${ly - t / 2}" width="${w * 0.26}" height="${t}" fill="#f1ebdd"/>${ticks}</svg>`;
  }

  const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  function pips(n) {
    const on = PIPS[n] || [];
    let h = '';
    for (let i = 0; i < 9; i++) h += `<i${on.includes(i) ? ' class="on"' : ''}></i>`;
    return h;
  }
  /** The leather dice cup, two dice peeking over the rim. */
  const CUP = `<svg viewBox="0 0 70 70" aria-hidden="true">
    <ellipse cx="35" cy="14" rx="28" ry="7" fill="#3d1c11" stroke="#1a1714" stroke-width="2"/>
    <g transform="rotate(-14 26 10)"><rect x="18" y="2" width="16" height="16" rx="3" fill="#db4029" stroke="#1a1714" stroke-width="1.5"/>
      <circle cx="22.5" cy="6.5" r="1.5" fill="#f1ebdd"/><circle cx="29.5" cy="6.5" r="1.5" fill="#f1ebdd"/></g>
    <g transform="rotate(12 45 10)"><rect x="37" y="3" width="16" height="16" rx="3" fill="#1c6bc2" stroke="#1a1714" stroke-width="1.5"/>
      <circle cx="45" cy="8" r="1.5" fill="#f1ebdd"/></g>
    <path d="M7 14 Q35 27 63 14 L55 61 Q35 69 15 61 Z" fill="#783b26" stroke="#1a1714" stroke-width="2" stroke-linejoin="round"/>
    <path d="M10.5 24 Q35 36 59.5 24" fill="none" stroke="#f1ebdd" stroke-width="1.6" stroke-dasharray="4 3.5" opacity=".85"/>
    <path d="M15 54 Q35 62 55 54" fill="none" stroke="#f1ebdd" stroke-width="1.6" stroke-dasharray="4 3.5" opacity=".85"/>
    <path d="M17 31 L21 55" stroke="#9a5638" stroke-width="3" stroke-linecap="round" opacity=".7"/></svg>`;

  const die = (n, color, extra) => `<div class="die ${color}${extra || ''}">${pips(n)}</div>`;

  const TURF = (function () {
    let s = `<svg class="turf" viewBox="0 0 1200 190" preserveAspectRatio="none">
      <defs><pattern id="hatch" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="skewX(-31)">
        <rect x="0" y="0" width="2.2" height="14" fill="#fff" opacity=".85"/></pattern></defs>
      <rect x="0" y="0" width="100" height="190" fill="url(#hatch)"/>
      <rect x="1100" y="0" width="100" height="190" fill="url(#hatch)"/>`;
    for (let y = 0; y <= 100; y += 5) {
      s += `<rect x="${100 + y * 10 - (y % 10 ? 0.55 : 1.1)}" y="0" width="${y % 10 ? 1.1 : 2.2}" height="190" fill="#fff" opacity=".92"/>`;
    }
    for (let y = 1; y < 100; y++) {
      if (y % 5 === 0) continue;
      for (const cy of [0, 68, 122, 190]) {
        s += `<rect x="${100 + y * 10 - 0.5}" y="${Math.max(cy - 5, 0)}" width="1" height="${cy === 0 || cy === 190 ? 5 : 10}" fill="#fff" opacity=".8"/>`;
      }
    }
    for (let y = 10; y <= 90; y += 10) {
      const n = y <= 50 ? y : 100 - y;
      for (const ty of [32, 174]) {
        s += `<text x="${100 + y * 10}" y="${ty}" text-anchor="middle" font-size="24" fill="#fff" style="font-family:var(--poster)">${n}</text>`;
      }
    }
    return s + '</svg>';
  })();

  const RULES = [
    ['THE IDEA', 'Two quarterbacks, two dice. The offense calls a play, rolls, and reads the result off that play\'s column. Four downs to make ten yards.'],
    ['FORMATIONS', 'Each team picks a formation for the half. T-Formation plays read the dice as a total, 2 to 12. Single Wing plays read the red die first and the blue die second, 11 to 66.'],
    ['KICK-OFFS', 'Kick from your own 40. Roll for distance, then the receivers roll for the return. A kick into the end zone comes out to the 20.'],
    ['FUMBLES', 'Roll again. An odd total and the offense keeps the ball where it fell; an even total and the defense takes over.'],
    ['FLAGS', 'Roll on the flag chart. The down is replayed. A 15-yard flag on the defense is an automatic first down. Near the goal it is half the distance.'],
    ['INTERCEPTIONS', 'The ball is caught that many yards downfield, then the defense rolls for the runback.'],
    ['PUNTS', 'Punt on any down. Roll for distance, then for the return. A muffed punt goes back to the kicking team.'],
    ['FIELD GOALS', 'Only from inside the 35. The closer you are, the lower the roll you need. A miss gives the other side the ball, no closer than their 20.'],
    ['AFTER A TOUCHDOWN', 'Kick for one (5 or better) or go for two (8 or better).'],
    ['THE CLOCK', 'Every play from scrimmage runs 30 seconds off the clock, every kick-off 15. Hold the dice cup to shake it and let go to roll. The space bar works the same way.'],
    ['PLAYING ONLINE', 'One player hosts and shares the four-letter code; the other joins with it. The host plays the first team. Each of you can only act on your own turn.'],
  ];

  // ---------- whose turn ----------
  function isCoach(team) { return App.mode === 'coach' && team === 1; }
  function humanTurn(s) {
    const o = E.owner(s);
    if (o == null) return App.mode !== 'online' || App.isHost;
    if (App.mode === 'local') return true;
    if (App.mode === 'coach') return o === 0;
    return o === App.myTeam;
  }
  function whoLabel(s, team) {
    if (isCoach(team)) return 'THE COACH';
    if (App.mode === 'online') return team === App.myTeam ? `YOU (${s.names[team]})` : s.names[team];
    return s.names[team];
  }
  function prompt(s) {
    const o = E.owner(s), p = s.phase;
    if (o == null) {
      if (App.mode === 'online' && !App.isHost && p.t !== 'title') return 'Waiting for the host';
      return '';
    }
    const who = whoLabel(s, o);
    switch (p.t) {
      case 'formation': return `${who}: pick a formation for this half`;
      case 'call': return `${who}: call the play`;
      case 'pat': return `${who}: kick for 1 or go for 2?`;
      default:
        switch (p.k) {
          case 'play': return `${who} called ${(E.play(p.id) || {}).name || ''}`;
          case 'kickoff': return `${who} to kick off`;
          case 'kickReturn': return `${who} to run it back`;
          case 'punt': return `${who} to punt`;
          case 'puntReturn': return `${who} to return the punt`;
          case 'fumble': return 'Loose ball! Odd total, offense keeps it';
          case 'penalty': return `Flag on the ${p.off ? 'offense' : 'defense'}`;
          case 'runback': return `${who} picked it off`;
          case 'fieldGoal': return `${who} lines up the kick`;
          case 'pat1': return `${who} kicks for the extra point`;
          default: return `${who} goes for two`;
        }
    }
  }
  function rollLabel(s) {
    if (s.phase.t !== 'roll') return 'ROLL THE DICE';
    switch (s.phase.k) {
      case 'kickoff': return 'KICK OFF';
      case 'kickReturn': case 'puntReturn': case 'runback': return 'RUN IT BACK';
      case 'punt': return 'THE PUNT';
      case 'fumble': return "WHO'S GOT IT?";
      case 'penalty': return 'THE FLAG';
      case 'fieldGoal': case 'pat1': case 'pat2': return 'THE KICK';
      default: return 'ROLL THE DICE';
    }
  }

  // ---------- screens ----------
  function titleHTML() {
    const chip = (label, on, act, val) => `<button class="chip${on ? ' on' : ''}" data-act="${act}" data-val="${val}">${label}</button>`;
    const online = App.mode === 'online';
    const saved = App.net && App.net.saved();
    return `<div class="title">
      <div class="cover">
        <div class="art"><div class="stripes"></div>${football(300)}
          <div class="badge"><span class="a">TWO</span><span class="b">DICE</span></div></div>
        <div class="name"><div class="p1">Parlor</div><div class="p2">PIGSKIN</div><div class="p3">A POULIOTTO Football Game</div></div>
        <div class="band"><span>YOU CALL THE SIGNALS!</span><span>SIXTEEN PLAYS · TWO DICE</span>
          <span class="small">FOR ONE OR TWO ARMCHAIR QUARTERBACKS</span></div>
      </div>
      <div class="setup">
        <h1>THE DICE FOOTBALL GAME</h1>
        <p>Sixteen plays, two formations and a pair of dice. Call the signals, shake the cup and read your fate off the chart.</p>
        <div><div class="lab">YOUR OPPONENT</div><div class="row">
          ${chip('THE COACH (COMPUTER)', App.mode === 'coach', 'mode', 'coach')}
          ${chip('A FRIEND AT THIS SCREEN', App.mode === 'local', 'mode', 'local')}
          ${chip('A FRIEND ONLINE', online, 'mode', 'online')}</div></div>
        <div><div class="lab">LENGTH OF EACH HALF${online ? ' (THE HOST DECIDES)' : ''}</div><div class="row">
          ${[10, 15, 30].map((m) => chip(`${m} MINUTES`, App.halfMinutes === m, 'half', m)).join('')}</div></div>
        ${online ? `
        <div><div class="lab">YOUR TEAM</div><div class="row">
          <input class="b" data-field="myName" maxlength="10" value="${esc(App.myName)}" autocomplete="off" spellcheck="false"></div></div>
        <div class="go">
          <button class="pbtn" data-act="host" style="font-size:30px;width:230px">HOST A GAME</button>
          <span class="vs">OR</span>
          <input class="code" data-field="joinCode" maxlength="4" placeholder="CODE" value="${esc(App.joinCode)}" autocomplete="off" spellcheck="false">
          <button class="pbtn green" data-act="join" style="font-size:30px;width:120px">JOIN</button>
        </div>
        <div class="go" style="margin-top:0">
          ${saved ? `<button class="pbtn blue" data-act="resume" style="width:230px">RESUME GAME ${esc(saved.code)}</button>` : ''}
          <button class="pbtn green" data-act="rules" style="width:170px">HOW TO PLAY</button>
        </div>` : `
        <div><div class="lab">THE TEAMS</div><div class="row">
          <input class="b" data-field="name0" maxlength="10" value="${esc(App.names[0])}" autocomplete="off" spellcheck="false">
          <span class="vs">VS.</span>
          <input class="r" data-field="name1" maxlength="10" value="${esc(App.names[1])}" autocomplete="off" spellcheck="false"></div></div>
        <div class="go">
          <button class="pbtn big" data-act="start">KICK OFF!</button>
          <button class="pbtn green" data-act="rules" style="font-size:24px;width:190px">HOW TO PLAY</button>
        </div>`}
        <div class="msg">${esc(App.message)}</div>
      </div></div>`;
  }

  function lobbyHTML() {
    const link = `${location.origin}${location.pathname}?join=${App.code}`;
    return `<div class="lobby">
      <h1>${App.isHost ? 'YOUR GAME CODE' : 'JOINING GAME'}</h1>
      <div class="code">${esc(App.code)}</div>
      <p>${esc(App.lobbyText)}</p>
      ${App.isHost ? `<p>Give your opponent the code, or send this link:</p><div class="link">${esc(link)}</div>
        <button class="pbtn green" data-act="copy" style="width:200px">COPY THE LINK</button>` : ''}
      <button class="pbtn" data-act="quit" style="width:200px">BACK</button>
      <div class="net"${App.linkOk === false ? ' style="color:var(--red)"' : ''}>${App.lobbyText === 'Connecting…' ? '' : App.linkOk === false ? 'CONNECTION LOST. RECONNECTING…' : 'CONNECTED'}</div>
      <div class="net" style="color:var(--red)">${esc(App.message)}</div>
    </div>`;
  }

  function mainHTML(s) {
    const p = s.phase;
    if (p.t === 'formation') {
      const mine = humanTurn(s);
      const card = (f, a, b, eg, how, blurb) => `<button class="fcard" data-act="choose" data-val="${f}"${mine ? '' : ' disabled'}>
        <div class="ft">${E.FORMATION_TITLE[f]}</div>
        <div class="eg">${die(a, 'red', ' sm')}${die(b, 'blue', ' sm')}<span>= ${eg}</span></div>
        <div class="how">${how}</div><div class="bl">${blurb}</div>
        <div class="pl">${E.PLAYS[f].map((x) => x.name).join(' · ')}</div></button>`;
      return `<div class="center">
        <h2>${mine ? `${esc(whoLabel(s, p.team))}: CHOOSE YOUR FORMATION` : `${esc(whoLabel(s, p.team))} ${isCoach(p.team) ? 'IS' : 'ARE'} CHOOSING…`}</h2>
        <div class="sub">You keep it for the whole half.</div>
        <div class="fcards">
          ${card('t', 3, 4, 7, 'Read the dice as a TOTAL, 2 to 12.', 'Steady and dependable. Sevens come up most, so you know what to expect.')}
          ${card('wing', 4, 3, 43, 'Read RED then BLUE, 11 to 66.', 'Thirty-six different results on every play. Wide open and unpredictable.')}
        </div></div>`;
    }
    if (p.t === 'halftime' || p.t === 'final') {
      const fin = p.t === 'final', a = s.score[0], b = s.score[1];
      const host = App.mode !== 'online' || App.isHost;
      return `<div class="center">
        <h2 class="huge">${fin ? 'FINAL SCORE' : 'HALF TIME'}</h2>
        <div class="final"><span style="color:var(--blue)">${esc(s.names[0])}  ${a}</span><span style="color:var(--red)">${esc(s.names[1])}  ${b}</span></div>
        ${fin ? `<div class="block" style="font-size:20px">${a === b ? 'ALL SQUARE. A TIE!' : `${esc(s.names[a > b ? 0 : 1])} WIN THE DAY!`}</div>` : '<div class="sub">Teams may switch formations for the second half.</div>'}
        ${host ? (fin
          ? `<div class="row" style="display:flex;gap:18px"><button class="pbtn" data-act="again" style="font-size:28px;width:220px">PLAY AGAIN</button>
             <button class="pbtn green" data-act="quit" style="font-size:28px;width:220px">TITLE PAGE</button></div>`
          : '<button class="pbtn" data-act="half2" style="font-size:28px;width:340px">START THE SECOND HALF</button>')
          : '<div class="sub">Waiting for the host…</div>'}
      </div>`;
    }
    const f = s.formations[s.offense] || 't';
    const active = E.canCall(s) && humanTurn(s);
    const cols = E.PLAYS[f].map((pl) => {
      const rows = pl.keys.map((k) => {
        const hit = s.lastPlayID === pl.id && s.hitKey === k;
        return `<div class="rw${hit ? ' hit' : ''}"><span class="k">${k}</span><span>—</span><span>${E.label(pl.outcomes[k])}</span></div>`;
      }).join('');
      return `<button class="col${s.selected === pl.id ? ' sel' : ''}" data-act="call" data-val="${pl.id}"${active ? '' : ' disabled'}>
        <div class="hd"><span>${pl.lines[0]}</span><span>${pl.lines[1]}</span></div>${rows}</button>`;
    }).join('');
    return `<div class="banner">${E.FORMATION_TITLE[f]} PLAYS</div><div class="cols ${f === 't' ? 't' : 'w'}">${cols}</div>`;
  }

  function panelHTML(s) {
    const p = s.phase, mine = humanTurn(s);
    const canRoll = p.t === 'roll' && mine;
    const canCall = E.canCall(s) && mine;
    const pair = p.t === 'pat'
      ? `<button class="pbtn green" data-act="pat" data-val="1"${mine ? '' : ' disabled'}>KICK FOR 1</button>
         <button class="pbtn blue" data-act="pat" data-val="2"${mine ? '' : ' disabled'}>GO FOR 2</button>`
      : `<button class="pbtn green" data-act="punt"${canCall ? '' : ' disabled'}>PUNT</button>
         <button class="pbtn green" data-act="fg"${canCall && E.fgInRange(s) ? '' : ' disabled'}>FIELD GOAL</button>`;
    const m = s.mini;
    const mini = m ? `<div class="mini"><div class="mt">${esc(m.title)}</div>${m.note ? `<div class="mn">${esc(m.note)}</div>` : ''}
      <div class="rows">${m.rows.map((r, i) => `<div class="rw${m.hit === i + 2 ? ' hit' : ''}"><span class="k">${i + 2}</span><span>—</span><span>${esc(r)}</span></div>`).join('')}</div></div>` : '';
    const net = App.mode === 'online' ? `<div class="net">ONLINE · CODE ${esc(App.code)} · YOU ARE ${esc(s.names[App.myTeam])}${App.linkOk === false ? ' · RECONNECTING…' : ''}</div>` : '';
    return `<div class="prompt">${esc(prompt(s))}</div>
      <div class="dice"><div class="die red" id="die-r">${pips(s.red)}</div><div class="die blue" id="die-b">${pips(s.blue)}</div>
        <div class="reading" id="reading">${esc(s.reading)}</div></div>
      <button class="cupbtn" data-act="roll"${canRoll ? '' : ' disabled'}>
        <span class="cup${App.cupHeld ? ' shake' : ''}" id="cup">${CUP}</span>
        <span class="lbl"><span class="t1">${rollLabel(s)}</span><span class="t2">HOLD TO SHAKE · LET GO</span></span></button>
      <div class="pair">${pair}</div>
      <div class="headline">${esc(s.headline)}</div>
      ${mini}
      <div class="wire"><div class="wt">PRESS BOX WIRE</div>${s.wire.map((w, i) => `<div${i ? ' class="old"' : ''}>${esc(w)}</div>`).join('')}</div>
      ${net}`;
  }

  function gameHTML(s) {
    const x = (yd) => `${((10 + Number(yd)) / 120 * 100).toFixed(3)}%`;
    const team = (t) => {
      const pos = `<span class="pos">${s.offense === t && s.phase.t !== 'final' ? football(30, 'pos') : ''}</span>`;
      const nm = `<span class="nm">${esc(s.names[t])}</span>`, box = `<span class="box">${Number(s.score[t])}</span>`;
      return `<div class="team ${t ? 'r' : 'b'}">${t ? box + nm + pos : pos + nm + box}</div>`;
    };
    return `<div class="game">
      <div class="score">
        <button class="side" data-act="quit">◀ TITLE</button>
        ${team(0)}
        <div class="mid"><div class="top"><span>${s.half === 1 ? '1ST HALF' : '2ND HALF'}</span><span class="clock">${E.clockText(s)}</span></div>
          <div class="dn">${s.showChains ? `${E.downText(s)}  ·  BALL ON ${esc(E.spotName(s, s.spot, s.offense))}` : ''}</div></div>
        ${team(1)}
        <button class="side" data-act="rules">RULES</button>
      </div>
      <div class="fieldwrap">${TURF}
        <div class="ez b">${esc(s.names[0])}</div><div class="ez r">${esc(s.names[1])}</div>
        ${s.showChains ? `<div class="scrim" style="left:${x(s.ballAbs)}"></div>
          <div class="chain" style="left:${x(E.lineToGainAbs(s))}"><span>1ST</span></div>` : ''}
        <div id="ball" style="position:absolute;inset:0;pointer-events:none">${football(36).replace('<svg class="ball"', `<svg class="ball" style="left:${x(App.lastBall)}"`)}</div>
      </div>
      <div class="lower"><div class="main">${mainHTML(s)}</div><div class="panel">${panelHTML(s)}</div></div>
    </div>`;
  }

  function rulesHTML() {
    return `<div class="rules" data-act="closeRules"><div class="sheet">
      <div class="top"><h2>HOW TO PLAY</h2><button class="pbtn" data-act="closeRules" style="font-size:18px;width:110px">CLOSE</button></div>
      ${RULES.map((r) => `<p><b>${r[0]}:</b>&nbsp; ${esc(r[1])}</p>`).join('')}</div></div>`;
  }

  // ---------- render loop ----------
  function render() {
    const s = App.state;
    let html;
    if (App.view === 'game' && s) html = gameHTML(s);
    else if (App.view === 'lobby') html = lobbyHTML();
    else html = titleHTML();
    stage.innerHTML = html + (App.showRules ? rulesHTML() : '');
    if (App.view === 'game' && s) {
      const ball = stage.querySelector('.fieldwrap .ball');
      const to = `${((10 + Number(s.ballAbs)) / 120 * 100).toFixed(3)}%`;
      App.lastBall = Number(s.ballAbs);
      if (ball) requestAnimationFrame(() => requestAnimationFrame(() => { ball.style.left = to; }));
    }
  }
  App.render = render;

  /** Show the current state; if the dice were just thrown, tip the cup and tumble them first. */
  function present() {
    const s = App.state;
    clearTimeout(App.coachTimer);
    if (!s || App.view !== 'game') { render(); return; }
    const r = document.getElementById('die-r'), b = document.getElementById('die-b');
    if (s.rollSeq !== App.shownSeq && r && b && !App.showRules) {
      App.shownSeq = s.rollSeq;
      App.animating = true;
      const token = App.animToken = (App.animToken || 0) + 1;
      const thrownHere = App.cupThrown;          // this player already shook the cup
      App.cupThrown = false; App.cupHeld = false;
      stage.querySelectorAll('button').forEach((el) => { if (!el.classList.contains('side')) el.disabled = true; });
      const reading = document.getElementById('reading');
      if (reading) reading.textContent = '…';
      const done = () => { if (token !== App.animToken) return; App.animating = false; render(); afterShow(); };
      const tumble = () => {
        if (token !== App.animToken) return;
        if (!r.isConnected || !b.isConnected) { done(); return; }
        r.classList.add('spill'); b.classList.add('spill');
        let n = 0;
        const tick = setInterval(() => {
          if (token !== App.animToken) { clearInterval(tick); return; }
          const a = 1 + Math.floor(Math.random() * 6), c = 1 + Math.floor(Math.random() * 6);
          r.innerHTML = pips(a); b.innerHTML = pips(c);
          r.style.transform = `rotate(${a * 9 - 30}deg)`; b.style.transform = `rotate(${30 - c * 9}deg)`;
          if (++n >= 10) { clearInterval(tick); done(); }
        }, 55);
      };
      const cup = document.getElementById('cup');
      if (!cup) { tumble(); return; }
      cup.classList.add('shake');
      setTimeout(() => {
        if (token !== App.animToken) return;
        cup.classList.remove('shake'); cup.classList.add('tip');
        setTimeout(tumble, 200);
      }, thrownHere ? 0 : 550);
      return;
    }
    App.shownSeq = s.rollSeq;
    render();
    afterShow();
  }
  App.present = present;

  function afterShow() {
    const s = App.state;
    if (!s || App.mode !== 'coach') return;
    const o = E.owner(s);
    if (o !== 1) return;
    App.coachTimer = setTimeout(() => {
      if (App.state !== s || App.view !== 'game') return;
      const a = E.aiAction(s, Math.random);
      if (a && E.apply(s, a, Math.random)) present();
    }, 900);
  }

  /** A move made at this screen. */
  function act(a) {
    const s = App.state;
    if (!s || App.animating) return;
    if (a.t !== 'half2' && !humanTurn(s)) return;
    if (App.mode === 'online' && !App.isHost) { App.net.sendAct(a); return; }
    if (!E.apply(s, a, Math.random)) return;
    if (App.mode === 'online') App.net.pushState();
    present();
  }
  App.act = act;

  // ---------- the dice cup: hold to shake, let go to roll ----------
  const SHAKE_MIN = 380;   // a quick tap still gets a short shake
  function canShake() {
    const s = App.state;
    return !!s && App.view === 'game' && !App.showRules && !App.animating && s.phase.t === 'roll' && humanTurn(s);
  }
  function cupReset() {
    clearTimeout(App.cupTimer);
    App.cupHeld = false; App.cupThrown = false; App.cupLetGo = false;
  }
  function cupDown() {
    if (App.cupHeld || !canShake()) return;
    App.cupHeld = true; App.cupLetGo = false; App.cupAt = Date.now();
    const c = document.getElementById('cup');
    if (c) c.classList.add('shake');
  }
  function cupUp(cancel) {
    if (!App.cupHeld || App.cupLetGo) return;
    if (cancel) { cupReset(); render(); return; }
    App.cupLetGo = true;
    App.cupTimer = setTimeout(() => {
      if (!canShake()) { cupReset(); render(); return; }
      App.cupThrown = true;
      act({ t: 'roll' });
      if (!App.cupThrown) return;                       // the throw is already on screen
      if (App.mode === 'online' && !App.isHost) {       // guest: keep shaking until the host answers
        App.cupTimer = setTimeout(() => { cupReset(); render(); }, 4000);
      } else { cupReset(); render(); }
    }, Math.max(0, SHAKE_MIN - (Date.now() - App.cupAt)));
  }
  App.cup = { down: cupDown, up: cupUp };

  function startGame(names) {
    App.state = E.newGame({ names, halfMinutes: App.halfMinutes }, Math.random);
    App.shownSeq = 0; App.lastBall = 50; App.view = 'game';
    if (App.mode === 'online') App.net.pushState();
    present();
  }
  App.startGame = startGame;

  function quit() {
    clearTimeout(App.coachTimer);
    cupReset();
    if (App.mode === 'online' && App.net) App.net.leave();
    App.state = null; App.view = 'title'; App.message = ''; App.code = '';
    render();
  }
  App.quit = quit;

  // ---------- input ----------
  stage.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-act]');
    if (!el || el.disabled) return;
    const v = el.dataset.val;
    switch (el.dataset.act) {
      case 'mode': App.mode = v; App.message = ''; render(); break;
      case 'half': App.halfMinutes = +v; render(); break;
      case 'rules': App.showRules = true; render(); break;
      case 'closeRules':
        if (ev.target.closest('.sheet') && !ev.target.closest('button')) break;
        App.showRules = false; present(); break;
      case 'start':
        App.names = [cleanName(App.names[0], 'BLUES'), cleanName(App.names[1], 'REDS')];
        startGame(App.names); break;
      case 'host': App.net.host(); break;
      case 'join': App.net.join(App.joinCode); break;
      case 'resume': App.net.resume(); break;
      case 'copy':
        if (navigator.clipboard) navigator.clipboard.writeText(`${location.origin}${location.pathname}?join=${App.code}`).catch(() => {});
        el.textContent = 'COPIED'; break;
      case 'quit': quit(); break;
      case 'again': startGame(App.state.names.slice()); break;
      case 'choose': act({ t: 'choose', f: v }); break;
      case 'call': act({ t: 'call', id: v }); break;
      case 'punt': act({ t: 'punt' }); break;
      case 'fg': act({ t: 'fg' }); break;
      case 'pat': act({ t: 'pat', two: v === '2' }); break;
      case 'roll': if (ev.detail === 0) { cupDown(); cupUp(); } break;   // keyboard only; the pointer is handled below
      case 'half2': act({ t: 'half2' }); break;
    }
  });

  stage.addEventListener('pointerdown', (ev) => {
    const el = ev.target.closest('.cupbtn');
    if (!el || el.disabled || (ev.pointerType === 'mouse' && ev.button !== 0)) return;
    cupDown();
  });
  window.addEventListener('pointerup', () => cupUp());
  window.addEventListener('pointercancel', () => cupUp(true));
  window.addEventListener('blur', () => cupUp(true));
  stage.addEventListener('contextmenu', (ev) => { if (ev.target.closest('.cupbtn')) ev.preventDefault(); });

  stage.addEventListener('input', (ev) => {
    const f = ev.target.dataset.field;
    if (!f) return;
    const v = ev.target.value.toUpperCase();
    if (f === 'name0') App.names[0] = v;
    else if (f === 'name1') App.names[1] = v;
    else if (f === 'myName') App.myName = v;
    else if (f === 'joinCode') App.joinCode = v.replace(/[^A-Z]/g, '').slice(0, 4);
  });

  document.addEventListener('keydown', (ev) => {
    if (ev.target.tagName === 'INPUT') {
      if (ev.key === 'Enter' && ev.target.dataset.field === 'joinCode') App.net.join(App.joinCode);
      return;
    }
    if (ev.key === 'Escape' && App.showRules) { App.showRules = false; present(); return; }
    if (ev.key !== ' ' && ev.code !== 'Space') return;
    ev.preventDefault();
    const s = App.state;
    if (!s || App.view !== 'game' || App.showRules) return;
    if (s.phase.t === 'roll') { if (!ev.repeat) cupDown(); }
    else if (s.phase.t === 'halftime' && !ev.repeat) act({ t: 'half2' });
  });
  document.addEventListener('keyup', (ev) => { if (ev.key === ' ' || ev.code === 'Space') cupUp(); });

  function fit() {
    const k = Math.min(window.innerWidth / W, window.innerHeight / H);
    stage.style.transform = `translate(${(window.innerWidth - W * k) / 2}px, ${(window.innerHeight - H * k) / 2}px) scale(${k})`;
  }
  window.addEventListener('resize', fit);
  fit();

  const join = new URLSearchParams(location.search).get('join');
  if (join) { App.mode = 'online'; App.joinCode = join.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); App.myName = 'REDS'; }
  window.addEventListener('DOMContentLoaded', render);
})();
