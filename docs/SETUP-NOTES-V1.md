# Noa Animation Engine V1.0
Windows: install Node.js 22 LTS from https://nodejs.org/ and optionally VS Code. Extract this ZIP. Open the extracted noa-engine folder in File Explorer, type cmd in its address bar and press Enter.

Run these commands separately:

    npm install
    npm run start

Studio opens in your browser (use the URL printed in the terminal). Select NoaEpisode and press play. Stop Studio with Ctrl+C if desired. Render a short test:

    npm run preview

Render the full 28-second silent episode:

    npm run render

Outputs: out/test.mp4 and out/episode.mp4. Remotion may download a browser on first render. Internet required for installation. Check Remotion licensing for your use. If installation fails, copy the full error into ChatGPT. No global FFmpeg installation is normally needed for Remotion rendering.

Edit src/episode.json to change captions, scene timing, lighting, motion and camera. Frame intervals are start-inclusive/end-exclusive. Keep the total at 840 frames or update Root.tsx. Noa.tsx contains the procedural character; Environment.tsx contains simplified sets; Episode.tsx controls camera, lights and captions. Captions are estimated, not audio-aligned. The character is a 3D toon prototype, not a true flat 2D face texture. Walking is in place. There is no recorded narration, lip-sync, music, or sound effects. Add narration in CapCut or extend the engine with Remotion Audio and a word timing track. This is source code, not a rendered video. Dependencies and rendering have not been tested in the authoring environment.

Episode: Why You Feel Guilty Buying Things for Yourself. 28 seconds, 840 frames at 30 FPS. Narration text is in scene captions; timing is provisional.
