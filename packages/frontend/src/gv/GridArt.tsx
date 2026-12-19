import { useId } from 'react';

/**
 * Original illustration of a high-voltage transmission corridor (pylons and
 * catenary lines), drawn in SVG so it needs no external image. Duotone ink /
 * rust with gold insulators, matching the editorial palette.
 */
type Tower = { x: number; base: number; h: number; w: number; o: number };

const TOWERS: Tower[] = [
  { x: 120, base: 330, h: 120, w: 46, o: 0.38 },
  { x: 520, base: 336, h: 150, w: 58, o: 0.5 },
  { x: 980, base: 346, h: 215, w: 82, o: 0.75 },
  { x: 1500, base: 360, h: 310, w: 118, o: 1 },
];

function arms(t: Tower) {
  const top = t.base - t.h;
  return [
    { y: top + t.h * 0.1, half: t.w * 0.95 },
    { y: top + t.h * 0.3, half: t.w * 1.15 },
    { y: top + t.h * 0.5, half: t.w * 1.3 },
  ];
}

function Pylon({ t }: { t: Tower }) {
  const top = t.base - t.h;
  const bw = t.w * 0.75;
  const tw = t.w * 0.08;
  const sw = Math.max(1, t.w / 40);
  const braces = Array.from({ length: 6 }, (_, i) => i / 6);
  const at = (f: number) => ({ y: top + t.h * f, half: tw + (bw - tw) * f });
  return (
    <g stroke="currentColor" strokeWidth={sw} fill="none" opacity={t.o} strokeLinejoin="round">
      <path d={`M${t.x - tw},${top} L${t.x - bw},${t.base} M${t.x + tw},${top} L${t.x + bw},${t.base}`} />
      {braces.map((f, i) => {
        const a = at(f);
        const b = at(f + 1 / 6);
        return (
          <path
            key={i}
            d={`M${t.x - a.half},${a.y} L${t.x + b.half},${b.y} M${t.x + a.half},${a.y} L${t.x - b.half},${b.y} M${t.x - b.half},${b.y} L${t.x + b.half},${b.y}`}
          />
        );
      })}
      {arms(t).map((a, i) => (
        <g key={i}>
          <path d={`M${t.x - a.half},${a.y} L${t.x + a.half},${a.y} M${t.x - a.half},${a.y} L${t.x},${a.y - t.h * 0.07} L${t.x + a.half},${a.y}`} />
          <path d={`M${t.x - a.half},${a.y} v${t.h * 0.035} M${t.x + a.half},${a.y} v${t.h * 0.035}`} stroke="#c9a84c" strokeWidth={sw * 2.4} />
        </g>
      ))}
      <path d={`M${t.x},${top} V${top - t.h * 0.1}`} />
    </g>
  );
}

function Lines({ a, b }: { a: Tower; b: Tower }) {
  const A = arms(a);
  const B = arms(b);
  const sw = Math.max(0.6, (a.w + b.w) / 2 / 70);
  const sag = (b.x - a.x) * 0.045;
  return (
    <g stroke="currentColor" fill="none" strokeWidth={sw} opacity={Math.min(a.o, b.o) * 0.9}>
      {A.map((p, i) => {
        const q = B[i];
        return [-1, 1].map((s) => {
          const x1 = a.x + s * p.half;
          const x2 = b.x + s * q.half;
          const y1 = p.y + a.h * 0.035;
          const y2 = q.y + b.h * 0.035;
          return <path key={`${i}${s}`} d={`M${x1},${y1} Q${(x1 + x2) / 2},${Math.max(y1, y2) + sag} ${x2},${y2}`} />;
        });
      })}
    </g>
  );
}

export function GridArt({ className }: { className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 1600 420" preserveAspectRatio="xMidYMid slice" className={className} role="img" aria-label="Pylônes et lignes haute tension au crépuscule">
      <defs>
        <linearGradient id={`${id}sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0e0d0b" />
          <stop offset="0.55" stopColor="#2a130c" />
          <stop offset="1" stopColor="#8a2a15" />
        </linearGradient>
        <radialGradient id={`${id}sun`} cx="0.22" cy="0.86" r="0.5">
          <stop offset="0" stopColor="#c9a84c" stopOpacity="0.85" />
          <stop offset="0.35" stopColor="#d94f2b" stopOpacity="0.4" />
          <stop offset="1" stopColor="#d94f2b" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}ground`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#120e0b" />
          <stop offset="1" stopColor="#070605" />
        </linearGradient>
      </defs>
      <rect width="1600" height="420" fill={`url(#${id}sky)`} />
      <rect width="1600" height="420" fill={`url(#${id}sun)`} />
      <path d="M0,350 C200,320 360,345 560,330 C780,312 960,350 1180,336 C1360,325 1500,345 1600,338 V420 H0Z" fill={`url(#${id}ground)`} opacity="0.9" />
      <g style={{ color: '#f5f0e8' }}>
        {TOWERS.slice(0, -1).map((t, i) => (
          <Lines key={i} a={t} b={TOWERS[i + 1]} />
        ))}
        {TOWERS.map((t) => (
          <Pylon key={t.x} t={t} />
        ))}
      </g>
      <path d="M0,376 C300,360 700,384 1100,368 C1350,358 1500,372 1600,366 V420 H0Z" fill="#070605" />
    </svg>
  );
}
