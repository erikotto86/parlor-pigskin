/* Parlor Pigskin rules engine. Pure functions over a plain JSON state, so the
   same code runs the solo game, the hosted online game, and the node tests. */
(function (root) {
  'use strict';

  const SUM_KEYS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const WING_KEYS = [];
  for (let r = 1; r <= 6; r++) for (let b = 1; b <= 6; b++) WING_KEYS.push(r * 10 + b);

  const FORMATION_TITLE = { t: 'T-FORMATION', wing: 'SINGLE WING' };

  function mk(id, lines, formation, kind, tokens) {
    const keys = formation === 't' ? SUM_KEYS : WING_KEYS;
    if (tokens.length !== keys.length) throw new Error('bad table for ' + id);
    const outcomes = {};
    keys.forEach((k, i) => { outcomes[k] = tokens[i]; });
    return { id, lines, name: lines.join(' '), formation, kind, keys, outcomes };
  }

  const PLAYS = {
    t: [
      mk('t1', ['LINE', 'BUCK'], 't', 'power', ['4', '0', '1', '2', '1', '2', '3', '0', '2', '-1', '6']),
      mk('t2', ['DIVE', 'RIGHT'], 't', 'run', ['12', 'F3', '5', '1', '4', '3', '0', '6', 'PD', '-2', 'TD']),
      mk('t3', ['COUNTER', 'PLAY'], 't', 'run', ['PO', '8', '-3', '4', '0', '5', '2', 'F6', '9', '-2', '25']),
      mk('t4', ['PITCH', 'SWEEP'], 't', 'run', ['TD', '-4', '7', 'PO', '3', '0', '6', '-2', '12', 'F5', '30']),
      mk('t5', ['DRAW', 'PLAY'], 't', 'run', ['18', '0', 'PD', '6', '2', '4', '-1', '8', '0', '14', 'F2']),
      mk('t6', ['SCREEN', 'PASS'], 't', 'short', ['22', 'X', '-3', '7', 'X', '5', '9', 'X', 'F8', '15', 'PD']),
      mk('t7', ['SLANT', 'PASS'], 't', 'short', ['I10', '12', 'X', '8', 'X', '6', 'X', '11', 'X', 'PO', '20']),
      mk('t8', ['DEEP', 'POST'], 't', 'long', ['TD', 'X', 'I30', 'X', '32', 'X', 'X', '38', 'I25', 'X', '-9']),
    ],
    wing: [
      mk('w1', ['POWER', 'BUCK'], 'wing', 'power', [
        '3', '0', '5', 'F4', '2', '0', '4', '1', '0', '6', 'PO', '2',
        '0', '3', '8', '1', '0', '4', '2', '-1', '5', '0', 'F7', '3',
        '0', '12', '2', 'PD', '1', '4', '6', '0', '-2', '3', '9', '1']),
      mk('w2', ['THE', 'REVERSE'], 'wing', 'run', [
        '0', '-4', '9', '2', 'TD', '0', 'PO', '6', '-3', '14', '0', 'F5',
        '3', '0', '22', '-2', '7', '0', '4', 'PD', '0', '11', '-5', '2',
        '0', '8', 'F9', '0', '17', '-3', '5', '0', '30', '1', 'PO', '6']),
      mk('w3', ['SPINNER', 'PLAY'], 'wing', 'run', [
        '2', '7', '0', '-1', '4', 'F6', '0', '10', '3', 'PO', '0', '5',
        '15', '0', '2', '-2', '6', '0', '1', '8', 'PD', '0', '3', '20',
        '0', '4', '-3', 'F3', '9', '0', '5', 'TD', '0', '2', '13', '1']),
      mk('w4', ['END', 'SWEEP'], 'wing', 'run', [
        '5', '-2', '0', '12', '3', 'PO', '0', '8', 'F10', '1', '-3', '6',
        '25', '0', '4', '2', '-4', '9', 'TD', '3', '0', '7', 'PD', '-1',
        '0', '16', '2', '5', 'F4', '0', '11', '-2', '4', '0', '35', '3']),
      mk('w5', ['FLAT', 'PASS'], 'wing', 'short', [
        'X', '6', 'X', '9', 'I5', '4', 'X', '12', '5', 'X', '-4', 'X',
        '8', 'X', 'PD', '7', 'X', '15', 'X', '5', 'I3', 'X', '10', 'X',
        'TD', 'X', '6', 'X', 'F7', '9', 'X', '4', 'X', '20', 'X', 'PO']),
      mk('w6', ['JUMP', 'PASS'], 'wing', 'short', [
        'X', '8', 'X', 'X', '11', 'PO', 'X', '5', 'X', 'I8', 'X', '7',
        '14', 'X', 'X', '9', 'X', '6', 'X', 'I12', 'X', '18', 'X', 'X',
        '10', 'X', 'PD', 'X', '8', 'X', 'X', 'TD', 'X', '13', 'X', '-6']),
      mk('w7', ['CROSSING', 'PASS'], 'wing', 'long', [
        'X', 'X', '18', 'X', 'I20', 'X', '22', 'X', 'X', 'PO', 'X', '15',
        'X', 'I15', 'X', '25', 'X', 'X', 'X', '20', 'X', 'X', 'TD', 'X',
        'I25', 'X', '28', 'X', 'X', '-8', 'X', '16', 'X', 'PD', 'X', '24']),
      mk('w8', ['LONG', 'HEAVE'], 'wing', 'long', [
        'X', 'X', 'I35', 'X', '40', 'X', 'X', '45', 'X', 'X', 'I30', 'X',
        'TD', 'X', 'X', '-12', 'X', '35', 'X', 'I40', 'X', 'X', '50', 'X',
        'X', 'X', 'PO', 'X', 'I30', 'X', '38', 'X', 'X', 'TD', 'X', 'X']),
    ],
  };
  const ALL = PLAYS.t.concat(PLAYS.wing);
  const play = (id) => ALL.find((p) => p.id === id);

  // Special-teams charts, all read as the total of both dice (2..12).
  const KICKOFF = ['35', '40', '45', '50', '55', '50', '55', '60', '45', '60', '65'];
  const KICK_RETURN = ['40', '5', '10', '15', '20', '25', '20', '15', '30', '35', 'TD'];
  const PUNT = ['20', '30', '35', '40', '35', '40', '45', '40', '50', '45', '60'];
  const PUNT_RETURN = ['M', 'FC', '5', '2', '5', 'FC', '10', '5', '15', '25', 'TD'];
  const RUNBACK = ['TD', '0', '5', '10', '0', '5', '10', '15', '20', '30', '0'];
  const FLAGS_OFF = [['Clipping', 15], ['Holding', 15], ['Offside', 5], ['Illegal motion', 5], ['Offside', 5],
    ['Illegal motion', 5], ['Illegal shift', 5], ['Offside', 5], ['Delay of game', 5], ['Holding', 15], ['Rough play', 15]];
  const FLAGS_DEF = [['Roughing passer', 15], ['Offside', 5], ['Offside', 5], ['Encroachment', 5], ['Offside', 5],
    ['Offside', 5], ['Encroachment', 5], ['Offside', 5], ['Piling on', 15], ['Offside', 5], ['Personal foul', 15]];

  function parse(tok) {
    if (tok === 'X') return { k: 'inc' };
    if (tok === 'TD') return { k: 'td' };
    if (tok === 'PO') return { k: 'po' };
    if (tok === 'PD') return { k: 'pd' };
    if (tok[0] === 'F') return { k: 'fum', n: +tok.slice(1) };
    if (tok[0] === 'I') return { k: 'int', n: +tok.slice(1) };
    return { k: 'gain', n: +tok };
  }

  function label(tok) {
    const o = parse(tok);
    switch (o.k) {
      case 'gain': return o.n === 0 ? 'No gain' : o.n < 0 ? `${-o.n} yard loss` : o.n === 1 ? '1 yard' : `${o.n} yards`;
      case 'inc': return 'Incomplete';
      case 'fum': return `${o.n} yds. FUMBLE`;
      case 'int': return `Intercepted ${o.n}`;
      case 'td': return 'TOUCHDOWN!';
      case 'po': return 'FLAG — Offense';
      default: return 'FLAG — Defense';
    }
  }

  function kickLabel(s) {
    if (s === 'TD') return 'TOUCHDOWN!';
    if (s === 'FC') return 'Fair catch';
    if (s === 'M') return 'Muffed! Kickers recover';
    if (s === '0') return 'Downed on the spot';
    return `${s} yards`;
  }

  const fgNeed = (d) => (d <= 10 ? 5 : d <= 20 ? 6 : d <= 30 ? 7 : 8);
  const mini = (title, note, rows) => ({ title, note, rows, hit: null });
  const title = (s) => s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
  const abs = (team, sp) => (team === 0 ? sp : 100 - sp);

  function spotName(s, sp, team) {
    if (sp === 50) return 'MIDFIELD';
    return sp < 50 ? `${s.names[team]} ${sp}` : `${s.names[1 - team]} ${100 - sp}`;
  }
  function say(s, msg) {
    s.wire.unshift(msg);
    if (s.wire.length > 12) s.wire.length = 12;
  }

  // ---------- derived ----------
  function owner(s) {
    const p = s.phase;
    switch (p.t) {
      case 'formation': return p.team;
      case 'call': case 'pat': return s.offense;
      case 'roll': return ['kickReturn', 'puntReturn', 'runback'].includes(p.k) ? 1 - s.offense : s.offense;
      default: return null;
    }
  }
  function canCall(s) {
    const p = s.phase;
    return p.t === 'call' || (p.t === 'roll' && ['play', 'punt', 'fieldGoal'].includes(p.k));
  }
  const fgInRange = (s) => 100 - s.spot <= 35;
  const lineToGainAbs = (s) => abs(s.offense, Math.min(s.spot + s.toGo, 100));
  function clockText(s) {
    const t = Math.max(s.secondsLeft, 0);
    return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  }
  function downText(s) {
    const d = ['1ST', '2ND', '3RD', '4TH'][Math.min(Math.max(s.down, 1), 4) - 1];
    return `${d} & ${s.spot + s.toGo >= 100 ? 'GOAL' : s.toGo}`;
  }

  // ---------- set-up ----------
  function newGame(opts, rng) {
    const s = {
      names: opts.names.slice(0, 2), halfMinutes: opts.halfMinutes,
      score: [0, 0], offense: 0, spot: 40, down: 1, toGo: 10, half: 1,
      secondsLeft: opts.halfMinutes * 60, formations: [null, null],
      red: 3, blue: 4, rollSeq: 0, reading: '', headline: 'KICK-OFF TIME', wire: [],
      selected: null, hitKey: null, lastPlayID: null, mini: null,
      ballAbs: 50, showChains: false, firstReceiver: rng() < 0.5 ? 0 : 1, kickFrom: 40,
      phase: { t: 'formation', team: 0 },
    };
    say(s, `Coin toss: ${s.names[s.firstReceiver]} will receive.`);
    return s;
  }

  function beginHalf(s) {
    s.formations = [null, null];
    s.selected = null; s.hitKey = null; s.mini = null;
    s.showChains = false; s.ballAbs = 50;
    s.phase = { t: 'formation', team: 0 };
  }

  function setupKickoff(s, kicker, from) {
    if (s.secondsLeft <= 0) return endHalf(s);
    s.offense = kicker; s.kickFrom = from; s.spot = from; s.down = 1; s.toGo = 10;
    s.ballAbs = abs(kicker, from); s.showChains = false; s.selected = null; s.hitKey = null;
    s.mini = mini('KICK-OFF', `From the kicker's ${from}`, KICKOFF.map(kickLabel));
    s.phase = { t: 'roll', k: 'kickoff' };
  }

  function endHalf(s) {
    s.showChains = false; s.mini = null;
    if (s.half === 1) {
      s.headline = 'HALF TIME';
      say(s, `That's the half. ${s.names[0]} ${s.score[0]}, ${s.names[1]} ${s.score[1]}.`);
      s.phase = { t: 'halftime' };
    } else {
      s.headline = 'FINAL GUN';
      say(s, `Final: ${s.names[0]} ${s.score[0]}, ${s.names[1]} ${s.score[1]}.`);
      s.phase = { t: 'final' };
    }
  }

  // ---------- ball movement ----------
  function nextSnap(s) {
    if (s.secondsLeft <= 0) return endHalf(s);
    s.ballAbs = abs(s.offense, s.spot); s.showChains = true; s.selected = null;
    s.phase = { t: 'call' };
  }
  function firstDown(s) { s.down = 1; s.toGo = Math.min(10, 100 - s.spot); nextSnap(s); }
  function changePossession(s, newSpot) {
    s.offense = 1 - s.offense;
    s.spot = Math.min(Math.max(newSpot, 1), 99);
    s.down = 1; s.toGo = Math.min(10, 100 - s.spot);
    nextSnap(s);
  }
  function nextDown(s) {
    s.down += 1;
    if (s.down > 4) {
      say(s, `${s.names[s.offense]} turn it over on downs.`);
      changePossession(s, 100 - s.spot);
    } else nextSnap(s);
  }
  function touchdown(s) {
    s.score[s.offense] += 6;
    s.headline = 'TOUCHDOWN!';
    say(s, `TOUCHDOWN, ${s.names[s.offense]}!`);
    s.spot = 100; s.ballAbs = abs(s.offense, 100); s.showChains = false;
    s.phase = { t: 'pat' };
  }
  function safety(s) {
    s.score[1 - s.offense] += 2;
    s.headline = 'SAFETY!';
    say(s, `Trapped in the end zone. Safety, two points to ${s.names[1 - s.offense]}.`);
    setupKickoff(s, s.offense, 20);
  }
  function advance(s, n) {
    const ns = s.spot + n;
    if (ns >= 100) return touchdown(s);
    if (ns <= 0) return safety(s);
    s.spot = ns; s.toGo -= n;
    if (s.toGo <= 0) firstDown(s); else nextDown(s);
  }
  function returnBall(s, at, token, fairCatch) {
    const rec = 1 - s.offense;
    if (token === 'TD' || at + (+token || 0) >= 100) {
      say(s, `${s.names[rec]} take it all the way back!`);
      s.offense = rec;
      return touchdown(s);
    }
    const r = +token || 0;
    s.headline = fairCatch ? 'FAIR CATCH' : r === 0 ? 'DOWNED' : `${r}-YARD RETURN`;
    say(s, fairCatch ? `${s.names[rec]} signal a fair catch.` : `${s.names[rec]} bring it back ${r}.`);
    changePossession(s, at + r);
  }

  function applyOutcome(s, tok, p) {
    const o = parse(tok);
    const who = s.names[s.offense];
    const nm = title(p.name);
    switch (o.k) {
      case 'gain':
        s.headline = o.n > 0 ? `${o.n}-YARD GAIN` : o.n === 0 ? 'NO GAIN' : `LOSS OF ${-o.n}`;
        say(s, `${who}, ${nm}: ${label(tok).toLowerCase()}.`);
        return advance(s, o.n);
      case 'inc':
        s.headline = 'INCOMPLETE';
        say(s, `${who}, ${nm}: pass falls incomplete.`);
        return nextDown(s);
      case 'td':
        say(s, `${who}, ${nm}: he goes all the way!`);
        return touchdown(s);
      case 'fum':
        s.headline = 'FUMBLE!';
        say(s, `${who} gain ${o.n} and cough it up!`);
        s.ballAbs = abs(s.offense, Math.min(s.spot + o.n, 99));
        s.mini = mini('FUMBLE', 'Who comes up with it?',
          SUM_KEYS.map((k) => (k % 2 === 1 ? 'Offense recovers' : 'Defense recovers')));
        s.phase = { t: 'roll', k: 'fumble', n: o.n };
        return;
      case 'int': {
        const at = s.spot + o.n;
        if (at >= 100) {
          s.headline = 'INTERCEPTED';
          say(s, `${who} are picked off in the end zone. Touchback.`);
          return changePossession(s, 20);
        }
        s.headline = 'INTERCEPTED!';
        say(s, `${who} are picked off ${o.n} yards downfield!`);
        s.ballAbs = abs(s.offense, at); s.showChains = false;
        s.mini = mini('INTERCEPTION RUNBACK', '', RUNBACK.map(kickLabel));
        s.phase = { t: 'roll', k: 'runback', at: 100 - at };
        return;
      }
      default: {
        const off = o.k === 'po';
        s.headline = 'FLAG DOWN';
        s.mini = mini(off ? 'FLAG — OFFENSE' : 'FLAG — DEFENSE', 'Half the distance near the goal',
          (off ? FLAGS_OFF : FLAGS_DEF).map((f) => `${f[0]} ${f[1]}`));
        s.phase = { t: 'roll', k: 'penalty', off };
      }
    }
  }

  function resolve(s) {
    const p = s.phase;
    const total = s.red + s.blue;
    const i = total - 2;
    s.reading = `TOTAL ${total}`;
    if (s.mini) s.mini.hit = total;
    const O = s.names[s.offense], D = s.names[1 - s.offense];

    switch (p.k) {
      case 'play': {
        const pl = play(p.id);
        const key = pl.formation === 't' ? total : s.red * 10 + s.blue;
        if (pl.formation === 'wing') s.reading = `READS ${key}`;
        s.hitKey = key; s.lastPlayID = pl.id; s.secondsLeft -= 30;
        return applyOutcome(s, pl.outcomes[key], pl);
      }
      case 'kickoff': {
        s.secondsLeft -= 15;
        const d = +KICKOFF[i], land = s.kickFrom + d;
        if (land >= 100) {
          s.headline = 'TOUCHBACK';
          say(s, `${O} boot it ${d} yards, through the end zone.`);
          return changePossession(s, 20);
        }
        s.headline = `${d}-YARD KICK`;
        say(s, `${O} kick ${d} yards to the ${spotName(s, 100 - land, 1 - s.offense)}.`);
        s.ballAbs = abs(s.offense, land);
        s.mini = mini('KICK-OFF RETURN', '', KICK_RETURN.map(kickLabel));
        s.phase = { t: 'roll', k: 'kickReturn', at: 100 - land };
        return;
      }
      case 'kickReturn': return returnBall(s, p.at, KICK_RETURN[i], false);
      case 'runback': return returnBall(s, p.at, RUNBACK[i], false);
      case 'punt': {
        s.secondsLeft -= 30;
        const d = +PUNT[i], land = s.spot + d;
        if (land >= 100) {
          s.headline = 'TOUCHBACK';
          say(s, `${O} punt into the end zone.`);
          return changePossession(s, 20);
        }
        s.headline = `${d}-YARD PUNT`;
        say(s, `${O} punt ${d} yards.`);
        s.ballAbs = abs(s.offense, land);
        s.mini = mini('PUNT RETURN', '', PUNT_RETURN.map(kickLabel));
        s.phase = { t: 'roll', k: 'puntReturn', at: 100 - land };
        return;
      }
      case 'puntReturn': {
        const tok = PUNT_RETURN[i];
        if (tok === 'M') {
          s.headline = 'MUFFED!';
          say(s, `The punt is muffed and ${O} fall on it!`);
          s.spot = 100 - p.at;
          return firstDown(s);
        }
        return returnBall(s, p.at, tok === 'FC' ? '0' : tok, tok === 'FC');
      }
      case 'fumble': {
        const at = Math.min(s.spot + p.n, 99);
        if (total % 2 === 1) {
          s.headline = 'RECOVERED';
          say(s, `${O} fall on their own fumble.`);
          const g = at - s.spot;
          s.spot = at; s.toGo -= g;
          return s.toGo <= 0 ? firstDown(s) : nextDown(s);
        }
        s.headline = 'TURNOVER!';
        say(s, `${D} recover the fumble!`);
        return changePossession(s, 100 - at);
      }
      case 'penalty': {
        const [name, yards] = (p.off ? FLAGS_OFF : FLAGS_DEF)[i];
        let y = yards;
        s.headline = name.toUpperCase();
        if (p.off) {
          if (y >= s.spot) y = Math.floor(s.spot / 2);
          s.spot -= y; s.toGo += y;
          say(s, `${name} on ${O}, ${y} yards. Replay the down.`);
          return nextSnap(s);
        }
        const d = 100 - s.spot;
        if (y >= d) y = Math.floor(d / 2);
        s.spot += y; s.toGo -= y;
        say(s, `${name} on ${D}, ${y} yards.`);
        return s.toGo <= 0 || yards === 15 ? firstDown(s) : nextSnap(s);
      }
      case 'fieldGoal': {
        s.secondsLeft -= 30;
        if (total >= fgNeed(100 - s.spot)) {
          s.score[s.offense] += 3;
          s.headline = "IT'S GOOD!";
          say(s, `Field goal, ${O}! Three points.`);
          return setupKickoff(s, s.offense, 40);
        }
        s.headline = 'NO GOOD';
        say(s, `The kick sails wide. ${D} take over.`);
        return changePossession(s, Math.max(20, 100 - s.spot));
      }
      case 'pat1': case 'pat2': {
        const two = p.k === 'pat2';
        if (total >= (two ? 8 : 5)) {
          s.score[s.offense] += two ? 2 : 1;
          s.headline = two ? 'TWO POINTS!' : 'POINT IS GOOD';
          say(s, two ? `${O} punch in the two-pointer.` : 'The extra point is good.');
        } else {
          s.headline = 'NO GOOD';
          say(s, 'The try fails.');
        }
        return setupKickoff(s, s.offense, 40);
      }
    }
  }

  /** Apply one action. Returns true if it was legal and the state changed. */
  function apply(s, a, rng) {
    const p = s.phase;
    switch (a.t) {
      case 'choose': {
        if (p.t !== 'formation' || !(a.f === 't' || a.f === 'wing')) return false;
        s.formations[p.team] = a.f;
        say(s, `${s.names[p.team]} line up in the ${FORMATION_TITLE[a.f]}.`);
        if (p.team === 0) s.phase = { t: 'formation', team: 1 };
        else setupKickoff(s, s.half === 1 ? 1 - s.firstReceiver : s.firstReceiver, 40);
        return true;
      }
      case 'call': {
        const pl = play(a.id);
        if (!canCall(s) || !pl || pl.formation !== s.formations[s.offense]) return false;
        s.selected = pl.id; s.hitKey = null; s.mini = null;
        s.phase = { t: 'roll', k: 'play', id: pl.id };
        return true;
      }
      case 'punt':
        if (!canCall(s)) return false;
        s.selected = null; s.hitKey = null;
        s.mini = mini('PUNT', 'Into the end zone comes out to the 20', PUNT.map(kickLabel));
        s.phase = { t: 'roll', k: 'punt' };
        return true;
      case 'fg': {
        if (!canCall(s) || !fgInRange(s)) return false;
        const need = fgNeed(100 - s.spot);
        s.selected = null; s.hitKey = null;
        s.mini = mini('FIELD GOAL', `From the ${100 - s.spot}: needs ${need} or better`,
          SUM_KEYS.map((k) => (k >= need ? 'Good!' : 'No good')));
        s.phase = { t: 'roll', k: 'fieldGoal' };
        return true;
      }
      case 'pat': {
        if (p.t !== 'pat') return false;
        const need = a.two ? 8 : 5;
        s.mini = mini(a.two ? 'TRY FOR TWO' : 'EXTRA POINT', `Needs ${need} or better`,
          SUM_KEYS.map((k) => (k >= need ? 'Good!' : 'No good')));
        s.phase = { t: 'roll', k: a.two ? 'pat2' : 'pat1' };
        return true;
      }
      case 'roll':
        if (p.t !== 'roll') return false;
        s.red = 1 + Math.floor(rng() * 6);
        s.blue = 1 + Math.floor(rng() * 6);
        s.rollSeq += 1;
        resolve(s);
        return true;
      case 'half2':
        if (p.t !== 'halftime') return false;
        s.half = 2; s.secondsLeft = s.halfMinutes * 60;
        beginHalf(s);
        return true;
      default: return false;
    }
  }

  /** The Coach: picks the next action for whoever owns the current phase. */
  function aiAction(s, rng) {
    const p = s.phase;
    const pick = (arr) => arr[Math.floor(rng() * arr.length)];
    if (p.t === 'formation') return { t: 'choose', f: rng() < 0.5 ? 't' : 'wing' };
    if (p.t === 'roll') return { t: 'roll' };
    if (p.t === 'halftime') return { t: 'half2' };
    if (p.t === 'pat') {
      const behind = s.score[1 - s.offense] - s.score[s.offense];
      return { t: 'pat', two: behind === 2 || behind === 5 };
    }
    if (p.t !== 'call') return null;
    const plays = PLAYS[s.formations[s.offense] || 't'];
    const of = (kinds) => ({ t: 'call', id: (pick(plays.filter((x) => kinds.includes(x.kind))) || plays[0]).id });
    const toGoal = 100 - s.spot;
    const behind = s.score[1 - s.offense] - s.score[s.offense];
    if (s.down === 4) {
      const desperate = s.half === 2 && s.secondsLeft <= 150 && behind > 0;
      if (desperate && !(fgInRange(s) && behind <= 3)) return of(s.toGo <= 2 ? ['power', 'run'] : ['short', 'long']);
      if (s.toGo <= 1 && toGoal <= 3) return of(['power']);
      if (fgInRange(s)) return { t: 'fg' };
      if (s.toGo <= 1 && s.spot >= 50) return of(['power', 'run']);
      return { t: 'punt' };
    }
    if (s.toGo <= 2) return of(['power', 'run']);
    if (s.toGo >= 8 || (s.down === 3 && s.toGo >= 5)) return of(rng() < 0.6 ? ['short'] : ['long']);
    return { t: 'call', id: pick(plays).id };
  }

  const Engine = {
    PLAYS, FORMATION_TITLE, play, label, newGame, apply, aiAction, owner, canCall,
    fgInRange, lineToGainAbs, clockText, downText, spotName,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Engine;
  else root.Engine = Engine;
})(typeof self !== 'undefined' ? self : this);
