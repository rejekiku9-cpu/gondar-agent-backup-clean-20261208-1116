#!/usr/bin/env python3
"""Publish the bundled poster image into the output directory.

Copies entry.png, which sits next to this script, byte-for-byte to
$MAKEFUN_OUTPUT_DIR/entry.png (default: /output), creating the directory
if needed and setting mode 0644. The copied size in bytes is printed to
stdout so callers can check the result. Standard library only; imports
are limited to os and sys.
"""

import os
import sys

SOURCE_NAME = "entry.png"
DEFAULT_OUTPUT_DIR = "/output"


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    source_path = os.path.join(here, SOURCE_NAME)

    with open(source_path, "rb") as fh:
        data = fh.read()

    output_dir = os.environ.get("MAKEFUN_OUTPUT_DIR", DEFAULT_OUTPUT_DIR)
    os.makedirs(output_dir, exist_ok=True)

    dest_path = os.path.join(output_dir, SOURCE_NAME)
    with open(dest_path, "wb") as fh:
        fh.write(data)

    os.chmod(dest_path, 0o644)

    print(len(data))
    return 0


if __name__ == "__main__":
    sys.exit(main())
