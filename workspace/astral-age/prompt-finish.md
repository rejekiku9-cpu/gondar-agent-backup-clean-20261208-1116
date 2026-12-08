This repo continues work from an earlier session (revisions already committed: per-shot compositions 30b7b92, visual revision 99bd08f). First, establish the makefun anchor in THIS session by running this and showing its output BEFORE writing any file:

  cd /root/workspace/astral-age/repo && node -e "console.log('makefun anchor ' + require('node:child_process').execSync('git rev-list --max-parents=0 HEAD').toString().trim() + ' round ' + JSON.parse(require('node:fs').readFileSync('.makefun/freshness.json')).round)"

It must print a line like "makefun <root sha> round 34612659". Show that line.

Then finish the build. Current state: video.mp4 (63 MB, committed at 50bb644) is STALE (it is the pre-revision render); a previous render attempt was killed mid-way leaving an incomplete video_noaudio.mp4 and a finished audio_tmp.wav. Tasks:

1. Delete the incomplete video_noaudio.mp4.
2. Run `nohup python3 gen.py > /tmp/gen3.log 2>&1 &` in the repo (do NOT block on it; the render takes ~30 min; poll the log every few minutes with short tool calls).
3. When the log prints the final path: run `ffprobe -v error -show_entries format=duration,size video.mp4` and confirm duration is 30-90 s.
4. Regenerate still-*.png and keyframes.jpg with the exact ffmpeg commands from the original task (D=$(ffprobe ...), for i 0..7 with T=(i+0.5)*d/8, scale/pad 248x441, tile 4x2, -q:v 3). Print the 8 mean luminances via python3 (should all be in 0.1-0.5 and all different).
5. Commit in two steps: first `git add gen.py && git commit` (gen.py is already final, just make a small confirm commit only if nothing changed), then `git add video.mp4 keyframes.jpg && git commit` the binaries. Do not commit still-*.png, __pycache__, audio_tmp.wav or video_noaudio.mp4.
6. Do not modify gen.py content beyond nothing - it is final.
