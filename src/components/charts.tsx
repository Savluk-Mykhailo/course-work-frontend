import { useState } from 'react';
import { WEEKDAYS_SHORT } from '../lib/format';

/**
 * Single-series bar chart, hand-rolled SVG. Black bars over hairline rules;
 * the highlighted bucket (current day / month) takes the one accent.
 * Hover shows the exact value; every bar also carries a <title>.
 */
export function BarChart({
  data,
  highlight,
  format,
  height = 260,
}: {
  data: { label: string; value: number }[];
  highlight?: number;
  format: (n: number) => string;
  height?: number;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 960;
  const padL = 64;
  const padR = 8;
  const padT = 28;
  const padB = 28;
  const max = Math.max(0, ...data.map((d) => d.value));
  const top = niceMax(max);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * top);
  const innerW = W - padL - padR;
  const innerH = height - padT - padB;
  const step = data.length ? innerW / data.length : innerW;
  const gap = Math.max(2, Math.min(8, step * 0.25));
  const bw = Math.max(1, step - gap);
  const y = (v: number) => padT + innerH - (top ? (v / top) * innerH : 0);
  const labelEvery = data.length > 16 ? Math.ceil(data.length / 16) : 1;

  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${height}`} role="img" aria-label="Стовпчикова діаграма доходів">
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke={i === 0 ? '#111' : '#D9D9DC'} strokeWidth={1} />
            <text x={padL - 8} y={y(t) + 4} textAnchor="end">
              {shortNum(t)}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = padL + i * step + gap / 2;
          const h = Math.max(0, y(0) - y(d.value));
          const isHi = i === highlight;
          const isHover = i === hover;
          return (
            <g
              key={i}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              style={{ cursor: 'default' }}
            >
              {/* hit target taller than the bar */}
              <rect x={padL + i * step} y={padT} width={step} height={innerH} fill="transparent" />
              <rect
                x={x}
                y={y(0) - h}
                width={bw}
                height={h}
                fill={isHi ? '#FF4F00' : '#111'}
                opacity={hover !== null && !isHover ? 0.35 : 1}
              >
                <title>
                  {d.label}: {format(d.value)}
                </title>
              </rect>
              {i % labelEvery === 0 && (
                <text x={x + bw / 2} y={height - 8} textAnchor="middle" style={isHi ? { fill: '#111', fontWeight: 700 } : undefined}>
                  {d.label}
                </text>
              )}
              {(isHover || (hover === null && isHi && d.value > 0)) && (
                <text
                  x={Math.min(Math.max(x + bw / 2, padL + 40), W - 40)}
                  y={y(d.value) - 8}
                  textAnchor="middle"
                  style={{ fill: '#111', fontWeight: 700, fontSize: 13 }}
                >
                  {format(d.value)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function niceMax(v: number): number {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

function shortNum(n: number): string {
  if (n >= 1_000_000) return `${+(n / 1_000_000).toFixed(1)} млн`;
  if (n >= 1000) return `${+(n / 1000).toFixed(1)} тис`;
  return String(Math.round(n));
}

/**
 * Weekday heatmap: one row per entity, seven cells, magnitude as opacity of black.
 * The row's busiest day is outlined with the accent.
 */
export function WeekdayHeatmap({
  rows,
  nameHeader,
  totalHeader,
  unit,
}: {
  rows: { key: number; name: string; values: number[]; total: string }[];
  nameHeader: string;
  totalHeader: string;
  unit: string;
}) {
  const max = Math.max(1, ...rows.flatMap((r) => r.values));
  return (
    <div className="table-wrap">
      <div className="heat" style={{ minWidth: 640 }}>
        <div className="heat-row head">
          <div>{nameHeader}</div>
          {WEEKDAYS_SHORT.map((d) => (
            <div key={d} style={{ textAlign: 'right' }}>
              {d}
            </div>
          ))}
          <div style={{ textAlign: 'right' }}>{totalHeader}</div>
        </div>
        {rows.map((r) => {
          const peak = Math.max(...r.values);
          return (
            <div className="heat-row" key={r.key}>
              <div style={{ fontWeight: 500, alignSelf: 'center' }}>{r.name}</div>
              {r.values.map((v, i) => {
                const a = v / max;
                const isPeak = v > 0 && v === peak;
                return (
                  <div
                    key={i}
                    className="heat-cell"
                    title={`${r.name}, ${WEEKDAYS_SHORT[i]}: ${v} ${unit}`}
                    style={{
                      background: v ? `rgba(17,17,17,${0.08 + a * 0.92})` : 'transparent',
                      color: a > 0.45 ? '#fff' : '#111',
                      outline: isPeak ? '2px solid #FF4F00' : v ? 'none' : '1px solid #D9D9DC',
                      outlineOffset: -2,
                    }}
                  >
                    {v}
                  </div>
                );
              })}
              <div className="num num-s" style={{ textAlign: 'right', alignSelf: 'center' }}>
                {r.total}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
