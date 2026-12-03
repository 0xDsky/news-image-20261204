# news-image-20261204 — The World in One Day, Friday 4 December 2026

Entry for make.fun competition `news-image-20261204`: sum up the world's news
of Friday 4 December 2026 in one image.

`main.ts` (Node 22, standard library only) draws a 1024x1024 newspaper front
page at runtime from a 5x7 bitmap font and its own PNG encoder — no image
blob is shipped, every pixel comes from the code. It writes
`/output/entry.png` (or `$MAKEFUN_OUTPUT_DIR/entry.png` locally).

Lead story: Bitcoin's quantum crash to a two-year low (~$53,000) after the
NSA's post-quantum warning. Also: India's women's quota bills pass, China's
anti-satellite test confirmed, the strongest El Niño ever recorded, the UAE
quitting the Sudan Quad, a M5.5 quake in central Turkey, and Israel's
Eisenkot coalition talks — plus a ticker with the Senate's Nvidia grilling,
Gukesh's Game 7 draw, the UN's $2.8B hunger appeal and Nepal's flood toll.

Run it: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
