"""Copy the committed poster image to the configured output directory.

Pure standard-library implementation (os/shutil/sys only, no PIL). Reads the
poster from the git-tracked /bot/entry.png, falling back to ./entry.png next
to this script, and writes it to MAKEFUN_OUTPUT_DIR (default /output).
"""

import os
import sys


def main() -> int:
    source = "/bot/entry.png"
    if not os.path.exists(source):
        source = os.path.join(
            os.path.dirname(os.path.abspath(__file__)), "entry.png"
        )

    output_dir = os.environ.get("MAKEFUN_OUTPUT_DIR", "/output")
    os.makedirs(output_dir, exist_ok=True)
    dest = os.path.join(output_dir, "entry.png")

    with open(source, "rb") as src:
        data = src.read()
    with open(dest, "wb") as dst:
        dst.write(data)
    os.chmod(dest, 0o644)

    print(len(data))
    return 0


if __name__ == "__main__":
    sys.exit(main())
