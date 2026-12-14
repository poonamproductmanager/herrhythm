import type { PhaseId } from "@/lib/cycle";

function Sun({ cx, cy, r, color = "#FFC94A", rays = true }: { cx: number; cy: number; r: number; color?: string; rays?: boolean }) {
  return (
    <g className={rays ? "spin" : undefined} style={{ transformOrigin: `${cx}px ${cy}px` }}>
      {rays &&
        Array.from({ length: 12 }).map((_, i) => {
          const a = (i * Math.PI) / 6;
          return (
            <line
              key={i}
              x1={cx + Math.cos(a) * (r + 7)}
              y1={cy + Math.sin(a) * (r + 7)}
              x2={cx + Math.cos(a) * (r + 17)}
              y2={cy + Math.sin(a) * (r + 17)}
              stroke={color}
              strokeWidth={4}
              strokeLinecap="round"
              opacity={0.85}
            />
          );
        })}
      <circle cx={cx} cy={cy} r={r} fill={color} />
    </g>
  );
}

function Cloud({ x, y, s = 1, fill = "#fff", opacity = 1, className }: { x: number; y: number; s?: number; fill?: string; opacity?: number; className?: string }) {
  return (
    // Outer group animates; inner group keeps the position (CSS transforms would override it).
    <g className={className} opacity={opacity}>
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <path
          d="M20 40 a16 16 0 0 1 4-31 a22 22 0 0 1 41-4 a17 17 0 0 1 24 15 a12 12 0 0 1 1 20 z"
          fill={fill}
        />
      </g>
    </g>
  );
}

function Rain({ x, y }: { x: number; y: number }) {
  const drops = [0, 16, 32, 48, 64];
  return (
    <g transform={`translate(${x} ${y})`}>
      {drops.map((dx, i) => (
        <line
          key={i}
          className="drop"
          style={{ animationDelay: `${i * 0.23}s` }}
          x1={dx}
          y1={0}
          x2={dx - 5}
          y2={13}
          stroke="#A9C4F5"
          strokeWidth={3}
          strokeLinecap="round"
        />
      ))}
    </g>
  );
}

export default function Weather({ phase, size = 200 }: { phase: PhaseId; size?: number }) {
  let art: React.ReactNode;
  switch (phase) {
    case "menstrual":
      art = (
        <>
          <Cloud x={42} y={22} s={1.25} fill="#D9D3EC" className="drift" />
          <Cloud x={90} y={38} s={0.9} fill="#B9B0D6" opacity={0.9} />
          <Rain x={70} y={84} />
        </>
      );
      break;
    case "earlyFollicular":
      art = (
        <>
          <clipPath id="horizon">
            <rect x="0" y="0" width="200" height="98" />
          </clipPath>
          <g clipPath="url(#horizon)">
            <g className="rise">
              <Sun cx={100} cy={100} r={30} color="#FF9F6B" />
            </g>
          </g>
          <line x1="20" y1="99" x2="180" y2="99" stroke="#C9745A" strokeWidth={3} strokeLinecap="round" opacity={0.6} />
          <line x1="50" y1="111" x2="150" y2="111" stroke="#C9745A" strokeWidth={3} strokeLinecap="round" opacity={0.35} />
        </>
      );
      break;
    case "lateFollicular":
      art = (
        <>
          <Sun cx={118} cy={56} r={26} color="#FFC94A" />
          <Cloud x={34} y={62} s={0.95} fill="#fff" className="drift" />
        </>
      );
      break;
    case "ovulation":
      art = (
        <>
          <circle cx={100} cy={68} r={56} fill="#FFE08A" opacity={0.35} className="glow" />
          <Sun cx={100} cy={68} r={32} color="#FFB800" />
        </>
      );
      break;
    case "earlyLuteal":
      art = (
        <>
          <Sun cx={128} cy={74} r={28} color="#FFD23F" rays={false} />
          <circle cx={128} cy={74} r={42} fill="#FFD23F" opacity={0.25} className="glow" />
          <line x1="20" y1="112" x2="180" y2="112" stroke="#B5683A" strokeWidth={3} strokeLinecap="round" opacity={0.4} />
          <Cloud x={30} y={70} s={0.7} fill="#FFF3E6" opacity={0.9} />
        </>
      );
      break;
    case "lateLuteal":
      art = (
        <>
          <Sun cx={132} cy={46} r={20} color="#F6D58E" rays={false} />
          <Cloud x={60} y={30} s={1.2} fill="#E4E7EE" className="drift" />
          <Cloud x={22} y={58} s={0.9} fill="#C7CCD8" opacity={0.95} className="drift slow" />
        </>
      );
      break;
  }
  return (
    <svg
      viewBox="0 0 200 140"
      width={size}
      height={(size * 140) / 200}
      role="img"
      aria-hidden="true"
      className="weather"
    >
      {art}
    </svg>
  );
}
