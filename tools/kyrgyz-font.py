# В Dela Gothic One нет букв Ө Ү Ң. Собираем их из контуров самого шрифта: О с перекладиной, прямая Y, Н с хвостом от Ц.
# python tools/kyrgyz-font.py  →  src/fonts/kiyiz-kg.woff2  (нужны fonttools и brotli; лицензия шрифта — src/fonts/OFL.txt)
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont

base = 'node_modules/@fontsource/dela-gothic-one/files/dela-gothic-one-%s-400-normal.woff2'
cyr, lat = TTFont(base % 'cyrillic'), TTFont(base % 'latin')

def draw(font, ch, pen, m=(1, 0, 0, 1, 0, 0)):
    gs = font.getGlyphSet(); rec = DecomposingRecordingPen(gs)
    g = gs[font.getBestCmap()[ord(ch)]]; g.draw(rec); rec.replay(TransformPen(pen, m)); return g.width

def rect(pen, x0, y0, x1, y1):  # обход по часовой, как у остальных контуров
    pen.moveTo((x0, y0)); pen.lineTo((x0, y1)); pen.lineTo((x1, y1)); pen.lineTo((x1, y0)); pen.closePath()

def barred(ch, box):
    p = TTGlyphPen(None); w = draw(cyr, ch, p); rect(p, *box); return p.glyph(), w
def straight(m):
    p = TTGlyphPen(None); w = draw(lat, 'Y', p, m); return p.glyph(), round(w * m[0])
def tailed(ch, box, w):
    p = TTGlyphPen(None); draw(cyr, ch, p); rect(p, *box); return p.glyph(), w

made = {
    'Ө': barred('О', (200, 312, 770, 425)), 'ө': barred('о', (150, 228, 586, 318)),
    'Ү': straight((1, 0, 0, 1, 0, 0)), 'ү': straight((0.8, 0, 0, 1.02, 0, -195)),
    'Ң': tailed('Н', (661, -195, 918, 202), 948), 'ң': tailed('н', (463, -195, 711, 182), 749),
}
names = {ch: 'kg%04X' % ord(ch) for ch in made}
fb = FontBuilder(1000, isTTF=True)
fb.setupGlyphOrder(['.notdef'] + list(names.values()))
fb.setupCharacterMap({ord(ch): n for ch, n in names.items()})
fb.setupGlyf({'.notdef': TTGlyphPen(None).glyph(), **{names[c]: g for c, (g, _) in made.items()}})
glyf = fb.font['glyf']
fb.setupHorizontalMetrics({'.notdef': (500, 0), **{names[c]: (w, glyf[names[c]].xMin) for c, (_, w) in made.items()}})
fb.setupHorizontalHeader(ascent=1160, descent=-288)
fb.setupNameTable({'familyName': 'Kiyiz KG', 'styleName': 'Regular', 'copyright': cyr['name'].getDebugName(0) or '', 'licenseDescription': 'SIL Open Font License 1.1'})
fb.setupOS2(sTypoAscender=1160, sTypoDescender=-288, usWinAscent=1160, usWinDescent=288)
fb.setupPost()
fb.font.flavor = 'woff2'; fb.save('src/fonts/kiyiz-kg.woff2')
print('готово', ', '.join(made))
