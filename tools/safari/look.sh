#!/bin/bash
# What the Macs at GitHub look at (.github/workflows/safari.yml). Every change in this folder that is pushed starts them.   look.sh mac|phone OUTDIR
cd "$(dirname "$0")/../.."; OUT=$2; mkdir -p "$OUT"; export NODE_PATH="$PWD/tools/safari" WK_SAY=1; [ "$1" = phone ] && export SAFARI=phone WK_KEEP="$OUT/pink.png"
look() { local most=$1; shift; echo "== $*"; perl -e 'alarm shift; exec @ARGV' "$most" "$@" 2>&1 | tail -24 | cut -c1-700; }
look 90 node tools/safari/probe.mjs
look 120 node tools/film.mjs "$OUT/first.jpg" "1.2 x:4 1.2/0.4" --subject geography --view 1280x700 --cols 2 --wide 640
look 100 node tests/lost.mjs
look 400 node tools/safari/all.mjs "$OUT/all" --view 1280x700 --only films,papers --secs 360      # the phone is slow: what moves comes first
look 560 node tools/safari/all.mjs "$OUT/all" --view 1280x700 --only people --secs 500
python3 - "$OUT/all" <<'P'
import sys, glob, os
from PIL import Image
for f in glob.glob(sys.argv[1] + '/*.png'):
    try: Image.open(f).convert('RGB').save(f[:-4] + '.webp', quality=88)
    except Exception as e: print(f, e); continue
    os.remove(f)
P
