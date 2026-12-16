import s from './delivery-flow.module.css';
import { FinalRun } from './final-run';

/* Small timelines that loop when played, placed in a post with a ```flow fence holding the figure's name.
   Positions are percentages of the loop; they show order and overlap, not real timings. CSS only. */

/* `send` is a whole round trip. Where the server's answer matters it is split into `request` and `reply`. */
type Bar = { from: number; to: number; kind: 'wait' | 'send' | 'request' | 'reply' | 'miss' | 'reject' | 'login'; label?: string };
/* `windows` shades the stretch from not_before to due_by, so spare time before a deadline does not read as a hole. */
type Panel = {
  title?: string;
  windows?: { from: number; to: number }[];
  marks: { at: number; label?: string }[];
  lanes: { name: string; bars: Bar[] }[];
};
type Flow = { caption: string; panels: Panel[] };

const wait = (from: number, to: number, label?: string): Bar => ({ from, to, kind: 'wait', label });
const send = (from: number, to: number, label?: string): Bar => ({ from, to, kind: 'send', label });

/* one acknowledgement: the request goes out, then the slow answer comes back */
const ack = (from: number, label: string): Bar[] => [
  { from, to: from + 12, kind: 'request', label },
  { from: from + 12, to: from + 32, kind: 'reply', label: 'server ack' },
];

const sharedWindow = [{ at: 16, label: 'not_before' }, { at: 80, label: 'due_by' }];
const thread = (n: number) => ({ name: `thread ${n}`, bars: [wait(0, 16), ...ack(16, `gift ${n}`)] });

const FLOWS: Record<string, Flow> = {
  sequential: {
    caption: 'One loop, one delivery at a time: wait for not_before, send, get the reply before due_by, move on.',
    panels: [{
      windows: [14, 42, 70].map((from) => ({ from, to: from + 16 })),
      marks: [14, 42, 70].flatMap((at) => [{ at, label: 'not_before' }, { at: at + 16, label: 'due_by' }]),
      lanes: [{
        name: 'loop',
        bars: [wait(0, 14), send(14, 26, 'gift 1'), wait(30, 42), send(42, 54, 'gift 2'), wait(58, 70), send(70, 82, 'gift 3')],
      }],
    }],
  },
  parallel: {
    caption: 'Several gifts share a window and the server is slow to ack. One after another, the waits add up; with a thread each, they overlap.',
    panels: [
      {
        title: 'One at a time',
        marks: sharedWindow,
        lanes: [{
          name: 'loop',
          /* gift 3 cannot start until the second answer is back, which is already due_by */
          bars: [wait(0, 16), ...ack(16, 'gift 1'), ...ack(48, 'gift 2'), { from: 80, to: 99, kind: 'miss', label: 'gift 3 late' }],
        }],
      },
      { title: 'A thread each', marks: sharedWindow, lanes: [thread(1), thread(2), thread(3)] },
    ],
  },
  drops: {
    caption: 'Gifts run in parallel, but the stops inside one gift go in order: each needs the receipt from the stop before it.',
    panels: [{
      marks: [{ at: 12, label: 'not_before' }],
      lanes: [
        { name: 'gift A', bars: [wait(0, 12), send(12, 30, 'drop 0'), wait(30, 42, 'after'), send(42, 60, 'drop 1')] },
        {
          name: 'gift B',
          bars: [wait(0, 12), send(12, 28, 'drop 0'), wait(28, 38), send(38, 54, 'drop 1'), wait(54, 72, 'after'), send(72, 90, 'drop 2')],
        },
        { name: 'gift C', bars: [wait(0, 12), send(12, 32, 'one stop')] },
      ],
    }],
  },
  login: {
    caption: 'Credentials rotate mid-run: every request in flight is rejected, one thread logs in, the others wait, then all resend.',
    panels: [{
      marks: [{ at: 26, label: 'rotated' }],
      lanes: [1, 2, 3].map((n) => ({
        name: `thread ${n}`,
        bars: [
          { from: 4, to: 26, kind: 'request', label: 'sending' },
          { from: 26, to: 36, kind: 'reject', label: '401' },
          n === 1 ? { from: 38, to: 62, kind: 'login', label: 'log in' } : wait(38, 62, 'wait'),
          send(64, 88, 'resend'),
        ] satisfies Bar[],
      })),
    }],
  },
};

const END: Partial<Record<Bar['kind'], string>> = { send: '✓', reply: '✓', miss: '✗', reject: '✗' };

export function DeliveryFlow({ name }: { name: string }) {
  if (name === 'replay') return <FinalRun />;
  const flow = FLOWS[name];
  if (!flow) return null;
  return (
    <figure className={s.figure}>
      {/* focusable, so the keyboard can scroll it on a narrow screen */}
      <div className={s.scroll} role="img" aria-label={flow.caption} tabIndex={0}>
        {flow.panels.map((panel, p) => (
          <div key={p} className={s.panel} aria-hidden="true">
            {panel.title && <div className={s.title}>{panel.title}</div>}
            <div className={s.grid}>
              <div className={s.names}>
                {panel.lanes.map((lane) => <div key={lane.name} className={s.name}>{lane.name}</div>)}
              </div>
              <div className={s.plot}>
                {panel.windows?.map((w) => (
                  <div key={w.from} className={s.window} style={{ left: `${w.from}%`, width: `${w.to - w.from}%` }} />
                ))}
                {panel.marks.map((mark) => (
                  <div key={mark.at} className={s.mark} style={{ left: `${mark.at}%` }}>
                    {mark.label && <span>{mark.label}</span>}
                  </div>
                ))}
                <div className={s.reveal}>
                  {panel.lanes.map((lane) => (
                    <div key={lane.name} className={s.lane}>
                      {lane.bars.map((bar) => (
                        <div
                          key={bar.from}
                          className={`${s.bar} ${s[bar.kind]}`}
                          style={{ left: `${bar.from}%`, width: `${bar.to - bar.from}%` }}
                        >
                          <span>{[bar.label, END[bar.kind]].filter(Boolean).join(' ')}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
                <div className={s.head} />
              </div>
            </div>
          </div>
        ))}
      </div>
      <figcaption className={s.caption}>
        <span>{flow.caption}</span>
        <label className={s.play}>
          <input type="checkbox" />
          <span className={s.off}>▶ Play</span>
          <span className={s.on}>❚❚ Pause</span>
        </label>
      </figcaption>
    </figure>
  );
}
