interface ProgressRingProps {
  percent: number;
  size?: number;
}

export default function ProgressRing({ percent, size = 120 }: ProgressRingProps) {
  const clampedPercent = Math.min(100, Math.max(0, percent));
  const strokeWidth = size * 0.083; // ~10px for 120px default
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clampedPercent / 100) * circumference;
  const center = size / 2;
  const fontSize = size * 0.175; // ~21px for 120px default

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      aria-label={`Progress: ${clampedPercent}%`}
      role="img"
    >
      {/* Background track */}
      <circle
        cx={center}
        cy={center}
        r={radius}
        fill="none"
        stroke="#e0e0e0"
        strokeWidth={strokeWidth}
      />
      {/* Progress arc */}
      <circle
        cx={center}
        cy={center}
        r={radius}
        fill="none"
        stroke="#0f62fe"
        strokeWidth={strokeWidth}
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        transform={`rotate(-90 ${center} ${center})`}
        style={{ transition: 'stroke-dashoffset 0.5s ease' }}
      />
      {/* Center label */}
      <text
        x={center}
        y={center}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={fontSize}
        fontWeight="700"
        fill="#161616"
        fontFamily="'IBM Plex Sans', sans-serif"
      >
        {clampedPercent}%
      </text>
    </svg>
  );
}
