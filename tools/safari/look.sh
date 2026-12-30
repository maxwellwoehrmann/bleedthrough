#!/bin/bash
# What the Mac at GitHub looks at (.github/workflows/safari.yml). Every change of this file that is pushed starts it. Pictures go to $1.
cd "$(dirname "$0")/../.."; OUT=$1; mkdir -p "$OUT"; export NODE_PATH="$PWD/tools/safari"
look() { local name=$1; shift; echo "== $name"; perl -e 'alarm shift; exec @ARGV' 240 "$@" 2>&1 | tail -8 | cut -c1-600; }
export WK_SAY=1
look mac    node tools/film.mjs "$OUT/mac.jpg" "1.2 x:4 1.2/0.4" --subject geography --view 1280x700 --cols 1 --wide 1280
SAFARI='iPhone 11' look phone node tools/film.mjs "$OUT/phone.jpg" "1.2 x:4 1.2/0.4" --subject geography --cols 4 --wide 414
