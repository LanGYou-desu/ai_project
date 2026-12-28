"""Build the archive's pixel text from the licensed zh_hans 12px proportional WOFF2.
Source: TakWolf/fusion-pixel-font 2026.11.10. Requires fonttools[woff].
Run with the upstream file, or with the checked-in full font for an updated UI subset.
"""
import hashlib
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen

root=Path(__file__).resolve().parents[1]
public=root/'public'
folder=public/'assets/coast'
source=folder/'fusion-full.woff2'
if hashlib.sha256(source.read_bytes()).hexdigest()!='36af87a9bfee40173d7eff551558f02258a98304b1ec74dab4773e9931682fc7':
    raise ValueError('Unexpected upstream font')
font=TTFont(source,recalcTimestamp=False)
# Pixel symbols used by the site but not encoded in the upstream font.
icons={
    '✓':['........#','.......##','......##.','.....##..','#...##...','##.##....','.###.....','..#......'],
    '✕':['##.....##','###...###','.###.###.','..#####..','...###...','..#####..','.###.###.','###...###','##.....##'],
    '✦':['....#....','....#....','...###...','..#####..','#########','..#####..','...###...','....#....','....#....'],
    '✳':['....#....','.#..#..#.','..#.#.#..','...###...','#########','...###...','..#.#.#..','.#..#..#.','....#....'],
    '✿':['...###...','...###...','##.###.##','####.####','###...###','.###.###.','..#####..','.###.###.','.##...##.'],
    '⌁':['..##.....','.####...#','##..##.##','#....###.','......#..']
}
for char,rows in icons.items():
    name='pixel'+str(ord(char))
    pen=TTGlyphPen(None)
    for j,row in enumerate(rows):
        for i,p in enumerate(row):
            if p!='#': continue
            x,y=100*(1+i),100*(8-j-(9-len(rows))//2)
            pen.moveTo((x,y));pen.lineTo((x,y+100));pen.lineTo((x+100,y+100));pen.lineTo((x+100,y));pen.closePath()
    font['glyf'][name]=pen.glyph()
    font['hmtx'][name]=(1100,100)
    font['vmtx'][name]=(1200,100)
    for t in font['cmap'].tables:
        if t.isUnicode() and t.format in (4,12): t.cmap[ord(char)]=name
files=[*public.glob('*.html'),*public.glob('js/*.js'),*public.glob('css/*.css'),
       *root.glob('lib/*.js'),root/'server.js',root/'data/projects.json']
chars={ord(c) for p in files for c in p.read_text('utf8') if c.isprintable()}
chars.update(range(32,127))
missing=chars-font.getBestCmap().keys()
if missing:raise ValueError(''.join(chr(i) for i in sorted(missing)))
sub=subset.Subsetter()
sub.populate(unicodes=chars)
sub.subset(font)
target=folder/'fusion-ui.woff2'
font.save(target)
assert chars<=TTFont(target).getBestCmap().keys()
print(len(chars),'UI characters,',target.stat().st_size,'bytes')
