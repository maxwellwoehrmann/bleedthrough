#!/bin/bash
# Every test there is, side by side, one line each, and then whatever is not fine:
#   tests/all.sh               all of them              tests/all.sh fight run      only these              JOBS=2 tests/all.sh      two at a time (otherwise as many as there are cores)
# A file in tests/ is a test: it prints NO in front of what is wrong, "12 fine, 0 not" at the end, and says it with its exit code. OPEN is a mistake somebody knows about.
# Not tests: load.js (the rules), lab.js (a page to draw on), eye.js (somebody who only hears the events)
cd "$(dirname "$0")/.." || exit 1
export BUN=$(command -v bun || command -v node) DIR=$(mktemp -d) WAIT=$(command -v timeout || command -v gtimeout); trap 'rm -rf "$DIR"' EXIT; t0=$SECONDS
one() {
  local t=$1 t0=$SECONDS f=tests/$1.js how; [ -f "$f" ] || { echo "$t: there is no such test"; echo 1 > "$DIR/$t.bad"; return; }
  if grep -q '^module.exports = (' "$f"; then how="tests/lab.js $t"; else how="$f"; fi            # a file that only exports a function gets test, eq and ok from lab.js
  ${WAIT:+$WAIT 300} "$BUN" $how > "$DIR/$t.txt" 2>&1; local x=$?; [ $x = 0 ] && ! grep -q '^  NO ' "$DIR/$t.txt" || echo $x > "$DIR/$t.bad"
  local s=$(grep -E '[0-9]+ fine' "$DIR/$t.txt" | tail -1 | sed "s/^$t: //"); printf '%-14s %-34s %3d s\n' "$t" "${s:-it does not run to its end ($x)}" $((SECONDS - t0))
}
export -f one
NAMES=${*:-$(cd tests && ls *.js | sed 's/\.js$//' | grep -vE '^(load|lab|eye)$')}
printf '%s\n' $NAMES | xargs -P "${JOBS:-$(getconf _NPROCESSORS_ONLN 2>/dev/null || echo 4)}" -I{} bash -c 'one {}'
for t in $NAMES; do grep -E -A1 '^  (NO|OPEN) ' "$DIR/$t.txt" 2>/dev/null | grep -v '^--$' | cut -c1-260 | sed "s/^/[$t]/"; [ -f "$DIR/$t.bad" ] && ! grep -q '^  NO ' "$DIR/$t.txt" 2>/dev/null && tail -5 "$DIR/$t.txt" 2>/dev/null | cut -c1-260 | sed "s/^/[$t]  /"; done
n=$(ls "$DIR"/*.bad 2>/dev/null | wc -l); [ "$n" -eq 0 ] && echo "all of it is fine ($((SECONDS - t0)) s)" || { echo "$n of $(echo $NAMES | wc -w) are not fine ($((SECONDS - t0)) s)"; exit 1; }
