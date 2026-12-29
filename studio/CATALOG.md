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

`who`: noa, nena (Aling Nena), bata (school girl), empleyado, guwardiya, dealer, amo (boss), hacker, tala (young woman host), kenji (old-time Japanese vendor), buboy (boy, red cap), kikay (small girl, buns), migo (boy, bed hair), ramon (father, towel), lupita (Mexican seller, braids), kapitan (galleon captain).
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

## The first seconds (from the turon results, docs/studies/2026-12-13-thingify-turon-performance.md)
- Open with `Opening` (parts/hook.tsx): a face, the thing, the question in big words and movement from frame 0, a new shot at 1.2 s. Demo: `videos/hookdemo/`. Start the script with the surprise itself, not "Alam mo bang...".
- Check every new video: `node --no-warnings --experimental-strip-types studio\hookcheck.mjs <name> "<speech.json>" <folder>`. It warns when no face shows in the first 0.5 s or nothing changes by 1.5 s, and makes `opening.png`. It only sees characters drawn with `Person`.
- Big words: use `headline` and `note` (lib/text.ts) instead of `amount` and `sign`. Long text wraps and never shrinks below a readable size; text that cannot fit stops the run.

## Adobo (video: adobo)
- `parts/food/adobo.tsx`: AdoboBowl (toyo, puti, gata), Palayok on a wood fire, OldBook, HaloHalo, Morion (Spanish helmet, placed over a character head).

## Halo-halo (video: halohalo)
- `parts/food/halohalo.tsx`: Heap (toppings), HaloBowl (fills up one topping at a time), IceBlock, Crushed, MongoStall, Beans, Tin, IcePlant, Champorado.

## Champorado (video: champorado)
- `parts/places/champorado.tsx`: RainyKitchen, RainWindow, Table, MexicoMarket, Basket, Pod, Galleon, Sea.
- Every new video needs its own cast, place, story shape and camera style (user rejected look-alike videos).

## Thumbnails: close-up style (locked 2026-12-13)
`parts/thumbclose.tsx`: CloseThumb(small, big, accent). One giant food, one face, at most four words. Vary colours and sides per video. The old `thumbframe.tsx` recipe is retired.

## 3D characters and the "from above" camera (2026-12-13)
- `parts/person3d.tsx` `<Person3D who at size t turn face arms keys />`: the same drawn faces and clothes on a round 3D head and body, with 3D limbs, hair and hats. Cast: migo, ramon, lupita, kapitan, nanay, bunso, lolo, mateo, rosa, pepe, marino, kusinero, bosun. Arms and legs are always black; tear and sweat drops are real 3D drops in front of the face. `parts/crowds.tsx` fills the kitchen, market and ship. `turn` rotates the character; a flat `Person` cannot do that.
- `lib/swoop.ts` `swoop(at, target, {close, side, takes, high})`: three `Fly` stops: a short look at the whole place from high up (each place passes its own `from`), then a quick dive to `target`. Use it at the moment the narrator names a person or thing: `<Fly t={t} stops={swoop(c('migo'), [x, y, z])} />`. Check the view from above for sails, lamps or flags in the way.
- `clip.mjs <video>` renders `videos/<name>/clip.tsx` as a short silent test clip, before there is a voice.
- `tour([{at, target, close}, ...], {from, out})` (same file): for several names in one place: dive to the first, then zoom out, slide left or right and zoom in on each next one.
- `calm([{at, view, move}])` and `near(target, close, side)` (same file): the quiet camera. Still shots with clean cuts; it glides only where `move` seconds is given. Prefer this: constant motion made the viewer dizzy. Set `calm: true` in the story and `sway={0}` on Fly and Banner.

## Reference videos (module V1.0)

When the user gives a video to study or recreate, or says ANALYZE REFERENCE VIDEO, SHOW RECREATION BLUEPRINT, REVISE BLUEPRINT, COMPARE WITH REFERENCE, SHOW ENGINE LIMITATIONS, APPROVED — PROCEED TO PRODUCTION or RESET REFERENCE PROJECT, follow `reference/README.md`. Never produce anything from a reference before the approval phrase.

## Cinematic Studio scene files (2026-12-30)
Names a scene file may use are listed in `cinematic/names.ts` and drawn in `cinematic/world.tsx` (places, characters), `cinematic/props.tsx` (props, textures) and `cinematic/v4.tsx` (V4). To offer another place or prop, add it to both the list and the drawing (the type check fails if one is missing), then run `cinematic/previews.mjs`. A new part in `parts/` that nobody listed is reported by `cinematic/scan.mjs` and by the tests. Titles, groups, usual sizes and table tops are in `cinematic/library.ts`; `cinematic/boxes.ts` is made by `previews.mjs`.
