
import React from 'react';

// NOA ADVANCED WARDROBE SYSTEM V2.3

export type OutfitStyle =
  | 'tshirt'
  | 'business'
  | 'student'
  | 'hoodie'
  | 'sports'
  | 'cardigan';

export const OUTFIT_PRESETS: Record<
  OutfitStyle,
  { name: string; color: string; trim: string }
> = {
  tshirt: {
    name: 'Signature T-Shirt',
    color: '#4B6587',
    trim: '#8CB4D0',
  },
  business: {
    name: 'Business Suit',
    color: '#30343D',
    trim: '#444A55',
  },
  student: {
    name: 'School Uniform',
    color: '#F5F2E9',
    trim: '#4B6587',
  },
  hoodie: {
    name: 'Casual Hoodie',
    color: '#71815C',
    trim: '#59694B',
  },
  sports: {
    name: 'Sports Jersey',
    color: '#B74444',
    trim: '#F4E6CA',
  },
  cardigan: {
    name: 'Classic Cardigan',
    color: '#D6C1A0',
    trim: '#806047',
  },
};

type WardrobeProps = {
  outfit?: OutfitStyle;
  color?: string;
  trimColor?: string;
  starPocket?: boolean;
  jerseyNumber?: string;
};

const INK = '#1C1818';

const BODY =
  'M160 215 Q200 202 240 215 ' +
  'L278 259 L252 283 L244 268 ' +
  'L260 355 Q262 385 200 387 ' +
  'Q138 385 140 355 L156 268 ' +
  'L148 283 L122 259 Z';

export function WardrobeSystem({
  outfit = 'tshirt',
  color,
  trimColor,
  starPocket = false,
  jerseyNumber = '07',
}: WardrobeProps) {

  const preset =
    OUTFIT_PRESETS[outfit] ??
    OUTFIT_PRESETS.tshirt;

  const main = color ?? preset.color;
  const trim = trimColor ?? preset.trim;

  return (

    <g
      stroke={INK}
      strokeLinejoin="round"
      strokeLinecap="round"
    >

      {/* BASE CLOTHING */}

      <path
        d={BODY}
        fill={main}
        strokeWidth="7"
      />

      {/* SUBTLE CLOTHING SHADOW */}

      <path
        d="M245 305 L255 356 Q252 379 200 382 Z"
        fill="#000000"
        opacity="0.12"
        stroke="none"
      />

      {/* SIGNATURE T-SHIRT */}

      {outfit === 'tshirt' && (

        <g>

          <path
            d="M170 215 Q200 260 230 215"
            fill="none"
            strokeWidth="13"
          />

          <path
            d="M170 215 Q200 260 230 215"
            fill="none"
            stroke={trim}
            strokeWidth="8"
          />

          <path
            d="M128 253 L150 270 M250 270 L272 253"
            fill="none"
            stroke={trim}
            strokeWidth="8"
          />

          {starPocket && (

            <g>

              <path
                d="M211 270 H245 L244 301 L228 311 L211 301 Z"
                fill={main}
                strokeWidth="3.5"
              />

              <path
                d="M228 275 L232 284 L242 285 L235 292 L237 302 L228 297 L219 302 L221 292 L214 285 L224 284 Z"
                fill="#FFE5AA"
                strokeWidth="2"
              />

            </g>

          )}

          <path
            d="M149 362 Q200 382 251 362"
            fill="none"
            strokeWidth="2.5"
            strokeDasharray="7 5"
          />

        </g>

      )}

      {/* BUSINESS SUIT */}

      {outfit === 'business' && (

        <g>

          <path
            d="M170 215 L200 335 L230 215 Z"
            fill="#FFFFFF"
            strokeWidth="4"
          />

          {/* RED NECKTIE */}

          <path
            d="M190 230 L210 230 L206 246 L214 300 L200 320 L186 300 L194 246 Z"
            fill="#B74444"
            strokeWidth="3"
          />

          {/* JACKET LAPELS */}

          <path
            d="M165 216 L153 255 L178 269 L165 284 L200 335 L174 215 Z"
            fill={trim}
            strokeWidth="4"
          />

          <path
            d="M235 216 L247 255 L222 269 L235 284 L200 335 L226 215 Z"
            fill={trim}
            strokeWidth="4"
          />

          {/* POCKET SQUARE */}

          <path
            d="M222 282 L242 282 L238 274 L231 279 L225 273 Z"
            fill="#F5E9D0"
            strokeWidth="2"
          />

          {[345, 367].map(y => (

            <circle
              key={y}
              cx="200"
              cy={y}
              r="5"
              fill="#C9A25B"
              strokeWidth="2"
            />

          ))}

        </g>

      )}

      {/* SCHOOL UNIFORM */}

      {outfit === 'student' && (

        <g>

          <path
            d="M165 215 L200 255 L235 215 L225 263 L200 249 L175 263 Z"
            fill={trim}
            strokeWidth="4"
          />

          <path
            d="M200 255 V382"
            fill="none"
            stroke={trim}
            strokeWidth="4"
          />

          <path
            d="M128 253 L150 270 M250 270 L272 253"
            fill="none"
            stroke={trim}
            strokeWidth="8"
          />

          {/* SCHOOL EMBLEM */}

          <path
            d="M221 278 H245 V298 L233 310 L221 298 Z"
            fill={trim}
            strokeWidth="3"
          />

          <path
            d="M226 287 L233 294 L240 287"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="3"
          />

          {[280, 315, 350].map(y => (

            <circle
              key={y}
              cx="200"
              cy={y}
              r="3"
              fill={trim}
              stroke="none"
            />

          ))}

        </g>

      )}

      {/* CASUAL HOODIE */}

      {outfit === 'hoodie' && (

        <g>

          <path
            d="M156 225 Q145 190 200 195 Q255 190 244 225 L200 255 Z"
            fill={trim}
            strokeWidth="5"
          />

          {/* DRAWSTRINGS */}

          <path
            d="M186 246 V294 M214 246 V294"
            fill="none"
            stroke="#E9DFCA"
            strokeWidth="5"
          />

          {/* FRONT POCKET */}

          <path
            d="M174 326 H226 L243 357 Q200 372 157 357 Z"
            fill={trim}
            strokeWidth="4"
          />

          <path
            d="M149 369 Q200 389 251 369"
            fill="none"
            stroke={trim}
            strokeWidth="9"
          />

        </g>

      )}

      {/* SPORTS JERSEY */}

      {outfit === 'sports' && (

        <g>

          <path
            d="M170 215 Q200 260 230 215"
            fill="none"
            stroke={trim}
            strokeWidth="9"
          />

          <path
            d="M132 244 L154 260 M128 256 L148 272 M246 260 L268 244 M252 272 L272 256"
            fill="none"
            stroke={trim}
            strokeWidth="6"
          />

          <text
            x="200"
            y="335"
            textAnchor="middle"
            fontFamily="Arial, sans-serif"
            fontWeight="900"
            fontSize="68"
            fill={trim}
            strokeWidth="2"
          >
            {jerseyNumber}
          </text>

        </g>

      )}

      {/* CLASSIC CARDIGAN */}

      {outfit === 'cardigan' && (

        <g>

          <path
            d="M169 215 L200 280 L231 215 Z"
            fill="#F5E9D0"
            strokeWidth="3"
          />

          <path
            d="M169 215 L200 280 L231 215 M200 280 V383"
            fill="none"
            stroke={trim}
            strokeWidth="10"
          />

          {/* CARDIGAN POCKETS */}

          <path
            d="M155 326 H181 V354 H155 Z M219 326 H245 V354 H219 Z"
            fill={main}
            stroke={trim}
            strokeWidth="4"
          />

          {[292, 317, 342, 367].map(y => (

            <circle
              key={y}
              cx="200"
              cy={y}
              r="4"
              fill={trim}
              strokeWidth="2"
            />

          ))}

        </g>

      )}

    </g>

  );

}
