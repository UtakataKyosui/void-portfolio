# 2027 New Year commemorative seal (御朱印風)

The portrait card depicts the original handle 泡沫 in brush-like pressure strokes, with 令和九年 元旦 and three original vermilion seals representing 謹賀新年, 丁未 and 京水, with a bold red frame and a distressed large central seal behind the brushwork. It is a digital keepsake, not an official goshuin from a shrine or temple.

## Stroke attribution

- KanjiVG, Ulrich Apel, CC BY-SA 3.0: https://kanjivg.tagaini.net/ and https://creativecommons.org/licenses/by-sa/3.0/.
- Original data: https://github.com/KanjiVG/kanjivg/blob/master/kanji/06ce1.svg (泡) and https://github.com/KanjiVG/kanjivg/blob/master/kanji/06cab.svg (沫). The 16 stroke centerlines have been adapted into pressure-varying filled brush outlines. The completed commemorative SVG and embedded brush artwork are distributed under CC BY-SA 3.0; unrelated project software and assets retain their original licenses.
- The visitor's browser runs the stroke animation, then stamps all three seals. The downloadable SVG is finished art; PNG conversion is local and requires no upload or external service. Reduced motion displays the completed design immediately.

## Traditional goshuin composition research (2026-12-31)

A goshuin is primarily a record of worship, not a souvenir stamp. 神社本庁 traces it to receipts for offered copies of sutras: https://www.jinjahoncho.or.jp/omairi/goshuin/ . 浅草神社 explains the combination of seal impressions and black-ink names/dates, and displays actual examples: https://asakusajinja.jp/goshuin/ . 乙津寺 identifies central, upper-right and lower-left seals and inscriptions: https://osshinji.com/service/redstamp/ . 越前市観光協会's guide describes the frequent central name-over-seal arrangement: https://echizen-tourism.jp/uploads/%E3%83%91%E3%83%B3%E3%83%95%E3%83%AC%E3%83%83%E3%83%88/%E8%B6%8A%E5%89%8D%E5%9B%BD%E5%BA%9C_%E5%BE%A1%E6%9C%B1%E5%8D%B0%E5%B7%A1%E3%82%8A%E3%83%91%E3%83%B3%E3%83%952024.pdf .

The visual references use white paper with discrete red seal impressions and black script over them, not a red border or solid red card. The new original commemorative design uses a circular central seal, rectangular upper-right seal, square lower-left seal and black writing over all three. All red seal groups precede the black ink group in SVG and the animation presses the three seals before writing. Actual stamp order varies by issuing temple or shrine; this is a design choice based on the examples, not a claim that all goshuin follow one procedure. No actual shrine or temple seal has been copied. Earlier visual variants are retained as separate files for existing links.

## Wave ornament and brush typeface revision

The red portion is now an original oval ornament with repeating seigaiha arcs and bubbles, without red characters, with a bold black 泡沫 over it. The entire ornament is pressed before any black ink is written. Rather than polygonal approximations of brush strokes, the black shapes are authentic Yuji Boku glyph outlines, from the calligrapher Yuji Kataoka / Kinuta Font Factory project (https://github.com/Kinutafontfactory/Yuji, SIL OFL 1.1). Source font SHA-256: 94fda16384f3bdac24376a000c57e99abfa314961bd89ef27badfb7410322003 from https://raw.githubusercontent.com/google/fonts/main/ofl/yujiboku/YujiBoku-Regular.ttf. Only the two rendered glyph outlines are used; no font download is needed at runtime. The 16 guide paths were manually fitted to the glyph contours; raster comparison measured 99.95% coverage before the tiny remaining mask pixels complete. The finished SVG matches the preview; the earlier variations remain available at their own asset URLs.

## Floral kimono-inspired revision

Preserved the bold Yuji Boku outlines and the oval wave-and-bubble seal. Added original stylized five-petal plum blossoms on curved branches, diagonal shippō (overlapping circular) and asanoha-inspired geometric textile sections, all in the same vermilion ink and ivory negative space. This is a kimono-pattern-inspired illustration, not a reproduction of any textile, existing crest, or shrine's seal. The exact finished artwork was visually reviewed as an exported PNG before deployment; animation order and 16 brush guides are unchanged.

## Date placement

At the user's request, the previous left-side date and lower-right 京水 inscription were replaced by a single vertical 令和九年一月一日 at the lower right. The decorative crest and calligraphic 泡沫 are unchanged. The public SVG and PNG export use exactly the same date as the animated artwork.

## Interactive virtual goshuinchō

The site now offers a blank right-hand page in an opened digital goshuin book. An explicit button or page press lowers the carved wooden stamp, reveals the red floral wave pattern upon contact, then writes the sixteen black brush strokes and the date. The finished impression is retained in sessionStorage and restored on reload. Visitors can replay, and the PNG/SVG download becomes available after receiving the seal. This is a creative commemorative gift, not an actual shrine-issued goshuin. Reduced motion instantly places the finished impression after user activation. The sunrise caption was spaced farther from its illustration, with responsive layout checks.

## Stroke isolation

To prevent broad reveal masks from exposing future strokes at intersections, each of the 16 reveal traces is additionally clipped to a hand-fitted stroke corridor in the actual Yuji Boku glyph outline. The second character's horizontal strokes deliberately exclude the not-yet-written vertical stroke. A partial raster render of only the first five strokes of 沫 was reviewed and confirms that the vertical stem is not rendered ahead of its own stroke. The finished typeface remains unchanged.
