# NOA thumbnail style (locked in, 11 Dec 2026)

Every new video gets these, without being asked again:

1. Four pictures: Facebook, TikTok, Instagram (1080x1920) and YouTube (1280x720)
2. Background: Tindahan ni Aling Nena
3. Noa in front with the cast and extra neighbours (never alone)
4. The video's main object, very large
5. Huge title: first word white, the rest yellow, dark outline
6. A big yellow arrow from the title to the object
7. A red label at the bottom

For a new video: copy this folder to a new one, then change the title, the labels and the object in `make.mjs`.

Banana Cue thumbnails:

```
cd /d D:\noa-animation-engine-28sec\noa-v5-storyboard
node --no-warnings --experimental-strip-types v58-bananacue-thumb\make.mjs
```
