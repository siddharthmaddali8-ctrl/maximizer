import React from 'react';
import { motion } from 'framer-motion';

interface RingData {
  label: string;
  valueText: string;
  targetText: string;
  progress: number; // 0..1+
  color: string;
  trackColor: string;
}

interface ActivityRingsProps {
  rings: [RingData, RingData, RingData];
  size?: number;
}

export const ActivityRings: React.FC<ActivityRingsProps> = ({ rings, size = 172 }) => {
  const center = size / 2;
  const strokeWidth = 14;
  const gap = 5;
  const radii = [
    center - strokeWidth / 2 - 4,
    center - strokeWidth * 1.5 - gap - 4,
    center - strokeWidth * 2.5 - gap * 2 - 4,
  ];

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          {rings.map((ring, i) => {
            const r = radii[i];
            const circumference = 2 * Math.PI * r;
            const clamped = Math.min(1, Math.max(0.03, ring.progress));
            const offset = circumference * (1 - clamped);

            return (
              <g key={ring.label}>
                <circle
                  cx={center}
                  cy={center}
                  r={r}
                  fill="none"
                  stroke={ring.trackColor}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                />
                <motion.circle
                  cx={center}
                  cy={center}
                  r={r}
                  fill="none"
                  stroke={ring.color}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  initial={{ strokeDashoffset: circumference }}
                  animate={{ strokeDashoffset: offset }}
                  transition={{
                    type: 'spring',
                    stiffness: 65,
                    damping: 16,
                    delay: i * 0.08,
                  }}
                />
              </g>
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8E8E93]">
            Today
          </span>
          <span className="text-lg font-bold tabular-nums tracking-tight">
            {Math.round(
              ((Math.min(1, rings[0].progress) +
                Math.min(1, rings[1].progress) +
                Math.min(1, rings[2].progress)) /
                3) *
                100
            )}
            %
          </span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-3.5">
        {rings.map((ring) => {
          const pct = Math.min(100, Math.round(ring.progress * 100));
          return (
            <div key={ring.label} className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: ring.color }}
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold uppercase tracking-wide text-[#8E8E93]">
                    {ring.label}
                  </div>
                  <div className="text-sm font-semibold tabular-nums truncate">
                    {ring.valueText}{' '}
                    <span className="text-[#8E8E93] font-normal">/ {ring.targetText}</span>
                  </div>
                </div>
              </div>
              <span
                className="text-xs font-bold tabular-nums px-2 py-0.5 rounded-full"
                style={{
                  backgroundColor: `${ring.color}1A`,
                  color: ring.color,
                }}
              >
                {pct}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
