"""Build self-contained SVG logos from the transparent, approved artwork.

Requires: vtracer==1.0.0 cairosvg==2.9.1 fonttools, DejaVu fonts
The image model removes the backdrop; this script traces real SVG paths.
"""
from pathlib import Path
import xml.etree.ElementTree as ET
import vtracer
import cairosvg
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'design/logo-transparent-source.png'
OUT = ROOT / 'public/images'
config = vtracer.Config(mode='spline', filter_speckle=12, color_precision=6,
                       layer_difference=20, length_threshold=3.5,
                       path_precision=1, max_colors=96, simplify=.75, optimize=2)
vector = config.convert_bytes(SOURCE.read_bytes())
svg = ET.fromstring(vector)
ET.register_namespace('', 'http://www.w3.org/2000/svg')
paths = ''.join(ET.tostring(child, encoding='unicode') for child in svg)
def lettering(text, filename, tracking=0):
    font = TTFont('/usr/share/fonts/truetype/dejavu/' + filename)
    glyphs, cmap = font.getGlyphSet(), font.getBestCmap()
    pen, advance = SVGPathPen(glyphs), 0
    for char in text:
        name = cmap[ord(char)]
        glyphs[name].draw(TransformPen(pen, (1,0,0,1,advance,0)))
        advance += font['hmtx'][name][0] + tracking
    return pen.getCommands(), advance-tracking, font['head'].unitsPerEm

go, go_width, units = lettering('Go', 'DejaVuSerif-Bold.ttf')
travel, travel_width, _ = lettering('SilkTravel', 'DejaVuSerif-Bold.ttf')
agency, agency_width, sans_units = lettering('TOUR AGENCY', 'DejaVuSans-Bold.ttf',180)
anvar, anvar_width, _ = lettering('by Anvar', 'DejaVuSerif.ttf')
wordmark = (f'<g id="wordmark"><g transform="translate(125 48) scale({260/(go_width+travel_width)} {-54/units})">'
    f'<path d="{go}" fill="url(#go-gold)"/><path d="{travel}" transform="translate({go_width} 0)" fill="url(#silk-blue)"/></g>'
    f'<path d="{agency}" transform="translate(145 72) scale({220/agency_width} {-21/sans_units})" fill="#2c5083"/>'
    f'<path d="{anvar}" transform="translate(212 90) scale({86/anvar_width} {-17/units})" fill="#5e6062"/>'
    '<path d="M148 84H202M310 84H364" stroke="#e99a24" stroke-width="1.2"/></g>')
defs = (f'<defs><g id="artwork">{paths}</g>'
    '<linearGradient id="go-gold" x2="0" y2="1"><stop stop-color="#e85a05"/><stop offset="1" stop-color="#f4a500"/></linearGradient>'
    '<linearGradient id="silk-blue"><stop stop-color="#2b64aa"/><stop offset="1" stop-color="#203f59"/></linearGradient>'
    f'{wordmark}</defs>')
def write(name, viewbox, content, width, height):
    result = f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="{viewbox}" width="{width}" height="{height}" role="img" aria-labelledby="logo-title"><title id="logo-title">GoSilk Travel — Tour agency by Anvar</title>{defs}{content}</svg>'
    (OUT / name).write_text(result, encoding='utf8')
    return result

# One horizontal SVG image: the original emblem and lettering form one lockup.
horizontal = write('gosilk-logo.svg', '0 0 390 94',
    '<svg x="0" y="0" width="115" height="94" viewBox="240 145 765 600"><use xlink:href="#artwork"/></svg>'
    '<use xlink:href="#wordmark"/>', 390, 94)
stacked = write('gosilk-logo-stacked.svg', '0 0 800 900',
    '<svg x="20" y="0" width="760" height="610" viewBox="240 145 765 600"><use xlink:href="#artwork"/></svg>'
    '<svg x="10" y="620" width="780" height="270" viewBox="120 0 270 94"><use xlink:href="#wordmark"/></svg>', 800, 900)
icon = write('gosilk-icon.svg', '0 0 800 800',
    '<svg x="15" y="95" width="770" height="605" viewBox="240 145 765 600"><use xlink:href="#artwork"/></svg>', 800, 800)
(ROOT/'public/favicon.svg').write_text((OUT/'gosilk-icon.svg').read_text(), encoding='utf8')
cairosvg.svg2png(bytestring=horizontal.encode(), write_to=str(OUT/'gosilk-logo-preview.png'), output_width=1200, output_height=289)
cairosvg.svg2png(bytestring=icon.encode(), write_to=str(OUT/'gosilk-apple-icon.png'), output_width=180, output_height=180)
print({name: (OUT/name).stat().st_size for name in ['gosilk-logo.svg','gosilk-logo-stacked.svg','gosilk-icon.svg']})
