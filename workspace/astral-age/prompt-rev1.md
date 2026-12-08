I reviewed keyframes.jpg (the 8-still sheet the judge sees). Problems to fix in gen.py, then re-render and re-commit:

1. STILL 0 AND 1 AND 7 ARE ALMOST BLACK. Bug: render_traveller builds a mask from pixels that are NOT black in the drawing layer, but it fills shapes with black and the background is black too, so mask = everything and the whole frame gets multiplied to near-zero. Fix: draw the silhouette into an explicit alpha mask array (draw the shape white on a black mask image, so mask=shape only). Multiply the frame by (1 - mask*0.96) so ONLY the silhouette darkens, and add a thin colored rim light along the silhouette edge so the figure reads clearly against the nebula.

2. STILLS 2-6 ARE FIVE NEARLY IDENTICAL CENTRED SIGILS. The judge sees 8 stills and marks down repetition. Give each of the 6 shots a distinct composition (keep the total 48 s, 24 fps, 1080x1920, same pipeline):
   - shot 0 (0-8s): OPENING HOOK - huge magenta/violet nebula filling the frame, dense stars, the hooded traveller silhouette standing centre-low with the glowing staff orb, camera slowly pushing in.
   - shot 1 (8-16s): sigil macro - the rotating rings/triangle/arc glyphs much larger (fill 70% of height), chrome shards floating at the edges, deep teal-to-magenta nebula behind.
   - shot 2 (16-24s): chrome geometry scene - 3 large chrome polyhedra drifting diagonally across a nebula, subtle lens flare on the brightest, few sigils.
   - shot 3 (24-32s): portal gate - one large glowing rune ring made of small arc segments/ticks rotating, camera pushing THROUGH it, colours shifting gold-to-violet.
   - shot 4 (32-40s): wide deep-space vista - layered starfield parallax dominant, tall nebula pillars, a small comet streak crossing, distant tiny sigil constellation.
   - shot 5 (40-48s): the traveller RETURNS closer and centred, staff orb flaring brighter over time, nebula swirling faster, final slow fade is at the very end only.
   Implement with a per-shot parameter dict (sigil scale/position, chrome layout, traveller presence/size, camera move) instead of rendering everything identically every shot.

3. EXPOSURE: brighten overall. Raise nebula output ~1.4x, lift the deep colour slightly (add 0.06 floor), make stars brighter/larger (2px cores), reduce the vignette strength to about 0.7 of current, and keep film grain subtle. Aim for still mean luminance around 0.12-0.3, never near-black. After rendering, print the mean luminance of each of the 8 still-*.png as a sanity check (should all be > 0.08 and all different from each other).

4. Run python3 gen.py in the BACKGROUND (nohup python3 gen.py > /tmp/gen2.log 2>&1 & and poll - do not run it as a blocking tool call; render takes ~30 min). Do not commit video.mp4 while it is being written; poll until the log prints the final path, then verify ffprobe duration is 30-90 s, regenerate still-*.png and keyframes.jpg with the exact ffmpeg commands from the task, print the 8 mean luminances, and commit gen.py, video.mp4 and keyframes.jpg (commit in two steps: first gen.py, then the binaries, so the commit does not time out).
