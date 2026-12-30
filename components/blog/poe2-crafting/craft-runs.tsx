'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { prefersReducedMotion } from '@/lib/dom';
import { cn } from '@/lib/utils';
import base from '../media-server/media-server.module.css';
import { CraftPicker, useCraftChoice } from './craft-picker';
import { DONE, loadOdds, playCraft, type CraftOdds, type Move } from './craft-sim';
import type { Goal } from './goals';
import type { Level } from './plans';
import styles from './crafting.module.css';

/* Plays the plan for the chosen goal on the page: a diagram of where the moves and the money go, one craft to watch, and a thousand to compare. */

/** How many crafts to run. Goals that take tens of thousands of moves get fewer, so the page doesn't freeze. */
const runsFor = ({ average }: CraftOdds) => (average.moves > 20_000 ? 100 : 1000);
const BARS = 30;

const whole = (n: number) => Math.round(n).toLocaleString('en-US');
const short = (n: number) => (n < 9.95 ? String(Number(n.toFixed(1))) : whole(n));
const rate = (p: number) => (p >= 0.995 ? 'Always' : p >= 0.095 ? `${Math.round(p * 100)}%` : p > 0 ? `1 in ${whole(Number((1 / p).toPrecision(2)))}` : '–');
const lasts = (seconds: number) => (seconds < 60 ? `${Math.round(seconds)} sec` : seconds < 5400 ? `${whole(seconds / 60)} min` : `${short(seconds / 3600)} hours`);
const sum = (list: number[]) => list.reduce((total, n) => total + n, 0);
/** The value that this share of a sorted list is below. */
const point = (sorted: number[], share: number) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))];

const named = ({ orb, omens }: Move) => (omens.length ? `${orb} with Omen of ${omens.join(' and ')}` : orb);

/** Runs something every frame until it says it's done. Starting again, or leaving the page, stops the one before. */
function useFrames() {
  const frame = useRef(0);
  const stop = useCallback(() => cancelAnimationFrame(frame.current), []);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const start = useCallback((step: (elapsed: number) => boolean) => {
    stop();
    let from: number | undefined;
    const tick = (now: number) => { from ??= now; if (step(now - from)) frame.current = requestAnimationFrame(tick); };
    frame.current = requestAnimationFrame(tick);
  }, [stop]);
  return { start, stop };
}

/* ---------- the diagram ---------- */

/** The craft in two stages: rolling the second key mod (spot 1), then everything after it (spots 2 to 5). */
type Stage = 1 | 2;
const stageOf = (spot: number) => Math.min(spot, 2) as Stage;
interface Totals { moves: Record<Stage, number>; cost: Record<Stage, number>; /** How often the second key mod came off again. */ falls: number }

const averageOf = ({ spots }: CraftOdds): Totals => {
  const [first, ...later] = spots;
  return {
    moves: { 1: first.uses, 2: sum(later.map((s) => s.uses)) },
    cost: { 1: first.cost, 2: sum(later.map((s) => s.cost)) },
    falls: sum(later.map((s) => s.uses * s.to[0])),
  };
};

interface DiagramProps { totals: Totals; seconds: number; picked: Stage | null; onPick: (stage: Stage | null) => void; /** Where the craft being watched is. */ live?: number }

function Diagram({ totals, seconds, picked, onPick, live }: DiagramProps) {
  const { moves, cost, falls } = totals;
  const stage = (n: Stage, title: string) => (
    <button type="button" className={cn(styles.runStage, live !== undefined && live < DONE && stageOf(live) === n && styles.runLive, picked === n && styles.runPicked)} aria-pressed={picked === n} onClick={() => onPick(picked === n ? null : n)}>
      <b>{title}</b>
      <span>{short(moves[n])} moves, {lasts(moves[n] * seconds)}</span>
      <span>{short(cost[n])} Divine</span>
      <small>{picked === n ? 'Hide the odds' : 'Show the odds'}</small>
    </button>
  );
  return (
    <div className={styles.runMap}>
      <p>{live === undefined ? 'An average craft, starting from the locked mod:' : 'This craft:'}</p>
      <div className={styles.runFlow}>
        {stage(1, 'Roll the second key mod')}
        <i aria-hidden="true">→</i>
        {stage(2, 'Add the other four mods')}
        <i aria-hidden="true">→</i>
        <div className={cn(styles.runStage, styles.runEnd, live === DONE && styles.runLive)}><b>Done</b><span>All six mods</span></div>
        <p className={styles.runFall}><span>Key mod lost {live === undefined ? `${short(falls)}× on average` : `${falls}×`}</span></p>
      </div>
    </div>
  );
}

/** What to use in a stage, and how often it works. */
function Rates({ odds, stage }: { odds: CraftOdds; stage: Stage }) {
  const name = (move: number) => {
    const { orb, omens } = odds.moves[move];
    return <>{orb}{omens.length > 0 && <small>Omen of {omens.join(' and ')}</small>}</>;
  };
  if (stage === 1) {
    return (
      <div className={styles.runOdds}>
        <table>
          <caption>Rolling the second key mod</caption>
          <thead><tr><th scope="col">What you use</th><th scope="col">Share of moves</th><th scope="col">Lands it</th></tr></thead>
          <tbody>{odds.spots[0].moves.map((m) => <tr key={m.move}><th scope="row">{name(m.move)}</th><td>{Math.round(m.share * 100)}%</td><td>{rate(sum(m.to.slice(1)))}</td></tr>)}</tbody>
        </table>
        <p>{odds.spots[0].moves.some((m) => !sum(m.to.slice(1))) && 'A dash means that move can’t land it. It’s there to clear junk or to set up the other mods. '}Moves that make up less than 3% aren’t listed.</p>
      </div>
    );
  }
  return (
    <div className={styles.runOdds}>
      <table className={styles.runLeft}>
        <caption>Adding the other four mods</caption>
        <thead><tr><th scope="col">Useful mods so far</th><th scope="col">Used most</th><th scope="col">Adds one</th><th scope="col">Loses one</th></tr></thead>
        <tbody>
          {odds.spots.slice(1).map(({ to, moves }, i) => (
            <tr key={i}><th scope="row">{i + 2} of 6</th><td>{moves.length > 0 && name(moves[0].move)}</td><td>{rate(sum(to.slice(i + 2)))}</td><td>{rate(sum(to.slice(0, i + 1)))}</td></tr>
          ))}
        </tbody>
      </table>
      <p>These are the chances for one move, over everything the plan uses at that point. The rest of the time the count stays the same, for example when it adds or removes junk.</p>
    </div>
  );
}

/* ---------- a thousand crafts ---------- */

interface Batch { moves: number[]; costs: number[] }
type Unit = 'time' | 'divine';

/** A round number just above n / BARS, so the bars start and end at readable values. */
function barWidth(n: number): number {
  const rough = n / BARS;
  const size = 10 ** Math.floor(Math.log10(rough));
  return size * ([1, 1.5, 2, 3, 4, 5, 7.5, 10].find((m) => m * size >= rough) ?? 10);
}

function Results({ batch, seconds, shown }: { batch: Batch; seconds: number; shown: number }) {
  const [unit, setUnit] = useState<Unit>('divine');
  const [over, setOver] = useState<number | null>(null);
  const sorted = useMemo(() => ({ moves: [...batch.moves].sort((a, b) => a - b), costs: [...batch.costs].sort((a, b) => a - b) }), [batch]);

  /* Time is shown in one unit for the whole axis, picked by how long the slow crafts take. */
  const slow = point(sorted.moves, 0.98) * seconds;
  const [size, name] = unit === 'divine' ? [1, 'Divine'] : slow < 5400 ? [60, 'min'] : [3600, 'hours'];
  const all = unit === 'divine' ? batch.costs : batch.moves.map((m) => (m * seconds) / size);
  const middle = unit === 'divine' ? point(sorted.costs, 0.5) : (point(sorted.moves, 0.5) * seconds) / size;
  const half = unit === 'divine' ? `${short(middle)} Divine` : lasts(middle * size);
  const width = barWidth(unit === 'divine' ? point(sorted.costs, 0.98) : slow / size);
  const count = (list: number[]) => { const bars = Array<number>(BARS).fill(0); for (const n of list) bars[Math.min(BARS - 1, Math.floor(n / width))]++; return bars; };
  const bars = count(all.slice(0, shown));
  const tallest = Math.max(...count(all));
  const tick = (n: number) => Number(n.toPrecision(3)).toLocaleString('en-US');

  const rows: Array<[string, number]> = [['1 in 10 need less than', 0.1], ['Half need less than', 0.5], ['1 in 10 need more than', 0.9]];
  return (
    <div className={styles.runResults}>
      <div className={styles.runHead}>
        <p className={base.ptitle}>{whole(shown)} crafts, by {unit === 'time' ? 'how long they took' : 'what they cost'}</p>
        <div className={base.seg} role="group" aria-label="Show">
          {([['divine', 'Divine'], ['time', 'Time']] as const).map(([value, label]) => <button key={value} type="button" aria-pressed={unit === value} onClick={() => { setUnit(value); setOver(null); }}>{label}</button>)}
        </div>
      </div>
      <div className={styles.runChart} role="img" aria-label={`Half of the crafts ${unit === 'divine' ? 'cost' : 'took'} less than ${half}. The table below has the numbers.`} onPointerLeave={() => setOver(null)}>
        <div className={styles.runBars}>
          {bars.map((n, i) => <i key={i} className={cn(over === i && styles.runOver)} onPointerEnter={() => setOver(i)} onPointerDown={() => setOver(i)}><b style={{ height: `${(n / tallest) * 100}%` }} /></i>)}
          <span className={styles.runMiddle} style={{ left: `${Math.min(100, (middle / (width * BARS)) * 100)}%` }}>half {unit === 'divine' ? 'cost less than' : 'done by'} {half}</span>
        </div>
        <div className={styles.runAxis}><span>0</span><span>{tick((width * BARS) / 2)}</span><span>{tick(width * BARS)} {name} or more</span></div>
      </div>
      <p className={styles.runRead}>
        {over === null ? 'Point at a bar to see how many crafts it holds.' : <><b>{bars[over]} crafts</b> {unit === 'divine' ? 'cost' : 'took'} {over === BARS - 1 ? `${tick(over * width)} ${name} or more` : `${tick(over * width)} to ${tick((over + 1) * width)} ${name}`}</>}
      </p>
      <table>
        <thead><tr><th scope="col"><span className="sr-only">How many crafts</span></th><th scope="col">Divine</th><th scope="col">Moves</th><th scope="col">Time</th></tr></thead>
        <tbody>{rows.map(([label, share]) => <tr key={label}><th scope="row">{label}</th><td>{short(point(sorted.costs, share))}</td><td>{whole(point(sorted.moves, share))}</td><td>{lasts(point(sorted.moves, share) * seconds)}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

/* ---------- the panel ---------- */

interface Path { move: number[]; spot: number[]; cost: number[]; /** When each move happens, in milliseconds. */ at: number[] }

/** One craft with a time for every move. Moves that change nothing fly by, and the ones that do are slow enough to see. */
function record(odds: CraftOdds): Path {
  const path: Path = { move: [], spot: [], cost: [], at: [] };
  playCraft(odds, (move, spot, cost) => { path.move.push(move); path.spot.push(spot); path.cost.push(cost); });
  const changes = path.spot.filter((s, i) => s !== (path.spot[i - 1] ?? 1)).length;
  const slow = Math.min(450, 8000 / changes);
  const fast = Math.min(90, 6000 / path.spot.length);
  let clock = 0;
  path.at = path.spot.map((s, i) => (clock += s === (path.spot[i - 1] ?? 1) ? fast : slow));
  return path;
}

type Kit = typeof import('./goal-editor');
type Loaded = { key: string; odds: CraftOdds } | { key: string; failed: true };
/** How long the reader has to stop changing the goal before it gets worked out, in milliseconds. */
const PAUSE = 600;

/** Everything that starts over when the item changes. */
function Runs({ id, level, seconds, onSeconds }: { id: string; level: Level; seconds: number; onSeconds: (n: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [kit, setKit] = useState<Kit | null>(null);
  const [own, setOwn] = useState<Goal | null>(null);
  const [result, setResult] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);
  const [near, setNear] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [picked, setPicked] = useState<Stage | null>(null);
  const [craft, setCraft] = useState<{ path: Path; made: number } | null>(null);
  const [batch, setBatch] = useState<Batch | null>(null);
  const [shown, setShown] = useState(0);
  const { start, stop } = useFrames();

  const preset = useMemo(() => kit?.goalFor(id, level), [kit, id, level]);
  const goal = own ?? preset;
  const key = own ? JSON.stringify(own) : 'preset';
  const todo = own && kit ? kit.missing(own) : '';

  /* The mods and the odds are only downloaded when the reader gets close to the diagram. */
  useEffect(() => {
    const io = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: '600px' });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!near) return;
    let current = true;
    import('./goal-editor').then((m) => { if (current) { setKit(m); setFailed(false); } }, () => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [near, attempt]);
  /* A ready-made goal's odds are a download. A goal the reader made gets worked out here, once they stop changing it. */
  useEffect(() => {
    if (!near || !kit || todo) return;
    let current = true;
    const done = (odds: CraftOdds | null) => { if (current) setResult(odds ? { key, odds } : { key, failed: true }); };
    if (!own) {
      loadOdds(id, level).then(done, () => done(null));
      return () => { current = false; };
    }
    let giveUp = () => {};
    const timer = setTimeout(() => { giveUp = kit.solveGoal(own, done); }, PAUSE);
    return () => { current = false; clearTimeout(timer); giveUp(); };
  }, [id, level, near, kit, own, key, todo, attempt]);

  /** The last odds that arrived stay up, faded, while new ones are on the way. */
  const [latest, setLatest] = useState<CraftOdds | null>(null);
  if (result && 'odds' in result && result.odds !== latest) setLatest(result.odds);
  const odds = latest;
  const ready = result?.key === key && 'odds' in result && !todo;
  const broken = failed || (result?.key === key && 'failed' in result);
  const retry = () => { setResult(null); setAttempt(attempt + 1); };
  const change = useCallback((next: Goal | null) => {
    stop();
    setCraft(null);
    setBatch(null);
    setOwn(next && JSON.stringify(next) !== JSON.stringify(preset) ? next : null);
  }, [preset, stop]);
  /* Kept between renders, so the lists aren't built again on every frame of an animation. */
  const editor = useMemo(() => kit && goal && <kit.GoalEditor goal={goal} level={level} onChange={change} />, [kit, goal, level, change]);

  const watch = () => {
    const path = record(odds!);
    const total = path.at.length;
    setBatch(null);
    setPicked(null);
    if (prefersReducedMotion()) { stop(); setCraft({ path, made: total }); return; }
    let made = 0;
    setCraft({ path, made });
    start((elapsed) => {
      while (made < total && path.at[made] <= elapsed) made++;
      setCraft({ path, made });
      return made < total;
    });
  };
  const run = () => {
    const runs = runsFor(odds!);
    const moves: number[] = [];
    const costs: number[] = [];
    const still = prefersReducedMotion();
    let from: number | undefined;
    setCraft(null);
    setPicked(null);
    /* Long crafts take a while to play, so it does a little each frame and the page never freezes. The bars start once all of them are in. */
    start((elapsed) => {
      if (from === undefined) {
        for (const until = performance.now() + 10; moves.length < runs && performance.now() < until;) {
          const craft = playCraft(odds!);
          moves.push(craft.moves);
          costs.push(craft.cost);
        }
        if (moves.length < runs) return true;
        from = elapsed;
        setBatch({ moves, costs });
        setShown(still ? runs : 0);
        return !still;
      }
      const n = Math.min(runs, Math.ceil(((elapsed - from) / 1500) * runs));
      setShown(n);
      return n < runs;
    });
  };

  const made = craft?.made ?? 0;
  const finished = craft !== null && made === craft.path.at.length;
  const live = craft ? (made ? craft.path.spot[made - 1] : 1) : undefined;
  let totals = odds && averageOf(odds);
  if (craft) {
    totals = { moves: { 1: 0, 2: 0 }, cost: { 1: 0, 2: 0 }, falls: 0 };
    for (let i = 0; i < made; i++) {
      const { spot, cost } = craft.path;
      const from = stageOf(i ? spot[i - 1] : 1);
      totals.moves[from]++;
      totals.cost[from] += cost[i] - (i ? cost[i - 1] : 0);
      if (from === 2 && spot[i] === 1) totals.falls++;
    }
  }

  const again = <button type="button" className={base.btn} onClick={retry}>Try again</button>;
  return (
    <div ref={ref}>
      {editor && (
        <div className={styles.runGoal}>
          <div>
            <p className={base.ptitle}>{own ? 'Your goal' : 'The goal'}</p>
            {own ? <button type="button" onClick={() => change(null)}>Back to the ready-made one</button> : <span>Change any of it to make your own</span>}
          </div>
          {editor}
        </div>
      )}
      <div className={styles.runStatus} role="status">
        {todo ? <p>{todo}</p> : broken ? <><p>{own ? 'That goal couldn’t be worked out.' : 'The odds didn’t load.'}</p>{again}</> : own && (ready ? <p>Worked out for your goal.</p> : <p>Working out the best plan for your goal. This can take a few seconds…</p>)}
      </div>
      {totals ? (
        <div className={styles.runBusy} aria-busy={!ready}>
          <Diagram totals={totals} seconds={seconds} picked={picked} onPick={setPicked} live={live} />
          {odds && picked !== null && <Rates odds={odds} stage={picked} />}
        </div>
      ) : !broken && <div className={styles.runWait}><p>Loading the odds…</p></div>}
      <div className={cn(styles.row, styles.runControls)}>
        <button type="button" className={cn(base.btn, base.pri)} disabled={!ready} onClick={run}>Run {whole(odds ? runsFor(odds) : 1000)} crafts</button>
        <button type="button" className={base.btn} disabled={!ready} onClick={watch}>Watch one craft</button>
        <label className={styles.runSeconds}>
          <span>Seconds per move: <b>{seconds}</b></span>
          <input type="range" min={1} max={15} value={seconds} onChange={(e) => onSeconds(Number(e.target.value))} />
        </label>
      </div>

      {craft && (
        <div className={styles.runCraft} aria-live={finished ? 'polite' : 'off'}>
          <p><b>{whole(made)} moves</b><b>{lasts(made * seconds)}</b><b>{short(made ? craft.path.cost[made - 1] : 0)} Divine</b></p>
          <p>{finished ? 'Done, all six mods are on. Watch another one and it can look very different.' : made ? (live! > 1 ? `${live} of 6 useful mods. ` : 'Looking for the second key mod. ') + named(odds!.moves[craft.path.move[made - 1]]) : 'Starting with the locked base…'}</p>
        </div>
      )}
      {batch && <Results batch={batch} seconds={seconds} shown={shown} />}
    </div>
  );
}

/** How many moves, how much time and how many Divine Orbs it takes to reach the chosen goal. */
export function CraftRuns() {
  const { id, level } = useCraftChoice();
  const [seconds, setSeconds] = useState(3);
  return (
    <div className={base.try}>
      <div className={base.tag}><span>Try it · how long it takes</span><span>simulated crafts</span></div>
      <div className={base.body}>
        <CraftPicker id={id} level={level} />
        <Runs key={`${id}-${level}`} id={id} level={level} seconds={seconds} onSeconds={setSeconds} />
        <p className={base.note}>
          A move is one orb, bone or essence, with any omens it needs. How long one takes you is a guess, so set it yourself. Getting the locked base, buying orbs and the finishing touches aren’t counted. “Good” and “near perfect” set how high the other mods have to roll. These crafts use a simplified item, so costs can be off by up to about 20%.
        </p>
      </div>
    </div>
  );
}
