import React from 'react';
import { Gift, Heart } from 'lucide-react';

export function CircleDiagram({ joinedCount = 0 }) {
  const total = 7;
  const radius = 108;
  const center = 140;

  const nodes = Array.from({ length: total }, (_, idx) => {
    // Start from top (-90 deg) and go clockwise
    const angle = ((idx * 360) / total - 90) * (Math.PI / 180);
    const x = center + radius * Math.cos(angle);
    const y = center + radius * Math.sin(angle);
    const isFilled = idx < joinedCount;
    return { idx, x, y, isFilled };
  });

  return (
    <div className="relative mx-auto flex h-[280px] w-[280px] items-center justify-center sm:h-[300px] sm:w-[300px]">
      <svg viewBox="0 0 280 280" className="h-full w-full">
        {/* Dashed outer ring */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="#DFD5C8"
          strokeWidth="2"
          strokeDasharray="6 8"
        />
      </svg>

      {/* Center gift circle */}
      <div className="absolute flex h-24 w-24 items-center justify-center rounded-full border border-[#EFE7DC] bg-[#FFFDF9] shadow-sm">
        <Gift className="h-10 w-10 text-[#C81E2B]" strokeWidth={1.8} />
      </div>

      {/* 7 circle nodes */}
      {nodes.map((node) => (
        <div
          key={node.idx}
          style={{
            left: `${(node.x / 280) * 100}%`,
            top: `${(node.y / 280) * 100}%`,
          }}
          className={`absolute -translate-x-1/2 -translate-y-1/2 flex h-12 w-12 items-center justify-center rounded-full transition-all duration-300 ${
            node.isFilled
              ? 'bg-[#C81E2B] text-white shadow-md'
              : 'border-2 border-dashed border-[#D6C9B8] bg-[#FAF6F0]/90'
          }`}
        >
          {node.isFilled && <Heart className="h-5 w-5 fill-white text-white" />}
        </div>
      ))}
    </div>
  );
}
