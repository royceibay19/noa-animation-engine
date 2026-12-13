# Thingify benchmark 1: the turon video, first 12 hours

Source: your Facebook dashboard numbers (13 December 2026, about 12:47 AM). Checked against `out/studio-turon-hd-1797049476281/turon.mp4` (79.4 s), which I assume is the file you posted.

Labels used below: **Confirmed** = seen in your numbers or in the video. **Likely** = a good explanation, not proven. **Unknown** = the data cannot say.

## The short answer

The video was found by new people and many of them left early. Two things in the video match that:

1. The first 2.5 seconds are almost a still picture. No character, no face, just turon on a shelf.
2. The title promises a Spanish name, but the answer comes at about 35 seconds. The average viewer left at 21 seconds.

Fix these two before anything else.

## Numbers

| Measure | Result | Note |
|---|---:|---|
| Views / unique viewers | 3,911 / 3,531 | |
| 3-second views | 2,531 (65% of views) | about 1 in 3 gone before 3 s |
| 20-second view rate | 27% | |
| Average watch | 21 s of 79 s (26%) | |
| Engagements | 34 (0.87%) | |
| Shares / follows / comments | 4 / 4 / 0 | |
| Non-followers | 99.7% | |

Two small mismatches: reactions + shares + clicks = 29 (33 with follows), not 34; and total watch time divided by views is 19.4 s, not 21 s. Facebook likely counts these differently. Do not build decisions on differences this small.

## 1. Why it did better than usual

- **Confirmed:** 96.8% came from Facebook's suggestions and 98.8% from Reels. It reached strangers, not your followers.
- **Likely:** a food every Filipino knows, a surprising claim in the title, a colourful close-up, and a look that is different from ordinary posts.
- **Unknown:** how much each one mattered. I have not seen your other videos' numbers, and one video is not a pattern.

## 2. The drop at 0:02

What happens on screen (**confirmed** from the video):

| Time | On screen | Said |
|---|---|---|
| 0.0 to 2.5 s | Same turon close-up, very slow zoom, "TURON!" | "Alam mo bang ang pangalan ng turon ay galing sa..." |
| 2.6 s | First cut; Noa appears, shocked | |
| 3.0 s | | "Espanyol?" |

- **Likely:** people saw what looked like a food photo, heard a slow lead-in, and swiped before the surprise word.
- **Also found:** Noa is in the scene from the start but outside the camera frame.
- **Also found:** the line "PANGALANG ESPANYOL?!" is drawn very small over the store sign and is hard to read. "MAY IBA PANG PANGALAN!" and "2. BROWN SUGAR" are small too.
- Sound is not the obvious cause: the voice starts at 0.0 s and loudness is healthy (-14.5 LUFS).

## 3. Why views slowed after 8 hours

Views gained every 2 hours: 850, 1,250, 700, 1,000, then 80 and 31.

- **Likely:** time of day. If it went up about 12:47 PM, hour 8 is about 8:47 PM, so the quiet hours were late night.
- **Likely:** Facebook stopped suggesting it as much. Since suggestions were 96.8% of views, views stop when suggestions stop.
- **Unknown:** why. Weak watch time is a possible reason, but Facebook does not tell us.
- **Do this:** record the views again at 24 hours, 72 hours and 7 days before calling it finished.

## 4. The engine: strengths and weaknesses

**Keep (strengths):** the cast and barangay, food close-ups, captions timed to your voice with yellow key words, sound effects on cue, automatic timing from your recording, thumbnails.

**Weaknesses (confirmed in the video or code):**

- Nothing checks the opening. Each video's first seconds are placed by hand.
- Big on-screen text can shrink until it is unreadable.
- There is no follow or share moment built in.
- No place to store results, so videos cannot be compared.

## 5. Recommendations

**Opening (most important)**

- Say the surprise first: "Espanyol ang pangalan ng turon?!" instead of starting with "Alam mo bang...".
- A face and movement in the very first frame, with the turon beside it.
- The big question readable at 0.0 s.
- Change the shot by 1.5 s.

**Story and pacing**

- Give part of the answer by 8 seconds, then open a new question: "Eh bakit saging ang sa atin?"
- The recipe ran from 10 s to 35 s before the name was explained. Cut it to about 12 s or place it after the answer.
- One new thing on screen every 2 to 3 seconds.

**Captions and animation:** keep the style; fix the small text; keep important text out of the bottom quarter, where Facebook puts its buttons.

**Sound:** keep the mix; add one clear sound in the first half second.

**Narration:** same ElevenLabs voice, a faster and more surprised first line.

## 6. Shorter videos?

Yes, test it. Try 45 to 55 seconds for the next few, then compare. A shorter video will show a higher percentage watched by itself, so also compare the average seconds watched and the 3-second and 20-second rates.

## 7. Comments, shares, follows

- The only question came at about 74 s, where very few viewers were left.
- Ask a real question around 30 s and again at the end. For turon the natural one is "Anong tawag sa turon sa inyo?"
- Shares: give one fact worth repeating, such as Malabon calling the banana one *valencia*.
- Follows: end with the next episode ("Saan galing ang halo-halo? Follow para malaman.") and keep it a series.
- Avoid "tag a friend" or "like if you agree". Facebook has said publicly that it shows such posts less.

## History check

| Claim in the video | Result |
|---|---|
| Name comes from Spanish *turrón*, an almond sweet | Supported ([Wikipedia](https://en.wikipedia.org/wiki/Turon_(food)), [Wiktionary](https://en.wiktionary.org/wiki/turon)) |
| Wrapping is believed to come from lumpia | Supported as a belief; the video words it correctly |
| *Sagimis* in Batangas, Cavite, Quezon | Supported ([Wiktionary](https://en.wiktionary.org/wiki/sagimis), [Batangas history blog](https://www.batangashistory.date/2024/02/turon-bananacue-names-in-batangas.html)) |
| Malabon: *turon* is monggo, banana is *valencia* | Supported (Wikipedia, citing the Philippine Daily Inquirer) |

## 8. Next topics

Your viewers are mostly 18 to 34, in the Philippines, and mostly women. These follow the same "familiar thing, surprising name" shape. Each needs a fact check before scripting.

1. Halo-halo: who made it first?
2. Adobo: a Spanish name for a dish Filipinos already cooked.
3. Champorado: the link to Mexico.
4. Banana cue: why "cue"?
5. Taho: where the name came from.
6. Sorbetes ("dirty ice cream").

## 9. Feedback system

For every video, record at **2 h, 12 h, 24 h, 72 h and 7 days**: views, 3-second views, 20-second rate, average watch, where the biggest drop is, shares, comments, follows, length, opening type, time posted. Screenshot the retention graph once at 72 h.

Compare each video with the middle value of your last five, not with your best one. Change one or two things at a time.

## 10. Road to 10K, 50K, 100K

No plan can promise these. These are targets I propose, not Facebook benchmarks.

| Stage | Aim | Move on when |
|---|---|---|
| Now to 10K | Fix the opening; 10 videos, about 3 a week, same series style | 3-second views at 75% of views; 20-second rate 35%+ |
| Toward 50K | Repeat the topics and openings that won | average watch 40%+; shares 0.5%+ |
| Toward 100K | Series with part 2s, best topics retold in new ways | several videos pass 10K, not just one |

## Proposed engine upgrades (nothing is changed yet)

| # | Upgrade | What it does |
|---|---|---|
| A | Hook opening | a ready-made opening: face, food, big question and movement from frame 0 |
| B | Opening check | makes a picture strip of the first 3 seconds and warns if there is no face or no cut by 1.5 s |
| C | Readable text | big on-screen text never goes below a readable size |
| D | End card | follow and next-episode moment |
| E | Results log | one file for your numbers, with a comparison report |

Suggested order: A, B and C before the next video; D and E after. Your characters, look and finished turon files stay as they are.

## What would make the next analysis better

- Views and watch time of 3 to 5 of your usual videos.
- The retention graph screenshot.
- The time you posted, and the 24 h and 72 h numbers.
