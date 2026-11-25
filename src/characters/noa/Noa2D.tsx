import { WardrobeSystem } from '../wardrobe/WardrobeSystem';
import type { OutfitStyle } from '../wardrobe/WardrobeSystem';
import React from 'react';
import type { PropType } from '../../Props';
import { InteractionProps } from '../interactions/InteractionProps';
import design from './CharacterDesign.json';

// NOA V1.7.1 - THIN STICKMAN BODY

type Noa2DProps = {
  handPose?: {x: number; y: number};
  prop?: PropType;
  outfit?: OutfitStyle;
  outfitColor?: string;
  outfitTrim?: string;
  jerseyNumber?: string;
  character?: CastProfile;
  frame?: number;
  fps?: number;
  emotion?: string;
  motion?: string;
  speaking?: boolean;
  mouthOpen?: number;
};

// STICKMAN BODY SETTINGS

const ARM_THICKNESS = 6;
const LEG_THICKNESS = 6;
const HAND_RADIUS = 14;
const FOOT_WIDTH = 15;
const FOOT_HEIGHT = 6;

export function Noa2D({
  handPose,
  prop = 'none',
  outfit = 'tshirt',
  outfitColor,
  outfitTrim,
  jerseyNumber = '07',
  character,
  frame = 0,
  fps = 30,
  emotion = 'neutral',
  motion = 'idle',
  speaking = false,
  mouthOpen = 0.5,
}: Noa2DProps) {

  if (character) return <CastCharacter character={character} frame={frame} fps={fps} emotion={emotion} motion={motion} speaking={speaking} mouthOpen={mouthOpen}/>;
  const t = frame / fps;

  const ink = design.head.outlineColor;
  const skin = design.head.color;
  const shirt = design.wardrobe.shirtColor;
  const trim = design.wardrobe.trimColor;
  const star = design.wardrobe.starColor;

  const walking = motion === 'walk';
  const running = motion === 'run';
  const moving = walking || running;

  const cycle =
    t * Math.PI * 2 * (running ? 2.4 : 1.35);

  const swing = moving
    ? Math.sin(cycle) * (running ? 28 : 18)
    : 0;

  const bob = moving
    ? Math.abs(Math.sin(cycle)) * 4
    : Math.sin(t * 2) * 1.5;

  const gesture = speaking
    ? Math.sin(t * 4) * 8
    : 0;

  const blink = Math.pow(
    Math.max(0, Math.cos(t * 1.7)),
    180
  );

  const eyeHeight = Math.max(
    0.05,
    1 - blink
  );

  const sad = [
    'sad',
    'worried',
    'guilty'
  ].includes(emotion);

  const happy = [
    'happy',
    'excited',
    'hopeful'
  ].includes(emotion);

  const surprised = [
    'surprised',
    'shocked'
  ].includes(emotion);

  // ARM POSES

  const leftHandX = surprised ? 55 : 99;
  const leftHandY = surprised ? 240 : 365;

  const holding = prop !== 'none';

  const rightHandX = handPose
    ? handPose.x
    : holding
      ? (prop === 'bag' ? 301 : 310)
      : surprised
        ? 345
        : speaking
          ? 341
          : 301;

  const rightHandY = handPose
    ? handPose.y + bob
    : holding
      ? (prop === 'bag' ? 365 : 285)
      : surprised
        ? 240
        : speaking
          ? 262
          : 365;

  return (

    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 400 600"
      width="100%"
      height="100%"
    >

      <g transform={`translate(0,${-bob})`}>

        {/* THIN LEFT STICK LEG */}

        <g transform={`rotate(${swing},177,365)`}>

          <path
            d="M177 365 Q169 460 158 548"
            fill="none"
            stroke={ink}
            strokeWidth={LEG_THICKNESS}
            strokeLinecap="round"
          />

          <ellipse
            cx="151"
            cy="550"
            rx={FOOT_WIDTH}
            ry={FOOT_HEIGHT}
            fill={ink}
          />

        </g>

        {/* THIN RIGHT STICK LEG */}

        <g transform={`rotate(${-swing},223,365)`}>

          <path
            d="M223 365 Q231 460 242 548"
            fill="none"
            stroke={ink}
            strokeWidth={LEG_THICKNESS}
            strokeLinecap="round"
          />

          <ellipse
            cx="249"
            cy="550"
            rx={FOOT_WIDTH}
            ry={FOOT_HEIGHT}
            fill={ink}
          />

        </g>

        {/* THIN LEFT STICK ARM */}

        <g transform={`rotate(${-swing},151,250)`}>

          <path
            d={
              `M151 250 Q110 ${
                surprised ? 285 : 305
              } ${leftHandX} ${leftHandY}`
            }
            fill="none"
            stroke={ink}
            strokeWidth={ARM_THICKNESS}
            strokeLinecap="round"
          />

          <circle
            cx={leftHandX}
            cy={leftHandY}
            r={HAND_RADIUS}
            fill={ink}
          />

        </g>

        {/* THIN RIGHT STICK ARM */}

        <g
          transform={
            `rotate(${handPose || (holding && prop !== 'bag')
      ? 0
      : swing + gesture},249,250)`
          }
        >

          <path
            d={
              `M249 250 Q290 ${
                surprised ? 285 : 305
              } ${rightHandX} ${rightHandY}`
            }
            fill="none"
            stroke={ink}
            strokeWidth={ARM_THICKNESS}
            strokeLinecap="round"
          />

          <InteractionProps
            type={prop}
            x={rightHandX}
            y={rightHandY}
            frame={frame}
            fps={fps}
          />

          <circle
            cx={rightHandX}
            cy={rightHandY}
            r={HAND_RADIUS}
            fill={ink}
          />

        </g>

        {outfit !== 'tshirt' || outfitColor || outfitTrim ? (
  <WardrobeSystem
    outfit={outfit}
    color={outfitColor}
    trimColor={outfitTrim}
    starPocket={true}
    jerseyNumber={jerseyNumber}
  />
) : (
  <>{/* ORIGINAL SIGNATURE SHIRT */}

        <path
          d="
            M160 215
            Q200 202 240 215
            L278 259
            L252 283
            L244 268
            L260 355
            Q262 385 200 387
            Q138 385 140 355
            L156 268
            L148 283
            L122 259
            Z
          "
          fill={shirt}
          stroke={ink}
          strokeWidth="7"
          strokeLinejoin="round"
        />

        {/* SHIRT SHADOW */}

        <path
          d="M245 305 L255 356 Q252 379 200 382 Z"
          fill="#000000"
          opacity="0.13"
        />

        {/* COLLAR */}

        <path
          d="M170 215 Q200 260 230 215"
          fill="none"
          stroke={ink}
          strokeWidth="13"
        />

        <path
          d="M170 215 Q200 260 230 215"
          fill="none"
          stroke={trim}
          strokeWidth="8"
        />

        {/* SLEEVE TRIMS */}

        <path
          d="M128 253 L150 270 M250 270 L272 253"
          fill="none"
          stroke={trim}
          strokeWidth="8"
        />

        {/* CHEST POCKET */}

        <path
          d="M211 270 H245 L244 301 L228 311 L211 301 Z"
          fill={shirt}
          stroke={ink}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />

        {/* SIGNATURE YELLOW STAR */}

        <path
          d="
            M228 275
            L232 284
            L242 285
            L235 292
            L237 302
            L228 297
            L219 302
            L221 292
            L214 285
            L224 284
            Z
          "
          fill={star}
          stroke={ink}
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* SHIRT STITCHING */}

        <path
          d="M149 362 Q200 382 251 362"
          fill="none"
          stroke={ink}
          strokeWidth="2.5"
          strokeDasharray="7 5"
          strokeLinecap="round"
        />

         </>
)} {/* ORIGINAL HEAD AND FACE */}

        <g
          transform={
            `rotate(${sad ? -5 : Math.sin(t * 2) * 2},200,210)`
          }
        >

          {/* THREE SIGNATURE HAIR SPIKES */}

          <path
            d="
              M155 64
              Q145 44 117 35
              Q151 13 184 46
              Q182 22 166 9
              Q207 3 221 43
              Q246 14 279 34
              Q250 46 243 67
              Z
            "
            fill={design.hair.color}
            stroke={ink}
            strokeWidth="7"
            strokeLinejoin="round"
          />

          {/* ROUND HEAD */}

          <circle
            cx="200"
            cy="130"
            r="94"
            fill={skin}
            stroke={ink}
            strokeWidth="9"
          />

          {/* ORIGINAL FACE SHADOW */}

          <path
            d="M111 139 Q135 204 217 219 Q126 225 111 139"
            fill="#EAB5A5"
            opacity="0.25"
          />

          {/* ORIGINAL EYEBROWS */}

          <path
            d={
              sad
                ? "M150 99 Q165 82 180 89"
                : "M150 89 Q165 82 180 89"
            }
            fill="none"
            stroke={ink}
            strokeWidth="6"
            strokeLinecap="round"
          />

          <path
            d="M220 89 Q235 82 250 92"
            fill="none"
            stroke={ink}
            strokeWidth="6"
            strokeLinecap="round"
          />

          {/* ORIGINAL CONFIDENT EYES */}

          {[-1, 1].map(side => (

            <g
              key={side}
              transform={
                `translate(${200 + side * 32},120)
                 scale(1,${eyeHeight})`
              }
            >

              <ellipse
                cx="0"
                cy="7"
                rx="12"
                ry={surprised ? 21 : 16}
                fill={ink}
              />

              <path
                d="M-23 -4 Q0 -8 23 -4"
                fill="none"
                stroke={ink}
                strokeWidth="7"
                strokeLinecap="round"
              />

            </g>

          ))}

          {/* ORIGINAL MOUTH ANIMATION */}

          {speaking || surprised ? (

            <g>

              <ellipse
                cx="200"
                cy="168"
                rx="17"
                ry={
                  4 + Math.max(
                    0,
                    Math.min(1, mouthOpen)
                  ) * 12
                }
                fill={design.mouth.innerColor}
                stroke={ink}
                strokeWidth="4"
              />

              <ellipse
                cx="200"
                cy={
                  168 + Math.max(
                    0,
                    Math.min(1, mouthOpen)
                  ) * 5
                }
                rx="10"
                ry={
                  Math.max(
                    0,
                    Math.min(1, mouthOpen)
                  ) * 4
                }
                fill={design.mouth.tongueColor}
              />

            </g>

          ) : (

            <path
              d={
                sad
                  ? "M186 172 Q200 158 214 172"
                  : happy
                    ? "M183 165 Q200 185 217 165"
                    : "M188 168 Q200 171 212 168"
              }
              fill="none"
              stroke={ink}
              strokeWidth="4"
              strokeLinecap="round"
            />

          )}

        </g>

      </g>

    </svg>

  );
}

export type CastProfile = {
  outfit?: OutfitStyle;
  trimColor?: string;
  jerseyNumber?: string;
  name: string; skin: string; hairColor: string; shirt: string;
  hair: 'short' | 'curly' | 'long' | 'bald';
  head: 'round' | 'oval' | 'square';
  eyes: 'round' | 'sleepy'; glasses: boolean; height: number;
};
export const SAM: CastProfile = {name:'Sam',skin:'#E3B58D',hairColor:'#262323',shirt:'#71815C',hair:'short',head:'oval',eyes:'round',glasses:true,height:0.92};
export function generateCast(name: string, seed: number): CastProfile {
  let state = seed >>> 0;
  const next = () => {state = (Math.imul(state,1664525)+1013904223)>>>0; return state/4294967296;};
  const pick = <T,>(items: readonly T[]): T => items[Math.floor(next()*items.length)]!;
  return {name,skin:pick(['#FFF5E8','#E3B58D','#B98058','#81543C']),hairColor:pick(['#262323','#51372D','#A6A6A6']),shirt:pick(['#71815C','#A66D83','#BA8352','#303746']),hair:pick(['short','curly','long','bald'] as const),head:pick(['round','oval','square'] as const),eyes:pick(['round','sleepy'] as const),glasses:next()>.5,height:0.8+next()*.2};
}
function CastCharacter({character:c,frame=0,fps=30,emotion='neutral',motion='idle',speaking=false,mouthOpen=.5}: Noa2DProps & {character:CastProfile}) {
 const t=frame/fps, ink='#1C1818';
 const moving=motion==='walk'||motion==='run';
 const swing=moving?Math.sin(t*Math.PI*2*(motion==='run'?2.4:1.35))*20:0;
 const blink=Math.max(.05,1-Math.pow(Math.max(0,Math.cos((t+.6)*1.7)),180));
 const sad=['sad','worried','guilty'].includes(emotion);
 return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600" width="100%" height="100%">
 <g transform={`translate(200,556) scale(${c.height}) translate(-200,-556)`} stroke={ink} strokeLinecap="round" strokeLinejoin="round">
 {[-1,1].map(s=><g key={s} transform={`rotate(${s*swing},${200+s*23},365)`}><path d={`M${200+s*23} 365 Q${200+s*32} 460 ${200+s*42} 548`} fill="none" strokeWidth="6"/><ellipse cx={200+s*49} cy="550" rx="15" ry="6" fill={ink}/></g>)}
 {[-1,1].map(s=><g key={s} transform={`rotate(${-s*swing+(speaking&&s===1?-25:0)},${200+s*49},250)`}><path d={`M${200+s*49} 250 Q${200+s*90} 305 ${200+s*101} 365`} fill="none" strokeWidth="6"/><circle cx={200+s*101} cy="365" r="14" fill={ink}/></g>)}
 <WardrobeSystem
  outfit={c.outfit ?? 'tshirt'}
  color={c.shirt}
  trimColor={
    c.trimColor ??
    ((!c.outfit || c.outfit === 'tshirt')
      ? '#E9DFCA'
      : undefined)
  }
  jerseyNumber={c.jerseyNumber}
/>
 {c.hair==='long'&&<path d="M110 115 Q90 20 200 22 Q310 20 290 115 L300 245 L100 245 Z" fill={c.hairColor} strokeWidth="7"/>}
 {c.head==='square'?<rect x="112" y="36" width="176" height="188" rx="40" fill={c.skin} strokeWidth="9"/>:<ellipse cx="200" cy="130" rx={c.head==='oval'?78:94} ry="94" fill={c.skin} strokeWidth="9"/>}
 {c.hair==='short'&&<path d="M122 105 Q100 25 190 24 Q285 18 278 103 L235 62 L195 85 L155 60 Z" fill={c.hairColor} strokeWidth="7"/>}
 {c.hair==='curly'&&[-60,-30,0,30,60].map(x=><circle key={x} cx={200+x} cy={43+Math.abs(x)*.25} r="26" fill={c.hairColor} strokeWidth="5"/>)}
 {c.hair==='long'&&<path d="M108 110 Q90 22 200 22 Q310 22 292 110 Q235 86 200 50 Q165 90 108 110Z" fill={c.hairColor} strokeWidth="7"/>}
 {[-1,1].map(s=><g key={s} transform={`translate(${200+s*32},120)`}><path d="M-17 -27 Q0 -34 17 -27" fill="none" strokeWidth="5"/><ellipse cy="7" rx="11" ry={(c.eyes==='sleepy'?7:17)*blink} fill={ink}/>{c.glasses&&<rect x="-26" y="-17" width="52" height="48" rx="10" fill="none" strokeWidth="4"/>}</g>)}
 {c.glasses&&<path d="M194 120 H206" strokeWidth="4"/>}
 {speaking?<ellipse cx="200" cy="174" rx="17" ry={4+12*Math.max(0,Math.min(1,mouthOpen))} fill="#702626" strokeWidth="4"/>:<path d={sad?'M184 180 Q200 164 216 180':'M182 170 Q200 190 218 170'} fill="none" strokeWidth="4"/>}
 </g></svg>;
}
