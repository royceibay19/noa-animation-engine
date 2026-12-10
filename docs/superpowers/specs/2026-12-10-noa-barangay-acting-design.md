# NOA: the characters act out the story

Status: approved by you on 2026-12-10. Building in the order below.

## What you want

A story you watch happen. The characters talk and act it out themselves in one 3D barangay. Noa is inside the scenes explaining it to the viewer, instead of being the whole story.

## What you decided

| Question | Your answer |
|---|---|
| Look | Flat stick figures (your approved design) in a 3D world |
| Voices | Noa narrates and the characters talk too |
| Recording | One whole recording, you act every voice |
| Noa | Inside the scenes; only the viewer sees and hears Noa |
| World | One connected barangay |
| Who it happens to | A new cast, led by Jun |

## The cast

All are the same stick figure with moreno head and hands. Only size, hair and clothes differ.

| Name | Who | How you can voice them |
|---|---|---|
| Noa | storyteller, hoodie with the star | your normal Noa voice |
| Jun | father, worker | lower, relaxed |
| Liza | Jun's partner | softer, serious |
| Bea | their child | high and excited |
| Aling Nena | sells phones, shoes, TVs | loud, friendly seller |
| Rico | online loan agent | fast, smooth |

## The barangay

One long street, so flat characters can walk along it and the camera follows:

```
 [Work site] ── [Jun's house] ── [street + fishball cart] ── [Aling Nena's store] ── [Rico's loan booth]
```

The house, store and booth have open fronts so we can see inside. Every sign has its logo. Passers-by appear only where a street is busy, and never come back.

## What the characters can do

- Walk to a spot, stop, and turn to the person they are talking to.
- Talk: only the speaker's mouth moves.
- Act: point, hand over money, hold a phone or paper, count bills, sit, shrug, jump, think.
- Show feelings on their faces.
- Noa stands near the front and looks at the viewer. Nobody in the story looks at Noa.
- Money numbers appear on screen when someone says them.

## Ways to build the world

1. **One long street (my pick).** Characters walk sideways between places, which flat drawings do well. One continuous world.
2. Separate sets joined by walking transitions. Less work, but it only pretends to be one barangay.
3. A town with corners and side streets. Flat characters look wrong turning through it.

## Your recording

You read the whole script top to bottom in one file, changing your voice for each person. Leave about one second of silence between lines. Save it as a WAV. The names before each line tell the engine who is talking; don't read them aloud.

## The script (about 1.5 to 2 minutes)

**Scene 1: the street**
- NOA: Maliit lang naman ang hulog. 'Yan ang akala ni Jun.

**Scene 2: the work site, payday**
- NOA: Si Jun ay kumikita ng labinlimang libong piso kada buwan.
- JUN: Sahod na! May pambili na tayo.

**Scene 3: Jun's house**
- LIZA: Unahin muna natin ang upa, ha.
- JUN: Oo naman.

**Scene 4: Aling Nena's store**
- ALING NENA: Jun! Bagong cellphone. Isang libo't limandaan lang kada buwan!
- JUN: Ang liit lang pala. Sige, kukunin ko.
- BEA: Papa, ang ganda ng sapatos!
- ALING NENA: Anim na raan lang 'yan buwan-buwan.
- JUN: Para sa anak ko, kaya 'yan.
- ALING NENA: May TV pa. Isang libo't dalawandaan lang!
- NOA: Napansin mo? Laging may salitang "lang."

**Scene 5: Rico's loan booth**
- RICO: Boss, kailangan ng pera? Dalawang libo lang ang hulog.
- JUN: Isang pindot lang pala. Okay!

**Scene 6: Jun's house, evening**
- LIZA: Jun, magkano na ang hinuhulugan mo?
- JUN: Cellphone, sapatos, TV, loan... limang libo't tatlong daan?!
- LIZA: May upa pa, pagkain, at kuryente. Kulang tayo ng walong daan.
- JUN: Uutang na lang ulit ako, pambayad.
- NOA: Diyan nagsisimula ang paikot-ikot. Umuutang para mabayaran ang utang.

**Scene 7: Jun's house, night, at the table**
- LIZA: Hindi na puwede 'to. Ilista natin lahat.
- JUN: Sige. Wala munang bagong hulog. Unahin natin ang pinakamaliit.
- NOA: Tuwing may natatapos, idinadagdag nila ang perang 'yon sa susunod.

**Scene 8: the street, months later**
- BEA: Papa, tapos na ba?
- JUN: Tapos na, anak. Wala na tayong utang!
- NOA: Bumalik sa kanila ang limang libo't tatlong daan kada buwan. Sa isang taon, mahigit animnapu't tatlong libong piso 'yon.

**Scene 9: Rico tries again**
- RICO: Boss, maliit lang ang hulog!
- JUN: Maliit lang din ang sagot ko. Hindi.
- NOA: Ikaw, ilang "maliit lang" ang binabayaran mo ngayon?

## Build order

You get a clip to check after each step.

1. The barangay: the camera travels the whole street.
2. The characters: walking, turning, talking and acting, shown on scenes 4 and 5.
3. The whole story, silent with captions, so you can check the acting before recording.
4. Your recording goes in: mouths and actions follow your voice. Then music.

## Not included

- No AI or substitute voices.
- No 3D character models and no new character art style.
- No other stories yet.

## Technical notes (for the builder)

- New work goes in `v58-phase7/stick/`; never edit `v57/`, `v54/`, earlier `v58-*` folders or the approved narration.
- The scene list gains `lines` (speaker + text) and per-actor staging (who is present, where, action, face). Speaker labels drive which mouth moves.
- One WAV is aligned to the spoken text (labels stripped) with the existing local alignment; it must be 16-bit PCM.
- Actors reuse `noaSvg({who, shirt})`, `gait.ts` for walking and the performer poses used for Noa today.
- The earlier money-card, music and loudness tasks still apply and come in steps 3 and 4.
- This replaces the single-narrator `hulog-noa` story; its files stay.
