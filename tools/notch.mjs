/* TIC TAC GO: a glass with a notch, for every tool that opens the game in a browser (--notch). No browser on a desk has safe areas, so the ones of an iPhone are written into the page as it is handed out:
     upright   47 above, 34 below          on its side   47 left and right, 21 below
   notch(bytes, file, on) -> bytes */
const RULES = '<style>:root{--n-top:47px;--n-bottom:34px;--n-left:0px;--n-right:0px}@media (orientation:landscape){:root{--n-top:0px;--n-bottom:21px;--n-left:47px;--n-right:47px}}</style>';
export const notch = (b, file, on) => { if (!on || !/\.(html|css|js)$/.test(file)) return b; const s = String(b).replace(/env\(safe-area-inset-(top|bottom|left|right)(?:,\s*0px)?\)/g, 'var(--n-$1)'); return /\.html$/.test(file) ? s.replace(/<head>|<meta charset[^>]*>/i, (m) => m + RULES) : s; };
