#!/bin/bash
# What the Macs at GitHub look at (.github/workflows/safari.yml). Every change in this folder that is pushed starts them.   look.sh mac|phone OUTDIR
cd "$(dirname "$0")/../.."; OUT=$2; mkdir -p "$OUT"; export NODE_PATH="$PWD/tools/safari" WK_SAY=1; [ "$1" = phone ] && export SAFARI=phone WK_KEEP="$OUT/pink.png"
look() { local most=$1; shift; echo "== $*"; perl -e 'alarm shift; exec @ARGV' "$most" "$@" 2>&1 | tail -24 | cut -c1-700; }
look 90 node tools/safari/probe.mjs
# what is being asked at the moment: `letters` only looks for letters that get lost (letters.mjs), `all` takes every picture there is
ASK=letters
if [ $ASK = letters ]; then look 150 node tools/safari/letters.mjs --secs 60; look 150 node tools/safari/letters.mjs --secs 60 --words 14; exit 0; fi
look 120 node tools/film.mjs "$OUT/first.jpg" "1.2 x:4 1.2/0.4" --subject geography --view 1280x700 --cols 2 --wide 640
all() { local most=$1 secs=$2; shift 2; look "$most" node tools/safari/all.mjs "$OUT/all" --view 1280x700 --secs "$secs" "$@"; }      # what is there already is not taken again
if [ "$1" = mac ]; then look 100 node tests/lost.mjs; all 400 360 --only films,papers; all 400 360 --only people
else all 440 400 --only films,papers --who map,foe,bring,bag,dark,dawn,lair,expelled; all 340 300 --only films,papers; all 760 720 --only people; fi      # the phone is slow: the map comes first
python3 - "$OUT/all" <<'P'
import sys, glob, os
from PIL import Image
for f in glob.glob(sys.argv[1] + '/*.png'):
    try: Image.open(f).convert('RGB').save(f[:-4] + '.webp', quality=88)
    except Exception as e: print(f, e); continue
    os.remove(f)
P
