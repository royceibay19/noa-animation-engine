
import React from 'react';
import type { PropType } from '../../Props';

type InteractionProps = {
  type: PropType;
  x: number;
  y: number;
  frame?: number;
  fps?: number;
};

export function InteractionProps({
  type,
  x,
  y,
  frame = 0,
  fps = 30,
}: InteractionProps) {

  const ink = '#1C1818';
  const t = frame / fps;

  if (type === 'none') return null;

  return (
    <g
      transform={`translate(${x},${y})`}
      stroke={ink}
      strokeLinecap="round"
      strokeLinejoin="round"
    >

      {/* WALLET */}

      {type === 'wallet' && (
        <g transform="rotate(-8)">
          <rect
            x="-8" y="-30"
            width="66" height="43"
            rx="7"
            fill="#79513C"
            strokeWidth="4"
          />
          <path
            d="M0 -23 H50 V5 H0"
            fill="none"
            stroke="#C49B76"
            strokeWidth="2"
            strokeDasharray="4 3"
          />
          <rect
            x="32" y="-15"
            width="29" height="17"
            rx="4"
            fill="#A27651"
            strokeWidth="3"
          />
          <circle
            cx="42" cy="-6"
            r="3"
            fill="#FFE5AA"
            strokeWidth="1"
          />
        </g>
      )}

      {/* SMARTPHONE */}

      {type === 'phone' && (
        <g transform="rotate(-10)">
          <rect
            x="-12" y="-66"
            width="38" height="76"
            rx="7"
            fill="#30343D"
            strokeWidth="4"
          />
          <rect
            x="-7" y="-57"
            width="28" height="56"
            rx="3"
            fill="#8EB5C9"
            strokeWidth="1"
          />
          <path
            d="M-3 -46 L17 -26 M-3 -36 L17 -16"
            stroke="#D8EEF5"
            strokeWidth="3"
            opacity=".45"
          />
          <circle
            cx="7" cy="4"
            r="2.5"
            fill="#FFFFFF"
            stroke="none"
          />
        </g>
      )}

      {/* SHOPPING BAG */}

      {type === 'bag' && (
        <g transform={`rotate(${Math.sin(t * 5) * 5})`}>
          <path
            d="M-19 24 V7 Q0 -22 19 7 V24"
            fill="none"
            stroke="#79513C"
            strokeWidth="5"
          />
          <path
            d="M-36 23 H36 L43 99 H-43 Z"
            fill="#C9A275"
            strokeWidth="4"
          />
          <path
            d="M24 24 H36 L43 99 H24 Z"
            fill="#A57C51"
            stroke="none"
          />
          <path
            d="M-22 34 H22"
            fill="none"
            stroke="#E7C8A4"
            strokeWidth="3"
          />
        </g>
      )}

      {/* MONEY */}

      {type === 'money' && (
        <g transform="rotate(-15)">
          <rect
            x="-8" y="-32"
            width="72" height="38"
            rx="3"
            fill="#628A59"
            strokeWidth="3"
          />
          <rect
            x="-4" y="-38"
            width="72" height="38"
            rx="3"
            fill="#A3C994"
            strokeWidth="3"
          />
          <rect
            x="2" y="-32"
            width="60" height="26"
            rx="2"
            fill="none"
            stroke="#416B4E"
            strokeWidth="2"
          />
          <ellipse
            cx="32" cy="-19"
            rx="10" ry="12"
            fill="#416B4E"
            stroke="none"
          />
          <path
            d="M8 -19 H17 M47 -19 H56"
            stroke="#416B4E"
            strokeWidth="3"
          />
        </g>
      )}

    </g>
  );
}
