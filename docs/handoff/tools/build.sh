#!/bin/bash
# build.sh <name> [home url]: a snapshot of wave12/go in publish/<name> (for tests) and publish/<name>-site (what goes online: no notes, no tools, no test players)
set -e; P=/tmp/claude-0/s/781754106773/scratchpad/publish; R=/tmp/claude-0/s/781754106773/scratchpad/wave12/go; V=$P/$1; S=$P/$1-site; [ -e "$V" ] && { echo "$1 is there already"; exit 1; }; mkdir "$V" "$S"
cd $R; cp -r index.html css assets src tools tests docs README.md "$V/"; cd "$V"; for f in $(find src -name '*.js'); do node --check "$f"; done
cp -r index.html css assets src "$S/"; cd "$S"; find . -name '*.md' -delete; rm -f src/rules/bots.js src/rules/pilot.js
python3 -I - "$S" "$2" <<'PY'
import re,os,sys
S,home=sys.argv[1],sys.argv[2] if len(sys.argv)>2 else ''; os.chdir(S); s=open('index.html').read(); gone=[]
def f(m):
    if os.path.exists(m.group(1)): return m.group(0)
    gone.append(m.group(1)); return ''
s=re.sub(r'<script (?:defer|type="text/late") src="([^"]+)"></script>\n',f,s); s=s.replace('<!-- players made of nothing but rules, for the tools -->\n','')
if home:
    k='<script defer src="src/core/util.js"></script>'; assert s.count(k)==1; s=s.replace(k,"<script>window.BT = { HOME: '"+home+"' };</script>\n"+k)
open('index.html','w').write(s); print('tags dropped:',gone)
have=set(re.findall(r'src="(src/[^"]+)"',s)); on=set(os.path.relpath(os.path.join(d,n)) for d,_,F in os.walk('src') for n in F if n.endswith('.js')); print('files nobody asks for:',sorted(on-have)); print('asked for and missing:',sorted(have-on))
bad=[p for p in on if re.search(r'claude\b(?!\.ai)|codex|anthropic|/tmp/|/home/user|gmail|@[a-z]+\.com|opus',open(p,errors='replace').read(),re.I)]; print('private or tool names in:',bad)
PY
find . -type f | wc -l; du -sh . | cut -f1
