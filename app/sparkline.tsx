import { useId } from "react";

// Adapted from devl's Dashboard Header and Status Console. Split paths at gaps.
export function Sparkline({
  values,
  active,
}: {
  values: (number | null)[];
  active?: number;
}) {
  const id = useId();
  const valid = values.filter((v) => v !== null);
  if (!valid.length) return <span className="spark">—</span>;
  const max = Math.max(...valid, 0.001);
  const points = values.map((v, i) =>
    v === null
      ? null
      : {
          x: values.length === 1 ? 60 : (i * 120) / (values.length - 1),
          y: 30 - (v / max) * 26,
        },
  );
  const segments: { x: number; y: number }[][] = [];
  points.forEach((p, i) => {
    if (!p) return;
    if (!points[i - 1]) segments.push([]);
    segments[segments.length - 1].push(p);
  });
  const focus = points[active ?? points.length - 1];
  return (
    <svg className="spark" aria-hidden="true" viewBox="0 0 120 34">
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".24" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      {segments.map((segment) => {
        const first = segment[0],
          last = segment[segment.length - 1];
        const line = `M${segment.map((p) => [p.x, p.y].join(",")).join(" L")}`;
        return (
          <g key={first.x}>
            <path
              fill={`url(#${id})`}
              d={`${line} L${last.x} 34 H${first.x} Z`}
            />
            <path
              d={line}
              stroke="currentColor"
              strokeWidth="2"
              fill="none"
              strokeLinejoin="round"
            />
            {segment.length === 1 && (
              <circle cx={first.x} cy={first.y} r="2" fill="currentColor" />
            )}
          </g>
        );
      })}
      {focus && (
        <circle
          cx={focus.x}
          cy={focus.y}
          r="3.5"
          stroke="white"
          fill="currentColor"
        />
      )}
    </svg>
  );
}
