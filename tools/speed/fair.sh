# fair.sh VIEW DPR "who" name=root name=root ...   every game alone in its own browser, there and back again; the better of both
V=$1; D=$2; W=$3; shift 3; T=$(mktemp -d); A="$@"; B=$(echo "$@" | tr ' ' '\n' | tac | tr '\n' ' '); n=0; for x in $A $B; do n=$((n+1)); ROOT=${x#*=} timeout 300 node one.mjs $V $D "$W" > $T/$n-${x%%=*}.json; done
python3 - "$T" $A <<'P'
import sys,json,glob
T=sys.argv[1]; N=[a.split('=')[0] for a in sys.argv[2:]]; R={}
for n in N:
    for f in glob.glob(T+'/*-'+n+'.json'):
        for w,v in json.loads(open(f).read().strip().split('\n')[-1]).items(): R.setdefault(w,{}).setdefault(n,[]).append(v)
import math; tot={n:[] for n in N}
for w,d in R.items():
    b=min(d[N[0]]); print(w.ljust(17),'  '.join('%s %5.1f x%.2f (%s)'%(n,min(d[n]),min(d[n])/b,'/'.join('%.0f'%q for q in d[n])) for n in N)); [tot[n].append(min(d[n])/b) for n in N]
print('all'.ljust(17),'  '.join('%s x%.2f'%(n,math.exp(sum(map(math.log,tot[n]))/len(tot[n]))) for n in N))
P
