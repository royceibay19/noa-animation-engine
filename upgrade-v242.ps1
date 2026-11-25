
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

function Replace-Once {
    param(
        [string]$Source,
        [string]$Old,
        [string]$New
    )

    $count = [regex]::Matches(
        $Source,
        [regex]::Escape($Old)
    ).Count

    if ($count -ne 1) {
        throw "Expected exactly one match: $Old"
    }

    return $Source.Replace($Old, $New)
}

$p1 = 'src\characters\noa\Noa2D.tsx'
$p2 = 'src\characters\noa\NoaHybrid.tsx'
$p3 = 'src\CharacterSystem.tsx'

if (!(Test-Path 'src\characters\interactions\InteractionProps.tsx')) {
    throw 'Create InteractionProps.tsx first.'
}

$a = [IO.File]::ReadAllText((Resolve-Path $p1))
$b = [IO.File]::ReadAllText((Resolve-Path $p2))
$c = [IO.File]::ReadAllText((Resolve-Path $p3))

# UPDATE NOA 2D

$a = Replace-Once $a "import React from 'react';" @'
import React from 'react';
import type { PropType } from '../../Props';
import { InteractionProps } from '../interactions/InteractionProps';
'@

$a = Replace-Once $a 'type Noa2DProps = {' @'
type Noa2DProps = {
  prop?: PropType;
'@

$a = Replace-Once $a 'export function Noa2D({' @'
export function Noa2D({
  prop = 'none',
'@

$a = Replace-Once $a 'const rightHandX = surprised' @'
const holding = prop !== 'none';

  const rightHandX = holding
    ? (prop === 'bag' ? 301 : 310)
    : surprised
'@

$a = Replace-Once $a 'const rightHandY = surprised' @'
const rightHandY = holding
    ? (prop === 'bag' ? 365 : 285)
    : surprised
'@

$a = Replace-Once $a 'rotate(${swing + gesture},249,250)' 'rotate(${holding && prop !== "bag" ? 0 : swing + gesture},249,250)'

$a = Replace-Once $a 'cx={rightHandX}' @'
cx={rightHandX}
'@

$pattern = '<circle\s+cx=\{rightHandX\}\s+cy=\{rightHandY\}\s+r=\{HAND_RADIUS\}\s+fill=\{ink\}\s*/>'

if ([regex]::Matches($a, $pattern).Count -ne 1) {
    throw 'Could not locate the right hand.'
}

$a = [regex]::Replace($a, $pattern, @'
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
'@)

# UPDATE HYBRID BRIDGE

$b = Replace-Once $b "import { Noa2D } from './Noa2D';" @'
import { Noa2D } from './Noa2D';
import type { PropType } from '../../Props';
'@

$b = Replace-Once $b 'type NoaHybridProps = {' @'
type NoaHybridProps = {
  prop?: PropType;
'@

$b = Replace-Once $b 'export function NoaHybrid({' @'
export function NoaHybrid({
  prop = 'none',
'@

$b = Replace-Once $b 'mouthOpen={lip.height}' @'
mouthOpen={lip.height}
  prop={prop}
'@

$b = Replace-Once $b '    characterId,' @'
    characterId,
    prop,
'@

# UPDATE CHARACTER SYSTEM

$c = Replace-Once $c "  companion = false," @'
  prop = 'none',
  companion = false,
'@

$c = Replace-Once $c 'speakingEnabled={true}' @'
speakingEnabled={true}
          prop={prop}
'@

# BACK UP BEFORE WRITING

$backup = 'backup-before-v242-' + (Get-Date -Format 'yyyyMMdd-HHmmss')

New-Item -ItemType Directory -Path $backup | Out-Null

Copy-Item $p1 "$backup\Noa2D.tsx"
Copy-Item $p2 "$backup\NoaHybrid.tsx"
Copy-Item $p3 "$backup\CharacterSystem.tsx"

$utf8 = New-Object System.Text.UTF8Encoding($false)

[IO.File]::WriteAllText((Resolve-Path $p1), $a, $utf8)
[IO.File]::WriteAllText((Resolve-Path $p2), $b, $utf8)
[IO.File]::WriteAllText((Resolve-Path $p3), $c, $utf8)

Write-Host ''
Write-Host 'V2.4.2 upgrade applied.' -ForegroundColor Green
Write-Host "Backup saved in: $backup"
Write-Host 'Run npx tsc --noEmit to verify.'
