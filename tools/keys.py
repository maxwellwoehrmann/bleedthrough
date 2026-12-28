"""TIC TAC GO: cuts the letters out of eleven faces that the important words are lettered in (BT.Type.KEYS in src/gfx/type.js, R.WORDS.glossary has the words).

     python tools/keys.py FOLDER assets/fonts        needs fonttools and brotli. FOLDER has the npm packages @fontsource/<name>, one folder each

   Only the letters those words are made of are kept, a few kilobytes each. They go by other names here (Key...), their licences are in assets/fonts/keys-LICENSES.txt."""
import sys, glob, re
from fontTools import subset
from fontTools.ttLib import TTFont

FACES = {
    'ink': ('rubik-wet-paint', 'INK ink'), 'press': ('ultra', 'PRESS'), 'hold': ('black-ops-one', "HOLDs' holding Holding"), 'go': ('league-spartan', "GO!s'"), 'soak': ('dynapuff', 'fully soaked dampens squares Soak Damp Fully'),
    'line': ('shantell-sans', 'line lines Line Lines'), 'extra': ('permanent-marker', "extra X's Extra"), 'theirs': ('rammetto-one', "three O's Three"), 'candy': ('cherry-bomb-one', 'candy Candy'), 'hearts': ('chewy', 'heart hearts Heart Hearts'), 'lit': ('tilt-neon', 'lit light lights Lit Light Lights'),
}
if __name__ == '__main__':
    src, out = sys.argv[1].rstrip('/'), sys.argv[2].rstrip('/'); said = []
    for key, (name, text) in FACES.items():
        L = [p for p in glob.glob(f'{src}/{name}/package/files/{name}-latin-*-normal.woff2') if '-latin-ext' not in p]; best = max(L, key=lambda p: int(re.search(r'-(\d+)-normal', p).group(1))); f = TTFont(best); o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern']; o.name_IDs = []; o.notdef_outline = False; o.hinting = False
        s = subset.Subsetter(o); s.populate(text=text + '\u2019 '); s.subset(f); f['name'].names = []; f['name'].setName('Key' + key.capitalize(), 1, 3, 1, 0x409); f['name'].setName('Regular', 2, 3, 1, 0x409); f.flavor = 'woff2'; f.save(f'{out}/key-{key}.woff2'); lic = glob.glob(f'{src}/{name}/package/LICENSE*')[0]; said.append(f'==== key-{key}.woff2 is cut out of {name} ====\n' + open(lic, encoding='utf-8').read())
    open(f'{out}/keys-LICENSES.txt', 'w', encoding='utf-8').write('\n\n'.join(said)); print(len(FACES), 'faces')
