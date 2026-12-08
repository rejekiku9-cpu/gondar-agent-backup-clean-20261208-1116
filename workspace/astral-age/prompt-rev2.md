Second visual revision of gen.py — the sheet is much better now, three remaining fixes, then re-render and re-commit (same procedure as before: nohup background render, poll, verify ffprobe, regenerate stills+keyframes with the exact ffmpeg commands, print the 8 luminances, commit gen.py first then the binaries):

1. SHOTS 4 AND 5 STILLS (32-40s wide vista) LOOK LIKE A DAYTIME BLUE SKY WITH CLOUDS, NOT SPACE. Make that shot deep space: darken the nebula palette for that shot to deep navy/indigo with a dark base (mean luminance target ~0.15-0.2, much darker than now), make the starfield dominant with crisp 2px stars, keep the comet, remove the big bright white cloud mass. Space is black; the brightest thing there should be the comet and a few stars.

2. GLOBAL CONTRAST: the whole video looks washed out / pastel (bloom too strong, blacks lifted). Reduce the bloom strength ~40%, increase final contrast (gamma or S-curve: push shadows down, highlights up), boost color saturation ~1.25x before bloom. Target: rich saturated magenta/teal/violet, true black shadows at the frame edges.

3. CHROME SHOT (16-24s): give it a darker, more saturated nebula backdrop (deep violet/magenta behind the chrome shapes) so the chrome hexagons pop; the current backdrop is pale washed-out blue-white.

Keep everything else: 48 s, 24 fps, 1080x1920, per-shot compositions, traveller opening/closing, opening hook. The final sheet must have 8 clearly distinct, punchy, saturated stills - space mood, never daylight.
