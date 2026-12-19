// node test.mjs : plays computer-vs-computer games and checks the rules hold.
import { createRequire } from 'node:module';
import assert from 'node:assert';
const E = createRequire(import.meta.url)('./engine.js');

let seed = 1963;
const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

const N = 600;
let pts = 0, plays = 0, ties = 0, maxBytes = 0;
const seen = new Set();
for (let g = 0; g < N; g++) {
  const s = E.newGame({ names: ['BLUES', 'REDS'], halfMinutes: 15 }, rng);
  let steps = 0;
  while (s.phase.t !== 'final') {
    assert(++steps < 5000, 'game did not finish');
    const before = s.score[0] + s.score[1];
    if (s.phase.t === 'call') plays++;
    if (s.phase.t === 'roll') seen.add(s.phase.k);
    const a = E.aiAction(s, rng);
    assert(a && E.apply(s, a, rng), 'illegal action ' + JSON.stringify(a) + ' in ' + JSON.stringify(s.phase));
    assert(s.spot >= 0 && s.spot <= 100, 'spot ' + s.spot);
    assert(s.down >= 1 && s.down <= 4, 'down ' + s.down);
    assert(s.ballAbs >= 0 && s.ballAbs <= 100, 'ballAbs');
    assert([0, 1, 2, 3, 6].includes(s.score[0] + s.score[1] - before), 'odd score jump');
    if (s.phase.t === 'call') assert(s.toGo >= 1 && s.spot + s.toGo <= 100 + 30, 'toGo ' + s.toGo);
    maxBytes = Math.max(maxBytes, JSON.stringify(s).length);
  }
  pts += s.score[0] + s.score[1];
  if (s.score[0] === s.score[1]) ties++;
}
for (const k of ['play', 'kickoff', 'kickReturn', 'punt', 'puntReturn', 'fumble', 'penalty', 'runback', 'fieldGoal', 'pat1', 'pat2'])
  assert(seen.has(k), 'never exercised ' + k);

// illegal moves are refused
const s = E.newGame({ names: ['A', 'B'], halfMinutes: 10 }, rng);
assert(!E.apply(s, { t: 'roll' }, rng), 'roll during formation');
assert(!E.apply(s, { t: 'call', id: 't1' }, rng), 'call during formation');
E.apply(s, { t: 'choose', f: 't' }, rng); E.apply(s, { t: 'choose', f: 'wing' }, rng);
assert(!E.apply(s, { t: 'punt' }, rng), 'punt during kickoff');
while (s.phase.t !== 'call') E.apply(s, E.aiAction(s, rng), rng);
const wrong = s.formations[s.offense] === 't' ? 'w1' : 't1';
assert(!E.apply(s, { t: 'call', id: wrong }, rng), "other formation's play");

console.log(`ok: ${N} games, avg ${(pts / N / 2).toFixed(1)} pts/team, ${Math.round(plays / N)} plays/game, ${ties} ties, state <= ${maxBytes} bytes`);
