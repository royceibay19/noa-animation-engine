# The Untold Story of Banana Cue: Bakit Brown Sugar ang Ginagamit?

About 40 s (your choice: keep the full script), 1080x1920, 30 fps, Tagalog.
Status 2026-12-10: **scenes built; silent-voice preview rendered at 540x960 with estimated word timing.**
Final HD waits for your recording.

## 1. Narration

Your full script is used (`script.txt`; ElevenLabs version in `elevenlabs.txt`).
Note: "dahil mas mura" is not supported by the linked sources (see report, claim 4). It is still in the script.

## 2. Storyboard, second by second

Noa is the V1.7 design (round off-white head, three hair spikes, slate-blue shirt, light-blue trim, yellow star pocket).

| Sec | Picture | Camera | Sound / text |
|---|---|---|---|
| 0 | Extreme close-up: syrup bubbling round saba in a frying pan | fast push in | sizzle; "BAKIT BROWN SUGAR?" |
| 1 | A skewer lifts a glossy banana; syrup drips | follows it up | skewer, bubbling |
| 2 | Pull out: Noa holds banana cue and a jar of white sugar, looks from one to the other | quick zoom out | question pop |
| 3 | Sugar swirls and wipes into green cane | whirl transition | whoosh |
| 4 | Village, cane field, mountain; cane leaves sway | wide crane down | wind, birds; label "Bago ang 1521" |
| 5 | Farmers cut cane with bolos | slide across layers | cane chops |
| 6 | One farmer chews a piece of cane | move closer | |
| 7 | Noa points at the field | settle on Noa | |
| 8 | Match cut: a cane stalk enters a wooden roller mill | close-up on rollers | wood creak |
| 9 | Carabao walks the mill round | orbit | hooves |
| 10 | Juice pours into an iron cauldron over fire; steam | tilt down | boiling; label "Panahon ng Espanyol" |
| 11 | Syrup thickens, is stirred, sets into brown muscovado | close-up | stirring |
| 12 | Noa scoops muscovado and examines it | push in on his face | label "MUSCOVADO" |
| 13 | Match cut: turning wooden roller becomes an iron gear; sepia film look | pull back | clank |
| 14 | Early 1900s sugar mill: gears, belts, chimney smoke | slide | machinery; "Panahon ng Amerikano" |
| 15 | Sacks fill and move along | follow a sack | |
| 16 | Market stall: brown sacks and whiter sugar side by side, no prices | cut, slide | crowd murmur |
| 17 | Noa looks closely at the muscovado | push in | |
| 18 | Split table: white sugar left, brown sugar right | straight down move | two pops |
| 19 | Magnifier over brown sugar: crystals with a molasses coat | zoom into crystal | "molasses" |
| 20 | Both sugars melt in two pans and **both turn to caramel** | slow motion | "Pareho silang nagka-caramel" |
| 21 | Brown side is darker; colour swatch | slide to brown | "KULAY" |
| 22 | Saba rolls in the brown caramel | speed ramp | "LASA" |
| 23 | Steam rises past Noa's nose | close-up | "AROMA" |
| 24 | Golden-hour street: vendor, cart, skewers, a tricycle passes | wide push in | street sounds |
| 25 | Noa buys a stick from the vendor | two-shot | |
| 26 | Noa turns the stick, wondering | close-up | small label: "Sa ilang bahagi ng Batangas noong '70s: sundot-saging" |
| 27 | Big bite | punch in | crunch |
| 28 | Noa smiles, eyes closed | slow motion | music rises |
| 29 | Pull back over the street | rise | "BAWAT KAGAT, MAY KASAYSAYAN." |

Dynamic Tagalog subtitles run throughout, timed to each spoken word.

## 3. Historical accuracy report

Checked against your four links on 2026-12-10. Larkin was only partly readable word for word; points marked (S)
come from an automated summary of the rest and should be re-checked before being quoted anywhere.

| # | Claim | Result | What the video does |
|---|---|---|---|
| 1 | Sugarcane widely grown by 1521 | Supported (SRA). Larkin: grown and **chewed** before the Spanish; sugar milling came **after** | Shows cane and chewing. No sugar-making before the Spanish |
| 2 | Muscovado and panocha are traditions | Muscovado supported (SRA); panocha (S) | Muscovado shown |
| 3 | Muscovado spread under Spain | Supported (SRA; Larkin S) | Narrated |
| 4 | Americans: industrialised, cheaper muscovado still bought locally **because it was cheaper** | Industrial growth supported (SRA: 47 mills before WWII). **The "dahil mas mura" part is not supported** by these sources; Larkin (S) says cheap low-grade muscovado went to China and Japan | **Line removed from narration.** Market shows both sugars, no prices |
| 5 | Molasses gives brown sugar colour and flavour | Supported (WSRO). Aroma is in your brief but not on that page | Narrated |
| 6 | White sugar also caramelises | Not covered by your links; it is ordinary kitchen chemistry | Shown plainly |
| 7 | Batangas: "sundot-saging" in the 1970s | One blog's regional recollection | Small on-screen note worded "sa ilang bahagi ng Batangas" |
| 8 | Inventor, place, date, reason for brown sugar unknown | Blog says inventor and place of the name are lost; nothing found on date or reason | Narration says the maker is unknown; never states a historical reason |

Links: sra.gov.ph/aboutUs/history, publishing.cdlib.org (Larkin), batangashistory.date (2024/02), wsro.org.
All period scenes are illustrations, labelled "Paglalarawan lamang".

## 4. Asset inventory (already available)

- Noa V1.7 drawing: `..\noa-engine\src\characters\noa\Noa2D.tsx` (read only, not changed)
- Remotion 3D render path and 1080x1920 output
- Offline word alignment (faster-whisper) and the voice approval step: `make-video-v58.cmd`
- Word captions, background music maker, whoosh/pop sounds, street, sky, trees and vehicles: `v58-phase7\stick\`
- FFmpeg checks for size, frame rate, length and audio

## 5. Missing assets and capabilities (to build in `v58-bananacue\`)

- **Pictures:** banana cue, frying pan, bubbling syrup, sugar jar and bowls, cane plants and field, bolo, period
  farmers, carabao, roller mill, cauldron, fire, steam, early-1900s mill, sacks, period market, vendor cart, magnifier.
- **Sounds:** sizzle, caramel bubbling, cane cutting, wooden mill, boiling, factory, street, skewer, crunch.
  All made by code (original, free). Music: original, with a plucked rondalla-like sound.
- **Moves V5.8 does not have:** slow motion, speed ramps, background blur, motion blur, film grain, time-travel wipe.
  Simple versions will be built for this video only.
- **Story planner:** V5.8's automatic planner knows daily-life and money stories, not history, so these six scenes
  are laid out by hand and timed from your recording's words.

Earlier engine folders stay untouched.

## 6. Production files and Windows commands

Preview without a voice:

```
cd /d D:\noa-animation-engine-28sec\noa-v5-storyboard
node --no-warnings --experimental-strip-types v58-bananacue\make.mjs
```

With your recording (needs `speech.json`, the time of every word, made from the recording):

```
node --no-warnings --experimental-strip-types v58-bananacue\make.mjs --voice "v58-bananacue\narration.wav" --speech "v58-bananacue\speech.json" --hd
```

Checks: `node --no-warnings --test --experimental-strip-types "v58-bananacue/tests/*.test.mjs"`

## 7. Quality report (preview)

- Timing and sound checks: 10/10 pass. Preview file checked with ffprobe.
- Pictures checked: sample frames from every scene. Not watched as motion by a person, and sound not listened to.
- Not done: voice, word-exact sync, 1080x1920 render.
- Not built from the brief: background blur (depth of field), slow motion.
