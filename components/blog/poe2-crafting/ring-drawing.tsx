/* An original drawing, not the game's art: a round-banded bronze ring seen from the front, with an oval stone. */

const CX = 80;
const CY = 42;
/** A point on an oval around the stone's centre, `i` eighths of the way round. Rounded so the server and the browser agree. */
const at = (rx: number, ry: number, i: number) => {
  const a = (i / 8) * 2 * Math.PI;
  return `${(CX + rx * Math.cos(a)).toFixed(1)},${(CY + ry * Math.sin(a)).toFixed(1)}`;
};
const FACETS = ['#1d4f9c', '#173f80', '#1b4a93', '#2a68bd', '#3f86dc', '#5ea3f0', '#4a90e4', '#2f70c6'];

export function RingDrawing({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 160 150" aria-hidden="true">
      <defs>
        <linearGradient id="ring-band" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e2b877" />
          <stop offset=".45" stopColor="#9a6a35" />
          <stop offset="1" stopColor="#4d3118" />
        </linearGradient>
        <radialGradient id="ring-glow">
          <stop offset="0" stopColor="#3f86dc" stopOpacity=".42" />
          <stop offset="1" stopColor="#3f86dc" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx={CX} cy={CY + 8} rx="76" ry="50" fill="url(#ring-glow)" />
      {/* the band, with a worn inner edge and a line of dots pressed into it */}
      <circle cx={CX} cy="94" r="42" fill="none" stroke="url(#ring-band)" strokeWidth="12" />
      <circle cx={CX} cy="94" r="36.5" fill="none" stroke="#2c1b0c" strokeWidth="2" />
      <circle cx={CX} cy="94" r="42" fill="none" stroke="#f3d6a0" strokeOpacity=".5" strokeWidth="2" strokeDasharray=".1 7" strokeLinecap="round" />
      {/* two leaves holding the stone */}
      <path d="M80 66 C62 70 48 62 42 48 C56 50 68 54 80 66Z" fill="#8a5c2c" stroke="#e2b877" strokeOpacity=".6" />
      <path d="M80 66 C98 70 112 62 118 48 C104 50 92 54 80 66Z" fill="#5f3d1c" stroke="#e2b877" strokeOpacity=".4" />
      {/* the stone */}
      <ellipse cx={CX} cy={CY} rx="31" ry="25" fill="url(#ring-band)" />
      <ellipse cx={CX} cy={CY} rx="27.5" ry="21.5" fill="#0e2a57" />
      {FACETS.map((fill, i) => (
        <polygon key={fill} points={`${at(26.5, 20.5, i)} ${at(26.5, 20.5, i + 1)} ${at(14, 10.5, i + 1)} ${at(14, 10.5, i)}`} fill={fill} />
      ))}
      <polygon points={FACETS.map((_, i) => at(14, 10.5, i)).join(' ')} fill="#3b7fd6" />
      <polygon points={`${at(14, 10.5, 4)} ${at(14, 10.5, 5)} ${at(14, 10.5, 6)} ${at(14, 10.5, 7)}`} fill="#a9d0ff" opacity=".55" />
    </svg>
  );
}
