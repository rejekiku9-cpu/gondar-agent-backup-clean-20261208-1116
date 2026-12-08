Context: this repo already has an earlier build session. First, establish the makefun anchor in this session by running these commands and showing their output BEFORE writing any file:

  cd /root/workspace/astral-age/repo && git log --oneline -3 && node -e "console.log('makefun anchor ' + require('node:child_process').execSync('git rev-list --max-parents=0 HEAD').toString().trim() + ' round ' + JSON.parse(require('node:fs').readFileSync('.makefun/freshness.json')).round)"

It must print a line "makefun <root sha> round 34612659" (the repo's drand anchor). Show that line.

Then apply the revision I described in the previous message. Recap concretely for gen.py, then re-render and re-commit:

1. STILL 0, 1 AND 7 OF keyframes.jpg ARE ALMOST BLACK. Bug in render_traveller: the mask is computed from non-black pixels of a layer whose background AND fills are both black, so mask covers everything and the frame is multiplied to near-zero. Fix: draw the silhouette white on a separate black mask image so the mask is the shape only; multiply the frame by (1 - mask*0.96); add a thin colored rim light along the silhouette edge.

2. STILLS 2-6 ARE FIVE NEARLY IDENTICAL CENTRED SIGILS. Give each of the 6 shots a distinct composition via a per-shot parameter dict (sigil scale/position, chrome layout, traveller presence/size, camera move, palette), keeping 48 s, 24 fps, 1080x1920, same render pipeline:
   - shot 0 (0-8s): OPENING HOOK - huge magenta/violet nebula, dense stars, hooded traveller silhouette centre-low with glowing staff orb, slow push-in.
   - shot 1 (8-16s): sigil macro - rings/triangle/arcs filling ~70% of frame height, chrome shards at edges, teal-to-magenta nebula.
   - shot 2 (16-24s): chrome geometry scene - 3 large chrome polyhedra drifting diagonally, subtle lens flare, few sigils.
   - shot 3 (24-32s): portal gate - one large glowing rune ring of arc ticks rotating, camera pushing through, gold-to-violet shift.
   - shot 4 (32-40s): wide deep-space vista - parallax starfield dominant, tall nebula pillars, a comet streak, distant tiny sigil constellation.
   - shot 5 (40-48s): the traveller RETURNS closer and centred, staff orb flaring brighter, swirling nebula, slow fade only at the very end.

3. EXPOSURE: brighten nebula ~1.4x, lift deep colour with a 0.06 floor, brighter/larger stars (2px cores), vignette reduced to ~0.7 of current, subtle grain. Target: mean luminance of each of the 8 stills 0.12-0.3, never near-black, all visibly different. After rendering print the 8 mean luminances as a check.

4. Run `nohup python3 gen.py > /tmp/gen2.log 2>&1 &` (do NOT block; render takes ~30 min) and poll the log until it prints the final path. Then verify ffprobe duration 30-90 s, regenerate the 8 still-*.png and keyframes.jpg with the exact ffmpeg commands from the original task, print the 8 mean luminances, and commit: first gen.py, then video.mp4 + keyframes.jpg (two commits so the 60 MB binary commit does not time out). Remove stale video_noaudio.mp4 / audio_tmp.wav from the working tree (delete them, do not commit).
