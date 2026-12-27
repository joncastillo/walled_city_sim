# Shop artwork

Redrawn with Krea img2img on the local ComfyUI from crops of the reference photos. Where Krea could not spell Chinese or a long name, the lettering was first set in a system font at the photographed positions. The P28 sign and post use the brush shapes lifted from the photo by colour and outline (`lift` and `outline` jobs), so their strokes follow the hand lettering; no photo colour or pixel is kept. Crop boxes, prompts and strengths are in `tools-project/shop-view/art-jobs.json`; rebuild with `tools-project/shop-view/art.py`. Crops and photo pixels are not committed.

These are real brand marks, used for personal experimental work.

| File | What it shows | Photo |
| --- | --- | --- |
| kent-header.webp | Kent and Kent Lights cabinet header; Chinese lines set in a system font | P15 |
| pack-kent.webp | Kent pack | P15 |
| pack-kent-lights.webp | Kent Lights pack | P15 |
| pack-marlboro.webp | Marlboro pack | P15 |
| pack-marlboro-lights.webp | Marlboro Lights pack | P15 |
| pack-winston.webp | Winston pack | P15 |
| pack-winston-gold.webp | Winston pack, gold | P15 |
| pack-salem.webp | Salem menthol pack | P15 |
| pack-benson.webp | Benson and Hedges pack (read from colour and shape) | P15 |
| pack-lucky.webp | Lucky Strike pack (read from colour and shape) | P15 |
| pack-capstan.webp | Capstan pack | P15 |
| pepsi.webp | Pepsi plate on the freezer | P15 |
| mountain-cream.webp | Mountain Cream freezer name (script partly read) | P15 |
| tin-ovaltine.webp | Ovaltine tins | P15 |
| tin-maling.webp | Ma Ling tins (brand uncertain) | P15 |
| tin-sardine-yellow.webp | Yellow fish tins (brand unreadable) | P15 |
| tin-sardine-red.webp | Red fish tins (brand unreadable, no lettering) | P15 |
| tin-fruit.webp | Red fruit tins (brand unreadable, no lettering) | P15 |
| knorr.webp | Knorr Swiss chicken broth box; laid out with system fonts | P15 |
| butter-cookies.webp | Butter Cookies tin (maker unreadable) | P15 |
| laurier.webp | Laurier packets | P15 |
| roll-hearts.webp | Heart-printed paper rolls (no brand; pattern is almost all new) | P15 |
| doublemint.webp | Wrigley Doublemint gum | P15 |
| name-board.webp | Painted dentist name board; brush shapes lifted from the photo by threshold and repainted | P18 |
| coke.webp | Coca-Cola board | P39 |
| lucozade.webp | Lucozade carton | P39 |
| shekwan.webp | Shek Wan rice wine carton | P39 |
| saxo.webp | Saxo salt bags | P39 |
| oil.webp | Lion and Globe peanut oil (probable brand; system font layout) | P35 |
| sunkist.webp | Sunkist carton | P28 |
| yakult.webp | Yakult bottles | P28 |
| fruitnut.webp | Cadbury Fruit and Nut wrapper | P28 |
| xicheng-plate.webp | Street name plate on the packing alley wall; a flat guide drawn in a canvas until it is painted | city2 |
| xicheng-road.webp | Red road name brushed on the same wall; a flat guide until it is painted | city2 |
| cola-chest.webp | Coca-Cola (Chinese) on the chest | P28 |
| corner-goods.webp | 8 x 8 grid of package faces and a hanging header card for redsign-shelves.ts; a flat guide drawn by `tools-project/shop-view/corner-art.mjs` until it is painted, brands other than Sunkist are stand-ins | study-1 |
| tag-1.webp | Rice price slat (system font layout) | P39 |
| tag-2.webp | Rice price slat (system font layout) | P39 |
| tag-3.webp | Rice price slat (system font layout) | P39 |
| tag-4.webp | Rice price slat (system font layout) | P39 |
| sign-wall.webp | The shop board of the 杏香齋 store (Hang Heung Chai) and its address. A flat guide, not a Krea redraw: 香, 齋, 多, 城, 路, 十, 西 and 三 reuse the traced strokes, the rest is set in type. A P-H3-Image painting is requested. Do not rebuild it with art.py: the sign-wall job in art-jobs.json would overwrite it | study-1 (P28) |
| sign-post.webp | Earlier door post redraw; no longer drawn (redsign-post.ts letters the post) | P28 |
| scrawl.webp | Handwritten notes on the wall; only its dark strokes are used (tobacco-scrawl.ts) | P15 |

## Noodle workshop telephone

The rotary phone on the five ledgers uses the colour map embedded in
[`noodle-phone.glb`](../noodle2/noodle-phone.glb). The P183 hybrid study
scored 85.4/100. Its Blender dial, finger stop and cord retain the flour
painted from the photo. The unseen sides are inferred. Add the model after
the room's flour pass to preserve the dark sides and open finger holes.

[Export script](../../../../../tools-project/blender/noodle-phone.py)
uses scene asset `f5f58328725028c5bc129d76`. The base sits at 0.928 m in
both the study and the playable workshop. Check it from `?area=lane&start=accounts`.

The three `passage-` pictures are not Krea redraws. They are flat guides drawn by `tools-project/shop-view/passage-art.mjs`, waiting to be painted with H3-Image.

| File | What it shows | Photo |
| --- | --- | --- |
| passage-carton.webp | Face of the open carton (wording inferred: the photo's print is unreadable) | city2 |
| passage-yuan.webp | Red brushed characters under the stair (the second one is inferred) | city2 |
| passage-couplet.webp | Paper slip beside the door (wording inferred) | city2 |
