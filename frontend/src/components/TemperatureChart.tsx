export interface Reading { id: number; created_at: string; temperature_c: number }

const WIDTH = 794;
const HEIGHT = 270;
const LEFT = 70;
const RIGHT = 40;
const TOP = 34;
const BOTTOM = 220;

export function TemperatureChart({ readings }: { readings: Reading[] }) {
  const values = readings.map((r) => r.temperature_c);
  const low = Math.floor(Math.min(...values, 37));
  const high = Math.ceil(Math.max(...values, 39));
  const x = (i: number) =>
    readings.length === 1 ? (LEFT + WIDTH - RIGHT) / 2 : LEFT + (i * (WIDTH - LEFT - RIGHT)) / (readings.length - 1);
  const y = (t: number) => BOTTOM - ((t - low) / (high - low)) * (BOTTOM - TOP);
  const points = readings.map((r, i) => ({ ...r, x: x(i), y: y(r.temperature_c) }));
  const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { weekday: "short" });
  const description = readings.map((r) => `${day(r.created_at)} ${r.temperature_c} °C`).join(", ");

  return (
    <svg className="chart" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`Temperature: ${description}`}>
      {Array.from({ length: high - low + 1 }, (_, i) => low + i).map((t) => (
        <g key={t}>
          <line x1="46" x2={WIDTH} y1={y(t)} y2={y(t)} />
          <text x="0" y={y(t) + 5} className="axis">{t}°</text>
        </g>
      ))}
      <polyline points={points.map((p) => `${p.x},${p.y}`).join(" ")} />
      {points.map((p) => (
        <g key={p.id} textAnchor="middle">
          <circle cx={p.x} cy={p.y} r="8" />
          <text x={p.x} y={p.y - 18}>{p.temperature_c.toFixed(1)}</text>
          <text x={p.x} y={HEIGHT - 8} className="axis">{day(p.created_at)}</text>
        </g>
      ))}
    </svg>
  );
}
