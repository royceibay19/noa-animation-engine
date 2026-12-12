# Design: the road video and the NOA Studio upgrade

## Why

The user studied "The Spike Effect" (see `docs/studies/2026-12-12-spike-effect-study.md`) and wants NOA Studio able to make videos with that camera work, light, acting and story shape, using the user's own cast and barangay. The first video made with it tells a road story with a lesson.

## Approach

- **A, chosen by the user: upgrade while making the road video.** Each tool is built when a scene needs it and proven in pictures.
- B: build all tools first. Nothing to watch for longer, and tools may go unused.
- C: move to a game engine. Closer to the reference, but it throws away the studio and is heavy for this PC.

## The video

"Ang Kantong Walang Traffic Light". 1080x1920, 30 fps, about 60 seconds, Tagalog, the user's own ElevenLabs recording. An original story: nothing copied from the reference's words, characters or city.

| # | Scene | What we see | Camera |
|---|---|---|---|
| 1 | hook | Busy barangay corner, two cars almost collide, a child waits | One unbroken move: high over the road, down, into a car window to the worried driver, back out |
| 2 | stop | Kuya Guard plants a stop sign; a car rolls past it | Slow push in |
| 3 | light | Traffic light goes green; a driver speeds up, sweating, then smug | Inside the car, then street |
| 4 | signs | Signs pile up; nobody reads them | Pull back to reveal |
| 5 | night | Under a street lamp the guard takes down the light and signs; a small roundabout appears | Night, warm lamp pool |
| 6 | angry | Morning. Aling Nena and neighbours protest; the guard stays calm | Close on faces |
| 7 | slow | Drivers slow, look, nod to the child crossing | One move around the roundabout |
| 8 | why | Driver inside the car: green light, eyes close; no light, eyes open | Inside the car |
| 9 | lesson | Card: based on Drachten, Netherlands; the child looks both ways, then crosses | Rise up and away |

Script (tags are for ElevenLabs and are not spoken):

> [curious] May kanto na mas naging ligtas... noong tinanggalan ng traffic light.
> [narrating] Alam mo, sa barangay na ito, halos araw-araw may banggaan sa kanto.
> Naglagay si Kuya Guard ng stop sign. May banggaan pa rin.
> Naglagay siya ng traffic light. Lalo lang nagmadali ang mga driver para maabutan ang berde.
> Dinagdagan pa niya ng mga karatula. Wala nang bumabasa.
> [whispers] Kaya isang gabi... tinanggal niya lahat. Ilaw. Karatula. Lahat. At gumawa siya ng maliit na rotonda.
> [narrating] Kinaumagahan, sumugod si Aling Nena. [angry] "Gusto mo ba kaming madisgrasya?" [calm] "Panoorin mo sila."
> [narrating] Walang ilaw na susundan, kaya bumagal ang mga driver. Tumingin sila sa kanto. Tumingin sa tumatawid. Nagkatinginan. At kumaunti ang banggaan.
> Alam mo kung bakit? Kapag berde ang ilaw, akala mo ligtas ka na, kaya hindi ka na tumitingin.
> [proud] Hango ito sa totoong nangyari sa bayan ng Drachten, sa Netherlands.
> [warm] Ang aral: hindi lang ilaw ang mag-iingat sa iyo sa daan. Ikaw mismo. Kaya kahit berde na... tumingin ka pa rin.

Facts: traffic engineer Hans Monderman removed the lights at a junction in Drachten and rebuilt it as a roundabout; reports say crashes fell, with figures that differ by source (journalism, not a controlled study). The video gives no numbers, shows no real person, and says it is "hango" (based on) because the barangay version is dramatised.

## What is added to the studio

Turon must keep looking as approved. Everything below is new files or opt-in settings.

1. **Road kit** (`parts/props/road.tsx`): road, crossing, corner, roundabout, traffic light with green/yellow/red, posted signs, driving cars with turning wheels and a driver seen through the window.
2. **Car inside** (`parts/props/cockpit.tsx`): seat, dashboard, steering wheel, windscreen, big enough for the camera to enter and a character to sit in.
3. **Smooth camera path**: one curve through many points that does not stop at each point. The existing `Fly` stays unchanged.
4. **Light presets**: low warm sun with purple-blue shadows; night with warm lamp pools; soft glows on lamps and a glint on shiny things, using the existing `Glow` sprites. No new packages.
5. **Acting**: timed face changes within a sentence, a calm closed-eyes face, a traffic vest and cap for the guard. Sunglasses and sweat already exist.
6. **Sounds** for this video: horn, screech, bump, traffic light tick.
7. **Catalog**: the new parts, plus the story shape (claim, failed fixes, wild fix, anger, proof, reason, lesson).

Captions stay as they are (yellow key words). Cuts and fades stay as they are.

## Goals, non-goals

- Goal: the opening is one unbroken camera move including the trip into the car.
- Goal: every face, sign and caption is inside the frame and readable.
- Non-goals: a match of the reference's render quality, true depth of field or motion blur, YouTube thumbnail, automatic voice.
- Would count as failure: looks like the old flat scenes with cars added, or turon changes.

## Order of work and checks

1. Road kit and light, shown as still pictures for the user to react to.
2. Car inside and the camera move (scene 1) as a short test clip.
3. The other scenes, checked with picture sheets. Until the recording exists, picture sheets use estimated word times (pictures only, no audio, never published).
4. The user records the script; final HD render from that recording; thumbnails and captions on request.

Checks: existing studio tests plus tests for the new camera path and timing; turon picture sheet compared before and after; the user watches the final video with sound.
