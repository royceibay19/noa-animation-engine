# NOA Studio catalog (read this before making a new video)

Reuse what is here. Draw something new only when a story needs it, and add it here.

## Make a new video

1. Create `videos/<name>/` with `script.txt` (the words as recorded), `story.ts` and `scenes.tsx`. Copy the shape of `videos/turon/`.
2. `story.ts`: `keywords` (shown yellow) and one entry per scene: `id`, `opens` (first words of the scene, as in the script), `grade`, `mood`, optional `hard` / `flash`, `cues` (name -> words). A phrase the recording never says stops the run and is named.
3. `scenes.tsx`: one component per scene and `export const WORLDS = {<id>: Component}`. Each gets `t` (seconds in the scene), `d` (length), `c(name)` (when a cue is said), `say`.
4. `sfx.mjs` (optional): `export default (timeline, rate) => Int16Array` of this video's own sounds.
5. Get word times once, then check pictures, then render:

```
node --no-warnings --experimental-strip-types studio\make.mjs <name> "<voice.mp3>"
node --no-warnings --experimental-strip-types studio\sheet.mjs <name> "<run folder>\speech.json" <folder for pictures>
node --no-warnings --experimental-strip-types studio\make.mjs <name> "<voice.mp3>" --hd --speech "<run folder>\speech.json"
```

## Thumbnails

`videos/<name>/thumb.tsx` (copy turon's; frame and title in `parts/thumbframe.tsx`), then
`node --no-warnings --experimental-strip-types studio\thumb.mjs <name>` gives facebook, tiktok and instagram (1080x1920) in a new `out\` folder.
YouTube (1280x720) is not built yet.

## Cast (`lib/toon.ts`, used through `Person` in `parts/set.tsx`)

`who`: noa, nena (Aling Nena), bata (school girl), empleyado, guwardiya, dealer, amo (boss), hacker.
Faces: happy, smug, shocked, sweat, angry, think (draws a "?"; looks odd with glasses), laugh, sleep.
Arms (`lib/rig.ts`): rest, holdUp, chin, hips, cheer, reach, cup, hammerUp, hammerDown, lap.
Behind a counter: `at={[0, .24, -.3]}` so `lap` hands rest on the top (.78).

## Scene tools (`parts/kit.tsx`)

`Fly` (camera stops `[time, position, look-at]`), `cut` (jump cut), `shaken`, `Banner` (big words), `Sticker`, `Pop`, `go`, `jump`, `grip`.
`parts/set.tsx`: `Person`, `Light`, `Floor`, `Wall`, `Shaft`, `Lantern`, `Sparks`, `Block`.
Banner art: `amount(text, colour)` from `lib/art.ts` (yellow words), `sign(text, fill)` from `lib/doodles.ts` (card); also `question`, `cross`, `check`, `zing`, `glass`.

## Places and props (`parts/props/`)

- `store.tsx`: Store (Aling Nena's), Counter, CandyJar, Bottle, Sachets, RipeSaba, SabaBunch, Knife, SugarBowl, Langka, Stove, PlaceMap, Stall (market), School.
- `city.tsx`: Building, StreetLamp, Tree, Car, Truck, Street, StreetSign, StopSign.
- `office.tsx`: Desk, Monitor, Clock, Poster, Plant, Window, Mug, Cabinet, Binders, Stamp, Phone.
- `vault.tsx`: bank vault, columns, cash. `things.tsx`: maps, calendar, smartphone and more.
- `nature.tsx`: Hut, Palm, Banana, Grass, Water, Basket, Jar, Sack, Crate, Fence.
- Street around the store, night scene, kitchen, Spanish and Chinese backdrops: see `Neighbourhood`, `Mystery`, `Fry`, `Name`, `Lumpiang` in `videos/turon/scenes.tsx`.

## Food (`parts/food/`)

`turon.tsx`: Turon, TuronHalf, TuronPlate, BananaLeaf, BambooTray. `banana.tsx`: Saba, BananaCue, Board. `food.tsx`: LeafPlate, Table, TuronPile, BananaCueTray, Maruya, Puto. `dishes.tsx`: Slice, Turron, Lumpia, Monggo.

## Look rules

Food on a banana leaf. Hands connect to arms. Aling Nena has grey hair. No real bank brands or real people on screen. A new picture about every 2 seconds. Keep actors within x ±0.9 at z = 0.

## Road and barangay (video: kanto)
- Road: `parts/props/road.tsx` Roads (round, wet), TrafficLight, Sign, RoadCar. Cars: `parts/props/cars.tsx` RoadCar (seated driver), Cockpit (from the driver's seat, use `Path fov={62}`).
- Barangay: `parts/props/brgy.tsx` House (shop = sari-sari store), Tricycle, Jeepney, Banderitas, Wire, Post, Cone.
- Sky and weather: `parts/props/sky.tsx` Sky (clear, morning, night), Birds, Motes, Rain.
- Light: `parts/looks.tsx` Gold, Night, Lamp. Grades `gold`, `moon`.
- Camera: `Path` (one unbroken curve). Guard: `wear={['vest']}`.
- Test without a recording: `engine/estimate.mjs <script.txt> <speech.json>` (pictures only, never publish).
- Story shape: surprising claim, failed fixes, wild fix, anger, proof, reason, lesson.

### Camera look and movement (opt-in)
- `<Film bloom threshold dof motion />` (parts/film.tsx): blurry distance, motion blur on fast camera moves, glow on bright things.
- `<Path t stops shake={seconds} />`: smooth camera flight, with a jolt at `shake`.
- `<Lines.Provider value={false}>` (parts/props/base.tsx): no ink outlines on props (more realistic).
- parts/props/life.tsx: `LeafTree`, `FallingLeaves`, `Traffic`, `Walkers`, `Dust`, `Skid`, `Shock` (the "!" over a head).
