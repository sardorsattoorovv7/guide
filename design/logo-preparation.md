# GoSilk Travel logo assets

The original user-supplied logo remains in `public/images/gosilk-logo.png`.

The built-in image editing tool produced `logo-transparent-source.png` with a transparent background. VTracer 1.0.0 converted it to real SVG path geometry. This is a colour trace, so colours and small details are approximations of the illustration. No PNG is embedded in any SVG. The wordmark was rebuilt with DejaVu Serif/Sans glyph outlines for readable lettering. These are vector paths, so the browser needs no installed font. The horizontal logo is displayed by one HTML image per brand link; the favicon uses the emblem alone.

Published assets:

- `public/images/gosilk-logo.svg`: one horizontal logo for the site header and footer.
- `public/images/gosilk-logo-stacked.svg`: the original stacked arrangement.
- `public/images/gosilk-icon.svg` and `public/favicon.svg`: emblem on a transparent square.
- `public/images/gosilk-logo-preview.png`: transparent PNG for social previews.
- `public/images/gosilk-apple-icon.png`: 180-pixel transparent Apple icon.

Rebuild with Python 3, `vtracer==1.0.0` and `cairosvg==2.9.1`, fontTools and DejaVu fonts: `python scripts/build-brand-assets.py`. These packages are build tools only and are not browser dependencies.

Final prompt used in the built-in image editing tool:

> Use case: background-extraction. Asset type: GoSilk Travel original brand logo for a website. The supplied image is the edit target. Remove ONLY the pale white/off-white canvas/background outside the existing logo artwork and in the empty spaces around the lettering, creating a genuinely transparent alpha background. Preserve the existing design, silhouettes, colours, gold border, sunset, caravan, architecture and exact original lettering: "GoSilkTravel", "TOUR AGENCY", "by Anvar". Keep the letters' shapes, positions and spelling unchanged. Preserve bright white/yellow details inside the sun and illustrated scene; those belong to the artwork. Do not redesign, simplify, stylize, add a frame, add a second logo, add text or rearrange elements. Keep the same overall composition and clean, crisp edges with no pale rectangular background or white halo. Transparent output.
