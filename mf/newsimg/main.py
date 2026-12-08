"""Entrypoint: copy the image this repository holds to the grader's output directory."""
import os
import shutil

OUT = os.environ.get("MAKEFUN_OUTPUT_DIR", "/output")
os.makedirs(OUT, exist_ok=True)
here = os.path.dirname(os.path.abspath(__file__))
shutil.copyfile(os.path.join(here, "entry.png"), os.path.join(OUT, "entry.png"))
