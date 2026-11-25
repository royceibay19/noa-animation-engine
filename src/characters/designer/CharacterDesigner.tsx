import { OUTFIT_PRESETS } from '../wardrobe/WardrobeSystem';
import type { OutfitStyle } from '../wardrobe/WardrobeSystem';
import React, { useState } from 'react';

import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

import {
  Noa2D,
} from '../noa/Noa2D';

import type {
  CastProfile,
} from '../noa/Noa2D';

import {
  createCharacter,
} from '../core/CharacterGenerator';

import {
  CHARACTER_LIBRARY,
} from '../core/CharacterRegistry';

// NOA CHARACTER DESIGNER V2.2

const initialProfile: CastProfile = {
  ...CHARACTER_LIBRARY.sam,
  name: 'New Character',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: 16,
  fontSize: 26,
  borderRadius: 12,
  border: '1px solid #46536A',
  background: '#202A3B',
  color: '#FFFFFF',
  boxSizing: 'border-box',
};

const buttonStyle: React.CSSProperties = {
  padding: '16px 24px',
  fontSize: 25,
  fontWeight: 700,
  background: '#4B6587',
  color: '#FFFFFF',
  border: 'none',
  borderRadius: 12,
  cursor: 'pointer',
};

export function CharacterDesigner() {

  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const [profile, setProfile] =
    useState<CastProfile>(initialProfile);

  const [emotion, setEmotion] =
    useState('happy');

  const [motion, setMotion] =
    useState('idle');

  const [speaking, setSpeaking] =
    useState(false);

  const [seed, setSeed] =
    useState(1000);

  const [status, setStatus] =
    useState('');

  function update<K extends keyof CastProfile>(
    key: K,
    value: CastProfile[K]
  ) {
    setProfile(previous => ({
      ...previous,
      [key]: value,
    }));
  }

  function randomize() {

    const nextSeed = seed + 7919;

    setSeed(nextSeed);

    setProfile(
      createCharacter(
        profile.name,
        nextSeed
      )
    );

    setStatus('');

  }

  async function copyProfile() {

    try {

      await navigator.clipboard.writeText(
        JSON.stringify(profile, null, 2)
      );

      setStatus('Character profile copied!');

    } catch {

      setStatus(
        'Clipboard unavailable. Copy the JSON manually.'
      );

    }

  }

  function downloadProfile() {

    const blob = new Blob(
      [JSON.stringify(profile, null, 2)],
      { type: 'application/json' }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');

    link.href = url;

    link.download =
      profile.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
      + '.json';

    link.click();

    URL.revokeObjectURL(url);

    setStatus('Character profile exported.');

  }

  return (

    <AbsoluteFill
      style={{
        background: '#131B29',
        color: '#FFFFFF',
        fontFamily: 'Arial, sans-serif',
        padding: 36,
        boxSizing: 'border-box',
      }}
    >

      {/* HEADER */}

      <div style={{
        fontSize: 42,
        fontWeight: 900,
        color: '#FFE5AA',
      }}>
        NOA CHARACTER LAB
      </div>

      <div style={{
        fontSize: 23,
        color: '#A6B7CE',
        marginBottom: 24,
      }}>
        V2.2 — Visual Character Designer
      </div>

      {/* CHARACTER PREVIEW */}

      <div style={{
        height: 690,
        background: '#E8E1D7',
        borderRadius: 24,
        position: 'relative',
        flexShrink: 0,
      }}>

        <div style={{
          position: 'absolute',
          top: 12,
          left: 0,
          right: 0,
          textAlign: 'center',
          color: '#302820',
          fontSize: 30,
          fontWeight: 800,
        }}>
          {profile.name}
        </div>

        <div style={{
          position: 'absolute',
          top: 60,
          bottom: 20,
          left: 0,
          right: 0,
        }}>

          <Noa2D
            character={profile}
            frame={frame}
            fps={fps}
            emotion={emotion}
            motion={motion}
            speaking={speaking}
            mouthOpen={
              0.2 +
              Math.abs(
                Math.sin(frame / fps * 12)
              ) * 0.8
            }
          />

        </div>

      </div>

      {/* CUSTOMIZATION CONTROLS */}

      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 16,
        marginTop: 22,
        fontSize: 24,
      }}>

        <label>
          Character Name

          <input
            style={inputStyle}
            value={profile.name}
            onChange={e =>
              update('name', e.target.value)
            }
          />
        </label>

        <label>
          Load Existing Character

          <select
            style={inputStyle}
            defaultValue=""
            onChange={e => {

              const existing =
                CHARACTER_LIBRARY[e.target.value];

              if (existing) {
                setProfile({ ...existing });
              }

            }}
          >
            <option value="">Select character</option>

            {Object.entries(
              CHARACTER_LIBRARY
            ).map(([id, character]) => (

              <option key={id} value={id}>
                {character.name}
              </option>

            ))}

          </select>
        </label>

        <label>
          Head Shape

          <select
            style={inputStyle}
            value={profile.head}
            onChange={e =>
              update(
                'head',
                e.target.value as CastProfile['head']
              )
            }
          >
            <option value="round">Round</option>
            <option value="oval">Oval</option>
            <option value="square">Square</option>
          </select>
        </label>

        <label>
          Hairstyle

          <select
            style={inputStyle}
            value={profile.hair}
            onChange={e =>
              update(
                'hair',
                e.target.value as CastProfile['hair']
              )
            }
          >
            <option value="short">Short</option>
            <option value="curly">Curly</option>
            <option value="long">Long</option>
            <option value="bald">Bald</option>
          </select>
        </label>

        <label>
          Eye Style

          <select
            style={inputStyle}
            value={profile.eyes}
            onChange={e =>
              update(
                'eyes',
                e.target.value as CastProfile['eyes']
              )
            }
          >
            <option value="round">Round</option>
            <option value="sleepy">Sleepy</option>
          </select>
        </label>

        <label>
          Emotion

          <select
            style={inputStyle}
            value={emotion}
            onChange={e =>
              setEmotion(e.target.value)
            }
          >
            <option value="happy">Happy</option>
            <option value="neutral">Neutral</option>
            <option value="sad">Sad</option>
            <option value="worried">Worried</option>
          </select>
        </label>

        <label>
          Skin Color

          <input
            type="color"
            style={{
              ...inputStyle,
              height: 65,
            }}
            value={profile.skin}
            onChange={e =>
              update('skin', e.target.value)
            }
          />
        </label>

        <label>
          Hair Color

          <input
            type="color"
            style={{
              ...inputStyle,
              height: 65,
            }}
            value={profile.hairColor}
            onChange={e =>
              update('hairColor', e.target.value)
            }
          />
        </label>

        <label>
          Shirt Color

          <input
            type="color"
            style={{
              ...inputStyle,
              height: 65,
            }}
            value={profile.shirt}
            onChange={e =>
              update('shirt', e.target.value)
            }
          />
        </label>

        <label>
          Movement

          <select
            style={inputStyle}
            value={motion}
            onChange={e =>
              setMotion(e.target.value)
            }
          >
            <option value="idle">Idle</option>
            <option value="walk">Walk</option>
            <option value="run">Run</option>
          </select>
        </label>

        <label>
          Height: {Math.round(profile.height * 100)}%

          <input
            type="range"
            min={0.65}
            max={1.15}
            step={0.01}
            value={profile.height}
            style={{ width: '100%' }}
            onChange={e =>
              update(
                'height',
                Number(e.target.value)
              )
            }
          />
        </label>

        <div style={{
          display: 'flex',
          gap: 24,
          alignItems: 'center',
        }}>

          <label>
            <input
              type="checkbox"
              checked={profile.glasses}
              onChange={e =>
                update('glasses', e.target.checked)
              }
            />
            {' '}Glasses
          </label>

          <label>
            <input
              type="checkbox"
              checked={speaking}
              onChange={e =>
                setSpeaking(e.target.checked)
              }
            />
            {' '}Speaking
          </label>

        </div>

      </div>

      {/* EXPORT BUTTONS */}

{/* ADVANCED WARDROBE CONTROLS */}

<div style={{
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: 16,
  marginTop: 16,
  fontSize: 24,
}}>

  <label>

    Outfit Style

    <select
      style={inputStyle}
      value={profile.outfit ?? 'tshirt'}
      onChange={e => {

        const outfit =
          e.target.value as OutfitStyle;

        const preset =
          OUTFIT_PRESETS[outfit];

        setProfile(previous => ({
          ...previous,
          outfit,
          shirt: preset.color,
          trimColor: preset.trim,
        }));

      }}
    >

      {Object.entries(OUTFIT_PRESETS).map(
        ([id, preset]) => (

          <option key={id} value={id}>
            {preset.name}
          </option>

        )
      )}

    </select>

  </label>

  <label>

    Clothing Trim Color

    <input
      type="color"
      style={{
        ...inputStyle,
        height: 65,
      }}
      value={
        profile.trimColor ??
        OUTFIT_PRESETS[
          profile.outfit ?? 'tshirt'
        ].trim
      }
      onChange={e =>
        update('trimColor', e.target.value)
      }
    />

  </label>

  {profile.outfit === 'sports' && (

    <label>

      Jersey Number

      <input
        style={inputStyle}
        maxLength={2}
        value={profile.jerseyNumber ?? '07'}
        onChange={e =>
          update(
            'jerseyNumber',
            e.target.value.replace(/\D/g, '')
          )
        }
      />

    </label>

  )}

</div>


      <div style={{
        display: 'flex',
        gap: 14,
        marginTop: 22,
      }}>

        <button
          style={{ ...buttonStyle, flex: 1 }}
          onClick={randomize}
        >
          Randomize
        </button>

        <button
          style={{ ...buttonStyle, flex: 1 }}
          onClick={copyProfile}
        >
          Copy JSON
        </button>

        <button
          style={{ ...buttonStyle, flex: 1 }}
          onClick={downloadProfile}
        >
          Export JSON
        </button>

      </div>

      <div style={{
        color: '#FFE5AA',
        fontSize: 22,
        marginTop: 12,
      }}>
        {status}
      </div>

      {/* GENERATED CHARACTER PROFILE */}

      <textarea
        readOnly
        value={JSON.stringify(profile, null, 2)}
        style={{
          ...inputStyle,
          fontFamily: 'monospace',
          fontSize: 19,
          marginTop: 12,
          minHeight: 180,
          flex: 1,
          resize: 'none',
        }}
      />

    </AbsoluteFill>

  );

}
