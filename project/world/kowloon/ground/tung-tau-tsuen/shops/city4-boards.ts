import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { aged } from '../../../../../materials/oxidation'
import { tag } from '../../../../../../engine/tag'
import { box, light, random, rod } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/canvas-map'
import { tier } from '../../../../../../engine/quality'
import { weatherBoard } from '../../../../../components/signs/shop-board'

// The wall of name boards at the corner of the city's road front, copied from public/references/study-5.jpg, the
// wider and sharper view of the corner in public/references/city4.jpg. Every box below is in study-5's own pixels
// (1000 x 667). The place along the road is invented: the wall stands east of the boards of road-u01-boards.ts.
// Words marked read are legible in the photo. All other wording, and every small line that is only a smudge there,
// is invented in the same trades (doctors, dentists, eating houses). Street lamps and awnings in the photo are not
// boards and are not copied here.
//
// The photo looks along the street, so its left (east) end is farther off and drawn smaller. Pixels to a metre
// grow evenly from left to right, which undoes most of that and sets the wall between x 8.8 and 17.15.
// The photographed wall is far longer than that stretch. So that the boards keep the size of their neighbours on the
// road (road-u01-boards.ts), each is drawn larger than the fit alone would make it, the rows are opened upward, and
// boards that would then cover each other more than in the photo are eased apart. Heights are therefore not measured.
const east = 17.15, west = 8.8, atLeft = 94, grow = .056
const larger = 1.75, taller = 2.1
const scaleAt = (px: number) => atLeft + grow * px
const worldX = (px: number) => east - Math.log(scaleAt(px) / atLeft) / grow
const baseRow = 548, baseHeight = 2.35 // the lowest boards in the photo, and their height above the pavement
const paper = '#ece6d6', white = '#d3d1cc', cream = '#d9c692', black = '#1b1714', red = '#9e281f', gold = '#c99a3c'
const night = '#1e1a19', blue = '#4c6aa6', iron = '#38332c'
// LXGW WenKai TC Medium (SIL Open Font License, public/fonts/signs-brush-OFL.txt), cut to the characters in use.
// Run tools/signs/cut_shop_font.py if the wording changes.
const brush = '"SignBrushShop", "SignBrushEstate", KaiTi, "Microsoft JhengHei", serif'

// A run of characters: text, ink, then left, top, right and bottom as parts of the board. A tall run reads downward.
type Run = [string, string, number, number, number, number]
type Kind = 'tiles' | 'cola' | 'arrow' | 'lattice' | 'pole' | 'eye' | 'blank'
type Board = { box: [number, number, number, number], text: Run[], ground?: string, edge?: string, kind?: Kind, read?: boolean, at?: [number, number] }

// Rows from the top, each with its share of the height.
const rows = (...lines: [string, string, number?][]): Run[] => {
  const total = lines.reduce((sum, l) => sum + (l[2] ?? 1), 0)
  let at = 0
  return lines.map(([text, ink, share = 1]) => [text, ink, .04, .06 + .88 * at / total, .96, .06 + .88 * (at += share) / total] as Run)
}
const all = (text: string, ink: string): Run[] => [[text, ink, .06, .04, .94, .96]]

// Listed from the back of the stack to the front: a later board hangs in front of the ones it overlaps.
const boards: Board[] = [
  // The upper boards at the west end of the photo.
  { box: [765, 64, 824, 95], text: rows(['\u4e2d\u897f\u8a3a\u6240', red, 2], ['\u6771\u982d\u6751\u905332\u865f\u4e09\u6a13', black]), read: true },
  { box: [798, 141, 844, 355], ground: night, edge: gold, text: all('\u8b5a\u6a39\u69ae\u7259\u79d1', gold), at: [10.42, 7.14] },
  { box: [741, 152, 781, 358], kind: 'tiles', text: all('\u897f\u91ab\u9673\u6f22\u826f', black), read: true, at: [11.22, 6.95] },
  { box: [773, 240, 860, 281], text: rows(['\u9ec3\u9d6c\u98db\u91ab\u751f', black]) },
  { box: [794, 266, 868, 313], text: rows(['\u5bcc\u58eb\u7259\u79d1', black], ['\u80e1\u6e58\u5a66\u79d1', black]), at: [9.52, 5.98] },
  { box: [832, 306, 905, 330], text: rows(['\u5609\u9e97\u7259\u79d1', black]), read: true, at: [9.98, 5.54] },
  { box: [811, 181, 927, 243], text: rows(['\u79d1\u5c08\u819a\u76ae\u83ef\u5ef7\u5f35', red, 1.7], ['\u5373\u9a57\u96fb\u91dd\u5168\u5167\u5c3f', red], ['\u77e5\u5b55\u7642\u7078\u79d1\u5152\u6bd2', red], ['35\u865f\u4e8c\u6a13', red, .8]), read: true },
  { box: [812, 258, 990, 303], edge: black, text: [['\u838a\u5929\u9e97\u7259\u79d1', black, .04, .08, .97, .94], ['\u6c55', black, .38, .1, .43, .3], ['\u9472', black, .6, .1, .65, .3]], read: true },
  { box: [904, 303, 976, 341], kind: 'blank', text: [['\u9472', '#5a5046', .76, .18, .92, .62]], read: true },
  { box: [843, 329, 913, 363], ground: '#9aa0a6', kind: 'eye', text: [['\u5149\u660e\u8a3a\u6240', '#3c2622', .08, .06, .92, .5], ['\u5c08\u696d\u773c\u79d1\u914d\u93e1\u9a57\u5149', black, .24, .56, .94, .72], ['35\u865f\u4e09\u6a13', black, .32, .76, .72, .94]], read: true },
  { box: [787, 363, 862, 393], text: rows(['\u9673\u5be7\u8a3a\u6240', black, 2], ['\u5167\u79d1\u5152\u79d1\u5916\u79d1\u5a66\u79d1', black, .8], ['\u98a8\u6fd5\u8dcc\u6253\u76ae\u819a\u5404\u75c7\u5c08\u7406', black, .8], ['\u61c9\u8a3a\u6642\u9593\u4e0a\u5348\u4e5d\u6642\u81f3\u4e0b\u5348\u516b\u6642', black, .7]) },
  { box: [836, 405, 866, 446], text: all('\u5f35', black), read: true },
  { box: [937, 424, 998, 438], text: rows(['\u6771\u65b9\u85e5\u623f\u53c3\u8338', black]) },
  { box: [964, 439, 1000, 475], ground: white, text: [['\u7f85\u69ae', black, .1, .16, .9, .56], ['\u4e2d\u91ab\u5168\u79d1', black, .08, .64, .92, .76], ['\u4e8c\u6a13\u61c9\u8a3a', black, .08, .8, .92, .92]] },
  { box: [874, 439, 963, 473], edge: '#9a7a40', text: rows(['\u79d1\u5c08\u5589\u9f3b\u8033\u819a\u76ae\u83ef\u6bd3\u4f0d', black, 1.6], ['\u5167\u79d1\u5152\u79d1\u5916\u79d1', black], ['35\u865f\u4e8c\u6a13', black]) },
  { box: [879, 380, 948, 414], edge: paper, text: [['\u5bcc\u58eb\u7259\u79d1', black, .03, .06, .76, .48], ['\u80e1\u6e58\u5a66\u79d1', black, .03, .52, .76, .94], ['\u8a3a\u6240', black, .78, .12, .97, .4], ['\u4e09\u6a13', black, .78, .6, .97, .88]], read: true },
  { box: [888, 476, 998, 489], ground: white, text: [['\u5bcc\u58eb\u7259\u79d1', black, .03, .08, .43, .92], ['|', black, .43, .1, .46, .9], ['\u80e1\u6e58\u5a66\u79d1', black, .46, .08, .86, .92], ['\u4e09\u6a13', black, .87, .15, .98, .85]], read: true },
  { box: [760, 451, 783, 475], text: rows(['\u4e2d\u91ab', black], ['\u5168\u79d1', black]) },
  // The middle of the photo.
  { box: [623, 196, 652, 320], kind: 'tiles', text: all('\u5927\u773e\u8a3a\u6240', black), read: true },
  { box: [718, 318, 740, 345], ground: '#b5b0a2', text: rows(['\u8208\u767c', '#5a2a22']) },
  { box: [617, 355, 697, 373], text: rows(['\u738b\u660e\u660c\u7259\u79d1', black]) },
  { box: [697, 352, 760, 388], ground: white, text: [['\u4e2d\u5c71\u91ab\u5b78\u9662\u7562\u696d\u5167\u5916\u5168\u79d1', black, .04, .06, .96, .2], ['\u806f\u5408\u8a3a\u6240\u61c9\u8a3a\u6642\u9593', black, .04, .24, .96, .38], ['\u4e2d\u897f\u91ab', black, .06, .58, .46, .86], ['\u8a31\u6b63', black, .48, .44, .96, .94]] },
  { box: [673, 374, 704, 408], ground: blue, edge: white, text: rows(['\u5929\u540e', red]) },
  { box: [617, 373, 670, 408], ground: blue, edge: white, text: rows(['\u5361\u901a', red, 2], ['\u73a9\u5177\u6587\u5177\u516c\u53f8', paper]) },
  { box: [604, 361, 615, 408], kind: 'pole', text: [] },
  { box: [601, 320, 694, 359], text: [['\u6e2f\u4e5d\u5d87\u6c5f\u798f\u5229\u6703\u4e5d\u9f8d\u5206\u6703', red, .03, .04, .97, .24], ['\u6703\u54e1\u8a3a\u7642\u6240', red, .12, .25, .72, .45], ['\u8a31\u5929\u52f3', red, .16, .48, .66, .95], ['\u897f\u91ab', red, .02, .5, .11, .94], ['\u4e3b\u6301', red, .69, .5, .77, .92], ['\u5167\u5916\u5168\u79d1', red, .79, .3, .87, .94], ['\u5152\u79d1\u5a66\u79d1', red, .89, .26, .97, .94]], read: true },
  { box: [706, 380, 785, 418], ground: '#8c1f17', text: [['\u65b0\u8208\u98ef\u5e97', '#e0b13c', .04, .06, .96, .52], ['\u8857\u574a\u5c0f\u83dc\u6f6e\u5dde\u6253\u51b7', '#e0b13c', .08, .56, .92, .74], ['\u71d2\u5473\u6d77\u9bae\u664f\u665d\u98ef', '#e0b13c', .08, .78, .92, .96]], read: true },
  // The black and gold board hangs in front of the red eating house's, as in the photo.
  { box: [762, 401, 845, 451], ground: night, edge: '#b9b6ae', text: [['\u79d1\u7259\u6e90\u5fb7', gold, .05, .14, .95, .66], ['32\u865f3\u6a13', gold, .46, .7, .86, .92]], read: true },
  { box: [694, 443, 785, 470], ground: white, text: rows(['\u99ac\u6176\u8f1d\u7259\u79d1', black]), read: true },
  { box: [643, 416, 694, 440], ground: '#bdbbb4', text: [['\u674e\u660e', black, .08, .12, .66, .9], ['\u91ab\u52d9\u6240', black, .7, .08, .94, .92]] },
  { box: [520, 280, 549, 397], ground: '#c8964a', edge: '#6d4a20', text: all('\u8b5a\u6a39\u8f1d\u7259\u79d1', black), read: true },
  { box: [553, 281, 578, 412], kind: 'tiles', text: all('\u7f8e\u65af\u9472\u7259\u5ba4', black), read: true },
  { box: [514, 434, 593, 457], ground: '#d6cbb4', text: rows(['\u5f35\u6c0f\u4e2d\u91ab\u8dcc\u6253\u91ab\u52d9\u6240', '#5a2a20'], ['33\u865f\u4e09\u6a13', '#7a3a20']) },
  { box: [565, 433, 636, 445], ground: white, text: rows(['\u738b\u5049\u6b0a\u9472\u7259\u5ba4', black]), read: true },
  { box: [500, 406, 564, 427], edge: black, text: all('\u7f8e\u65af\u9472\u7259', black), read: true },
  { box: [565, 398, 637, 430], ground: cream, text: [['\u7259', black, .28, .03, .44, .36], ['\u738b\u5049\u6b0a', black, .06, .34, .94, .96]], read: true },
  { box: [534, 463, 575, 488], ground: cream, edge: '#8a6a30', text: [['\u65b0\u5be7\u8a3a\u6240', red, .16, .06, .84, .28], ['\u897f\u91ab', red, .04, .34, .15, .82], ['\u674e\u96c4\u5c71', black, .2, .34, .92, .76], ['32\u865f\u4e09\u6a13', red, .3, .8, .76, .96]] },
  { box: [580, 476, 603, 487], ground: white, text: rows(['\u5167\u5916\u5168\u79d1\u91ab\u52d9', black], ['\u5152\u79d1\u76ae\u819a\u82b1\u67f3', black]) },
  { box: [576, 498, 610, 512], ground: white, text: rows(['\u4e2d\u91ab\u8dcc\u6253', black]) },
  // The dentists' and doctors' boards left of the middle.
  { box: [427, 295, 519, 326], text: [['\u6771\u982d\u6751\u9053\u4e8c\u5341\u516d\u865f\u4e8c\u6a13', black, .3, .03, .97, .22], ['\u897f\u91ab\u9673\u6770\u751f', black, .03, .25, .97, .96]], read: true },
  { box: [361, 310, 392, 433], kind: 'lattice', text: all('\u9e97\u83ef\u9472\u7259\u79d1', black) },
  { box: [383, 331, 400, 440], kind: 'tiles', text: all('\u9ec3\u666f\u5fd7\u7259\u91ab', red), read: true },
  { box: [407, 354, 423, 445], kind: 'tiles', text: all('\u9ec3\u666f\u5fd7\u7259', red), read: true },
  { box: [444, 331, 461, 408], kind: 'tiles', text: all('\u5b6b\u4ef0\u5149\u7259\u79d1', black), read: true },
  { box: [477, 332, 497, 409], edge: black, text: [['\u897f\u91ab\u9673\u6770\u751f', red, .1, .03, .9, .84], ['\u4e8c\u6a13\u4e09\u865f', black, .06, .87, .94, .96]], read: true },
  { box: [400, 426, 436, 459], kind: 'arrow', text: [['\u9472\u7259\u88dc\u7259', paper, .48, .16, .82, .36], ['\u7121\u75db\u812b\u7259', paper, .48, .41, .93, .61], ['\u4e09\u6a13\u61c9\u8a3a', paper, .5, .66, .8, .8]] },
  { box: [439, 426, 492, 462], text: [['\u6e2f\u83ef\u91ab\u52d9\u6240', red, .05, .03, .95, .27], ['\u6881\u6d3b\u9f8d', black, .28, .29, .74, .5], ['\u5289\u60e0\u83ef', black, .28, .52, .74, .73], ['\u897f\u91ab', black, .06, .4, .24, .62], ['\u99d0\u8a3a', black, .76, .4, .94, .62], ['\u5167\u5916\u5152\u5a66\u76ae\u819a\u82b1\u67f3\u5404\u79d1', black, .05, .77, .95, .86], ['\u61c9\u8a3a\u6642\u9593\u7531\u4e0a\u5348\u5341\u6642\u8d77', black, .05, .88, .95, .97]], read: true },
  { box: [424, 466, 445, 481], text: rows(['\u6e2f\u83ef', red]) },
  { box: [444, 470, 519, 492], edge: black, text: rows(['\u5b6b\u4ef0\u5149\u9472\u7259', red]), read: true },
  { box: [347, 480, 394, 505], text: rows(['\u9e97\u65af\u7259\u5ba4', black, 1.5], ['\u9d3b\u8303\u8b7d\u91ab\u7259', black]), read: true },
  { box: [348, 505, 409, 521], text: rows(['\u897f\u7259\u5916\u79d1\u6613\u5bb6\u90a8', black]) },
  { box: [469, 497, 488, 509], ground: '#d8c2b4', text: rows(['\u8acb\u4e0a\u4e8c\u6a13', red]) },
  { box: [449, 508, 502, 521], text: [['\u91ab\u5e2b', black, .02, .15, .2, .85], ['\u5b6b\u6d3b\u9f8d', black, .24, .06, .98, .94]] },
  { box: [450, 521, 501, 533], text: [['\u7259\u79d1', red, .02, .15, .2, .85], ['\u5289\u60e0\u83ef', red, .24, .06, .98, .94]] },
  { box: [508, 508, 534, 523], ground: white, text: rows(['\u897f\u91ab\u5f35\u96c4\u660c', black], ['\u4e8c\u6a13\u61c9\u8a3a', black]) },
  // The east end of the photo.
  { box: [126, 350, 142, 392], text: all('\u570b\u969b\u8a3a\u6240', black), read: true },
  { box: [0, 429, 9, 463], text: all('\u9673\u97d3', red) },
  { box: [40, 435, 79, 455], text: rows(['\u76ae\u7259\u91ab\u52d9\u6240', black]) },
  { box: [330, 435, 362, 468], ground: '#b8ac9c', text: rows(['\u4ec1\u548c\u85e5\u884c', red]) },
  { box: [313, 433, 340, 468], ground: '#c4a89a', text: rows(['\u767c\u8a18\u884c', red]) },
  { box: [320, 376, 339, 386], ground: '#b89a78', text: rows(['\u91d1\u9f8d', red]) },
  { box: [9, 475, 39, 493], ground: '#9a9284', text: rows(['\u53c3\u8338\u884c', '#6e6252']) },
  { box: [145, 401, 179, 429], text: rows(['\u5ee3\u5a66\u5a66\u75c5\u76ae', red, 1.5], ['\u674e\u6797\u83ef', black], ['\u82b1\u67f3\u8840\u6fd5\u6dcb\u75c7', red, .8], ['\u8dcc\u6253\u98a8\u6fd5\u9aa8\u75db', red, .8]) },
  { box: [179, 396, 227, 424], text: rows(['\u6148\u5b89\u8a3a\u6240', red, 2], ['\u5167\u5916\u5168\u79d1\u76ae\u819a\u5c08\u7406', black, .8], ['\u5152\u79d1\u5a66\u79d1\u82b1\u67f3\u6dcb\u75c7', black, .8], ['\u4e8c\u6a13\u524d\u5ea7\u61c9\u8a3a', black, .8]), read: true },
  { box: [228, 391, 249, 426], text: [['\u75c5\u7fe6', black, .1, .3, .46, .96], ['\u738b\u5f17', black, .54, .3, .9, .96], ['\u8dcc\u6253\u9aa8\u79d1', black, .2, .03, .36, .28], ['\u4e2d\u91ab\u5e2b', black, .62, .05, .78, .28]] },
  { box: [159, 443, 177, 464], text: rows(['\u842c\u570b', red, 1.6], ['\u7259\u79d1\u91ab\u52d9\u6240', black], ['\u9472\u7259\u812b\u7259', black]) },
  { box: [177, 442, 208, 459], text: rows(['\u5289\u745e\u83ef\u7259', black, 2], ['\u4e8c\u6a13\u56db\u865f\u61c9\u8a3a', black]) },
  { box: [160, 465, 207, 477], text: rows(['\u4e2d\u897f\u8a3a\u6240\u76ae\u819a', black]) },
  { box: [207, 435, 229, 479], text: [['\u9673\u946b', black, .08, .06, .46, .6], ['\u6797\u5929\u4efb', black, .54, .06, .92, .62], ['\u8a3a\u6240', black, .56, .64, .88, .88], ['\u4e8c\u6a13\u524d\u5ea7', black, .08, .9, .92, .98]], read: true },
  { box: [298, 457, 312, 468], text: rows(['\u8a3a\u6240', red]) },
  { box: [253, 457, 299, 480], text: [['SHING TAK TRADING CO.', '#2c3a6a', .04, .1, .96, .36], ['\u76db\u5fb7\u8cbf\u6613\u516c\u53f8', red, .06, .4, .94, .74], ['\u4e8c\u6a13', black, .42, .78, .58, .95]], read: true },
  { box: [279, 473, 326, 492], kind: 'arrow', ground: paper, text: [['\u9673\u7403\u76ae', red, .1, .08, .72, .54], ['\u96fb\u8a71834405', blue, .12, .6, .76, .9]] },
  { box: [165, 481, 195, 508], text: [['\u540c\u5b89', red, .06, .06, .94, .6], ['\u4e8c\u4eba\u75c5\u6a13', black, .1, .66, .9, .84]], read: true },
  { box: [195, 484, 228, 507], text: rows(['\u5927\u83ef\u85e5\u623f', black], ['\u5c08\u5bb6\u9472\u7259', black], ['\u8001\u5be6\u50f9\u5ec9\u7121\u75db', black]) },
  { box: [232, 484, 286, 518], text: [['\u82f1\u4ef2\u674e\u58eb\u535a', red, .05, .08, .95, .34], ['\u6240\u8a3a\u751f\u91ab', red, .08, .4, .92, .76], ['\u61c9\u8a3a\u6642\u9593\u4e0a\u5348\u4e5d\u6642\u8d77', black, .1, .82, .9, .94]], read: true },
  { box: [287, 507, 339, 519], text: rows(['\u6240\u7642\u91ab\u6c11\u5e73', black]), read: true },
  { box: [176, 511, 218, 524], text: rows(['\u79d1\u7259\u8212\u91d1', black]) },
  { box: [181, 534, 234, 547], text: rows(['\u548c\u76db\u8d85\u7d1a\u5e02\u5834', red]), read: true },
  { box: [73, 474, 123, 515], kind: 'cola', text: all('\u677e\u767c\u51b0\u5ba4', black), read: true },
  { box: [0, 504, 25, 525], text: rows(['\u9673\u6797\u862d', black, 1.6], ['\u7259\u79d1\u91ab\u751f', black], ['\u4e8c\u6a13\u61c9\u8a3a', black]) },
  { box: [0, 532, 18, 543], ground: '#c99a30', text: [['\u8dcc\u6253', black, .22, .02, .78, .3], ['\u978b\u76ae', red, .06, .3, .94, .96]] },
  { box: [138, 432, 157, 500], text: [['\u9127\u885b\u4eba', black, .12, .03, .88, .6], ['\u91ab', black, .08, .63, .46, .73], ['\u9580', black, .54, .63, .92, .73], ['\u5c08\u76ae', black, .2, .74, .8, .97]], read: true },
  { box: [135, 504, 164, 513], ground: '#cfbfb2', text: rows(['\u6e2f\u4e5d\u50d1\u5546\u6703', red]) },
  { box: [97, 523, 150, 552], text: [['\u9127\u885b\u4eba\u91ab\u751f', black, .03, .05, .95, .42], ['\u5167\u5916\u5a66\u5152\u79d1', black, .14, .47, .86, .66], ['\u82b1\u67f3\u8840\u6fd5\u76ae\u819a\u96dc\u75c7', black, .05, .72, .95, .92]], read: true },
  { box: [148, 523, 168, 538], text: rows(['\u99ac\u5c01', red]) },
  // By the doorway: too small to read in the photo.
  { box: [656, 477, 673, 491], ground: white, text: rows(['\u8a3a\u6240', black]) },
]

type Place = { x: number, y: number, w: number, h: number, layer: number }
const overlaps = (a: number, b: number) => {
  const p = boards[a].box, q = boards[b].box
  return q[0] < p[2] && q[2] > p[0] && q[1] < p[3] && q[3] > p[1]
}
// Each board's place on the road: from the photo, then eased until no pair covers more of each other than it does there.
function layout(): Place[] {
  const placed = boards.map(({ box: [l, t, r, b] }) => {
    const mid = (l + r) / 2, s = scaleAt(mid)
    return { x: worldX(mid), y: baseHeight + taller * (baseRow - (t + b) / 2) / s, w: larger * (r - l) / s, h: larger * (b - t) / s, layer: 0 }
  })
  const keep = (p: Place) => {
    p.x = Math.min(east - p.w / 2, Math.max(west + p.w / 2, p.x))
    p.y = Math.max(baseHeight - .05 + p.h / 2, p.y)
  }
  placed.forEach(keep)
  for (let turn = 0; turn < 200; turn++) for (let i = 0; i < boards.length; i++) for (let j = 0; j < i; j++) {
    const a = boards[i].box, b = boards[j].box, p = placed[i], q = placed[j]
    // Centre distances as parts of the two boards' half sizes added: under 1 on both axes means they overlap.
    const px = (a[0] + a[2] - b[0] - b[2]) / (a[2] - a[0] + b[2] - b[0]), py = (a[1] + a[3] - b[1] - b[3]) / (a[3] - a[1] + b[3] - b[1])
    const want = Math.min(1.03, Math.max(Math.abs(px), Math.abs(py)))
    const wide = (p.w + q.w) / 2, high = (p.h + q.h) / 2
    if (Math.max(Math.abs(p.x - q.x) / wide, Math.abs(p.y - q.y) / high) >= want) continue
    // Apart along the way they lie apart in the photo, or upward where the road's edges stop them going sideways.
    const share = q.w * q.h / (p.w * p.h + q.w * q.h)
    const across = Math.abs(px) > Math.abs(py) && turn < 90
    if (across) {
      const side = px < 0 ? 1 : -1, push = (want * wide - side * (p.x - q.x)) * .5
      p.x += side * push * share
      q.x -= side * push * (1 - share)
    } else {
      const side = py < 0 ? 1 : -1, push = (want * high - side * (p.y - q.y)) * .5
      p.y += side * push * share
      q.y -= side * push * (1 - share)
    }
    keep(p)
    keep(q)
  }
  // The few boards whose places among their neighbours matter are hung back where the photo has them after the rest
  // have been eased: the black and gold one behind the skin clinic's board, its first and last words showing above and
  // below, and the tall white one of squares beside it.
  boards.forEach((b, i) => { if (b.at) [placed[i].x, placed[i].y] = b.at })
  // It hangs in front of every earlier board it still overlaps.
  placed.forEach((p, i) => {
    p.layer = 1 + Math.max(-1, ...placed.slice(0, i).map(o => Math.abs(p.x - o.x) < (p.w + o.w) / 2 && Math.abs(p.y - o.y) < (p.h + o.h) / 2 ? o.layer : -1))
  })
  return placed
}

// Where each board sits in the one shared picture, packed in rows, tallest first.
function pack(detail: number, wide: number) {
  const size = (b: Board) => [Math.ceil((b.box[2] - b.box[0]) * detail), Math.ceil((b.box[3] - b.box[1]) * detail)]
  const order = boards.map((_, i) => i).sort((a, b) => size(boards[b])[1] - size(boards[a])[1])
  const slots: [number, number, number, number][] = []
  let x = 0, y = 0, row = 0
  for (const i of order) {
    const [w, h] = size(boards[i])
    if (x + w > wide) { x = 0; y += row + 4; row = 0 }
    slots[i] = [x, y, w, h]
    x += w + 4
    row = Math.max(row, h)
  }
  return { slots, high: y + row }
}

// One run of brush characters filling its box, across or down.
function letters(c: CanvasRenderingContext2D, text: string, ink: string, x: number, y: number, w: number, h: number) {
  const chars = Array.from(text), down = h > w * 1.2 && chars.length > 1
  const half = (ch: string) => ch.charCodeAt(0) < 128 ? .55 : 1
  const long = down ? chars.length : chars.reduce((sum, ch) => sum + half(ch), 0)
  const size = down ? Math.min(w * .96, h / long * .97) : Math.min(h * .96, w / long * .99)
  c.font = size + 'px ' + brush
  c.fillStyle = c.strokeStyle = ink
  c.lineWidth = size * .03
  c.lineJoin = 'round'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  let at = 0
  for (const ch of chars) {
    const step = down ? 1 : half(ch), mid = (at + step / 2) / long
    const cx = down ? x + w / 2 : x + mid * w, cy = down ? y + mid * h : y + h / 2
    c.strokeText(ch, cx, cy)
    c.fillText(ch, cx, cy)
    at += step
  }
}

// Outline of the pointed boards, as parts of the board.
const arrow = [[0, .06], [.72, 0], [1, .5], [.72, 1], [0, .94]]

function paint(c: CanvasRenderingContext2D, b: Board, w: number, h: number, seed: number) {
  const short = Math.min(w, h), ground = b.ground ?? (b.kind === 'arrow' ? blue : paper)
  c.fillStyle = ground
  c.fillRect(0, 0, w, h)
  const run = ([text, ink, l, t, right, bottom]: Run) => letters(c, text, ink, l * w, t * h, (right - l) * w, (bottom - t) * h)
  if (b.kind === 'tiles') {
    // One square to a character, each on its own sheet, with the dark frame showing between them.
    const [text, ink] = b.text[0], chars = Array.from(text), step = h / chars.length
    c.fillStyle = '#2b2622'
    c.fillRect(0, 0, w, h)
    chars.forEach((ch, j) => {
      c.fillStyle = ['#e2dccd', '#d8d2c2', '#e6e1d4', '#d2cdc0'][(seed + j * 3) % 4]
      c.fillRect(w * .05, j * step + step * .04, w * .9, step * .92)
      letters(c, ch, ink, w * .07, j * step + step * .07, w * .86, step * .86)
      // Rain collects at each sheet's lower edge. Keep chips and runs on that sheet.
      c.save()
      c.translate(w * .05, (j + .04) * step)
      c.scale(w * .9 / 180, step * .92 / 180)
      c.beginPath()
      c.rect(0, 0, 180, 180)
      c.clip()
      c.globalAlpha = .38 + .24 * random(seed * 997 + j * 313)()
      weatherBoard(c, 180, 180, { kind: 'enamel', seed: seed * 17 + j, frame: '' })
      c.restore()
    })
    return
  } else if (b.kind === 'cola') {
    // The red drinks sign with the cold-drink shop's name on the white strip below it.
    const band = h * .72
    c.fillStyle = '#b81b1c'
    c.fillRect(w * .04, h * .04, w * .92, band - h * .04)
    c.fillStyle = '#f1ece2'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '700 ' + band * .08 + 'px sans-serif'
    c.fillText('Enjoy', w / 2, band * .17)
    c.font = 'italic 700 ' + band * .34 + 'px "Brush Script MT", "Segoe Script", cursive'
    c.fillText('Coca-Cola', w / 2, band * .42, w * .84)
    c.beginPath()
    c.moveTo(w * .04, band * .84)
    c.bezierCurveTo(w * .34, band * .56, w * .58, band * 1.02, w * .96, band * .64)
    c.lineTo(w * .96, band * .74)
    c.bezierCurveTo(w * .6, band * 1.1, w * .36, band * .68, w * .04, band * .94)
    c.fill()
    letters(c, b.text[0][0], b.text[0][1], w * .08, band + h * .03, w * .84, h - band - h * .07)
  } else if (b.kind === 'lattice') {
    // Tall black lettering laid over a frame of white upright slats.
    c.fillStyle = '#211d1b'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#dcd8cc'
    for (let x = w * .08; x < w; x += w * .2) c.fillRect(x, h * .02, w * .085, h * .96)
    for (const y of [0, h - w * .08]) c.fillRect(0, y, w, w * .08)
    c.fillRect(0, 0, w * .06, h)
    c.fillRect(w * .94, 0, w * .06, h)
    const [text] = b.text[0], chars = Array.from(text), step = h * .94 / chars.length
    c.font = Math.min(w * .86, step) + 'px ' + brush
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    chars.forEach((ch, j) => {
      c.lineWidth = w * .09
      c.strokeStyle = '#e4e0d4'
      c.strokeText(ch, w / 2, h * .03 + (j + .5) * step)
      c.lineWidth = w * .03
      c.strokeStyle = c.fillStyle = black
      c.strokeText(ch, w / 2, h * .03 + (j + .5) * step)
      c.fillText(ch, w / 2, h * .03 + (j + .5) * step)
    })
  } else if (b.kind === 'pole') {
    c.fillStyle = '#e6e2d8'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#a3231c'
    for (let y = -w * 2; y < h + w * 2; y += w * .8) {
      c.beginPath()
      c.moveTo(0, y)
      c.lineTo(w, y + w * .8)
      c.lineTo(w, y + w * 1.2)
      c.lineTo(0, y + w * .4)
      c.fill()
    }
    c.fillRect(0, 0, w, h * .1)
    c.fillRect(0, h * .9, w, h * .1)
  } else if (b.kind === 'arrow' && !b.ground) {
    // The false-teeth emblem: a red gum crescent set with teeth, and the word for tooth inside it.
    const R = Math.min(h * .34, w * .2), cx = R * 1.2, cy = h * .5
    c.fillStyle = '#e8e3d6'
    c.beginPath()
    c.arc(cx, cy, R * 1.12, 0, 6.3)
    c.fill()
    c.strokeStyle = '#a3261e'
    c.lineWidth = R * .34
    c.beginPath()
    c.arc(cx, cy, R * .82, -1.2, 2.3)
    c.stroke()
    c.fillStyle = '#f3efe2'
    for (let a = -1.1; a < 2.3; a += .28) {
      c.beginPath()
      c.ellipse(cx + Math.cos(a) * R * .8, cy + Math.sin(a) * R * .8, R * .09, R * .07, a, 0, 6.3)
      c.fill()
    }
    letters(c, '\u7259', red, cx - R * .7, cy - R * .5, R, R)
    b.text.forEach(run)
  } else b.text.forEach(run)
  if (b.kind === 'eye') {
    c.strokeStyle = c.fillStyle = black
    c.lineWidth = h * .025
    const x = w * .14, y = h * .66, rx = w * .08, ry = h * .09
    c.beginPath()
    c.moveTo(x - rx, y)
    c.quadraticCurveTo(x, y - ry * 1.6, x + rx, y)
    c.quadraticCurveTo(x, y + ry * 1.6, x - rx, y)
    c.stroke()
    c.beginPath()
    c.arc(x, y, ry * .55, 0, 6.3)
    c.fill()
  }
  // A painted border, then what years at the kerb leave on it.
  if (!b.kind || b.kind === 'eye' || b.kind === 'blank') {
    c.strokeStyle = b.edge ?? '#4a423a'
    c.lineWidth = Math.max(2, short * (b.edge ? .07 : .035))
    const i = c.lineWidth / 2 + short * .015
    c.strokeRect(i, i, w - 2 * i, h - 2 * i)
  }
  // Weather is drawn at one grain for every board: about 224 units along its longer side.
  const unit = 224 / Math.max(w, h)
  c.save()
  c.scale(1 / unit, 1 / unit)
  weatherBoard(c, w * unit, h * unit, { kind: (['tin', 'enamel', 'tin', 'plank'] as const)[seed % 4], seed, frame: '' })
  c.restore()
  // The oldest boards have faded in the sun.
  if (b.kind === 'blank') { c.fillStyle = '#ddd5c4b8'; c.fillRect(0, 0, w, h) }
}

// One continuous folded edge. The bevel grows out of both contours, so allow for it
// inside the original footprint. In metres, the back is at 24 mm and the lip at 35 mm.
function foldedRim(w: number, h: number, rim: number, x: number, y: number) {
  const bend = .0015
  const corners = (inset: number) => {
    const a = w / 2 - inset, b = h / 2 - inset
    return [new T.Vector2(-a, -b), new T.Vector2(-a, b), new T.Vector2(a, b), new T.Vector2(a, -b)]
  }
  const shape = new T.Shape(corners(bend))
  shape.holes.push(new T.Path(corners(rim - bend).reverse()))
  const frame = new T.ExtrudeGeometry(shape, {
    depth: .011 - 2 * bend, bevelThickness: bend, bevelSize: bend, bevelSegments: 1,
  })
  frame.translate(0, 0, .024 + bend)
  const uv = frame.attributes.uv
  for (let j = 0; j < uv.count; j++) uv.setXY(j, (x + uv.getX(j)) / .9, (y + uv.getY(j)) / .9)
  return frame
}

// True where the photographed boards hang, so the invented shop boards give way to them.
export const city4Covers = (x: number) => x > west - .4 && x < east + .4

// wallAt gives the wall's face (z) at a place along the road.
export function city4Boards(g: T.Group, wallAt: (x: number) => number | null) {
  const detail = tier === 'high' ? 6 : 3, wide = 2048
  const { slots, high } = pack(detail, wide)
  const map = canvasMap(wide, high, c => {
    c.fillStyle = '#2b2622'
    c.fillRect(0, 0, wide, high)
    boards.forEach((b, i) => {
      const [x, y, w, h] = slots[i]
      c.save()
      c.translate(x, y)
      c.beginPath()
      c.rect(0, 0, w, h)
      c.clip()
      paint(c, b, w, h, i + 5)
      c.restore()
    })
  })
  // No lamp of the road reaches this end, so the paint returns more of the daylight than plain paint would.
  const face = new T.MeshStandardMaterial({ map, roughness: .6, metalness: .08 })
  face.color.setScalar(1.65)
  // After dark the wall catches a lamp of its own, as the boards further west do. It goes out by day.
  light(g, [(west + east) / 2, 4.6, -3.7], '#f3c9a6', 14, 9)

  // Shallow fixing heads sit over the four rust runs in weatherBoard's 180-unit tile.
  const head = new T.SphereGeometry(1, 8, 4)
  const placed = layout()
  const near = (i: number, j: number) => Math.abs(placed[i].x - placed[j].x) < (placed[i].w + placed[j].w) / 2 && Math.abs(placed[i].y - placed[j].y) < (placed[i].h + placed[j].h) / 2
  const depth = (i: number) => -1.7 - placed[i].layer * .075 - (i % 5) * .004 // no two neighbours in one plane

  // Shop boards and awnings already up on this stretch, which the irons must miss.
  g.updateMatrixWorld(true)
  const standing = g.children.filter(o => /^road-(sign|awning)/.test(String(o.userData.doc ?? ''))).map(o => new T.Box3().setFromObject(o))
  // True if a point on a board's back has a free run to the wall: no earlier board, shop board or awning in the way.
  const clear = (i: number, x: number, y: number) => !standing.some(s => x > s.min.x - .03 && x < s.max.x + .03 && y > s.min.y - .03 && y < s.max.y + .03) && !placed.slice(0, i).some((o) => Math.abs(x - o.x) < o.w / 2 + .045 && Math.abs(y - o.y) < o.h / 2 + .055)

  // What the photograph shows on the wall behind (study5-front.ts, study5-upper.ts). An iron is fixed to the first of
  // it that its plate meets, so that none runs through a balcony or stops short of the render.
  const built = g.children.filter(o => o.name.startsWith('study5-') || String(o.userData.doc ?? '').startsWith('road-photo-'))
  const ray = new T.Raycaster(), ahead = new T.Vector3(0, 0, 1), from = new T.Vector3()
  const fixing = (px: number, py: number, z: number, wall: number) => {
    let at = Infinity
    for (const dx of [-.035, 0, .035]) for (const dy of [-.055, -.028, 0, .028, .055]) {
      ray.set(from.set(px + dx, py + dy, z), ahead)
      at = Math.min(at, ray.intersectObjects(built, true)[0]?.point.z ?? Infinity)
    }
    return at < wall + .08 ? at - .001 : wall
  }

  // Where each iron runs back to the wall, and each board's face, for whatever else is fitted behind them.
  const arms: [number, number][] = []
  boards.forEach((b, i) => {
    const { x, y, w, h } = placed[i], z = depth(i), rnd = random(i * 37 + 11)
    const sign = new T.Group()
    sign.name = 'road-city4-board-' + i
    const [sx, sy, sw, sh] = slots[i]
    const map2 = (geometry: T.BufferGeometry, at: (u: number, v: number) => [number, number]) => {
      const uv = geometry.attributes.uv
      for (let j = 0; j < uv.count; j++) {
        const [u, v] = at(uv.getX(j), uv.getY(j))
        uv.setXY(j, (sx + u * sw) / wide, 1 - (sy + (1 - v) * sh) / high)
      }
    }
    const front = (geometry: T.BufferGeometry, proud: number) => {
      const mesh = new T.Mesh(geometry, face)
      mesh.position.set(x, y, z - proud)
      mesh.rotation.y = Math.PI
      sign.add(mesh)
    }
    if (b.kind === 'pole') {
      // A barber's striped post: a lit drum between two caps.
      const drum = new T.CylinderGeometry(w / 2, w / 2, h * .84, 14, 1, true)
      map2(drum, (u, v) => [(u * 3) % 1, .08 + v * .84])
      const post = new T.Mesh(drum, face)
      post.position.set(x, y, z)
      sign.add(post)
      for (const s of [-1, 1]) {
        box(sign, [x, y + s * h * .45, z], [w * 1.25, h * .06, w * 1.25], '#7c241c')
        box(sign, [x, y + s * h * .49, z], [w * .7, h * .025, w * .7], iron)
      }
    } else if (b.kind === 'arrow') {
      // The photo's left is the world's east, so the point drawn at the right of the picture points west.
      const shape = new T.Shape(arrow.map(([u, v]) => new T.Vector2((u - .5) * w, (.5 - v) * h)))
      const geometry = new T.ShapeGeometry(shape)
      const uv = geometry.attributes.uv
      for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) / w + .5, uv.getY(j) / h + .5)
      map2(geometry, (u, v) => [u, v])
      front(geometry, .023)
      const body = new T.ExtrudeGeometry(shape, { depth: .036, bevelEnabled: false })
      const back = new T.Mesh(body, new T.MeshLambertMaterial({ color: iron }))
      back.position.set(x, y, z + .018)
      back.rotation.y = Math.PI
      sign.add(back)
    } else {
      const rim = Math.min(.022, Math.max(.008, Math.min(w, h) * .04))
      const trim = b.edge === gold ? '#9a7630' : b.kind === 'tiles' || b.kind === 'lattice' ? iron
        : ['#4a433a', '#6a4a34', '#8a867c', '#3c3833'][i % 4]
      const metal = aged(trim)
      const geometry = new T.PlaneGeometry(w, h)
      if (b.kind === 'tiles') {
        // Keep the full backing as the first mesh: right-signs uses it to place the adjoining irons.
        const backing = new T.Mesh(geometry, metal)
        backing.position.set(x, y, z - .023)
        backing.rotation.y = Math.PI
        sign.add(backing)

        // Inferred folded sheets, just clear of the backing and inside the lip.
        const count = Array.from(b.text[0][0]).length, pitch = h / count
        const width = w - 2 * Math.max(w * .05, rim + .002)
        const margin = Math.max(pitch * .04, rim + .002)
        for (let row = 0; row < count; row++) {
          const height = pitch - 2 * margin
          const panel = new RoundedBoxGeometry(width, height, .008, 1, .002)
          const { position, uv } = panel.attributes
          // Project the lettering round the eased edges without sampling the dark gutter.
          for (let k = 0; k < uv.count; k++) {
            uv.setXY(k, .5 + position.getX(k) / width, .5 + position.getY(k) / height)
          }
          map2(panel, (u, v) => [.055 + .89 * u, 1 - (row + .955 - .91 * v) / count])
          panel.translate(0, h / 2 - (row + .5) * pitch, 0)
          front(panel, .028)
          const radius = Math.min(.005, width * .021, height * .02)
          for (const side of [-1, 1]) for (const end of [-1, 1]) {
            const pin = new T.Mesh(head, metal)
            const px = x + side * width * .45 * .9 / .89
            const py = y + h / 2 - (row + .5) * pitch + end * height * (.5 - 8 / 180) * .92 / .91
            pin.scale.set(radius, radius, .0012)
            pin.position.set(px, py, z - .0336)
            sign.add(pin)
          }
        }
      } else {
        map2(geometry, (u, v) => [u, v])
        front(geometry, .023)
      }
      box(sign, [x, y, z], [w - .006, h - .006, .042], aged('#55504a'))
      const frame = new T.Mesh(foldedRim(w, h, rim, x, y), metal)
      frame.position.set(x, y, z)
      frame.rotation.y = Math.PI
      sign.add(frame)
    }
    // Upright boards of squares hang in an iron frame a little wider than themselves, as in the photo.
    if (b.kind === 'tiles' || b.kind === 'lattice') {
      const fx = w / 2 + .028, top = y + h / 2 + .045, foot = y - h / 2 - .035
      for (const s of [-1, 1]) rod(sign, [x + s * fx, foot, z], [x + s * fx, top, z], .008, iron, 6)
      for (const fy of [foot, top]) rod(sign, [x - fx, fy, z], [x + fx, fy, z], .008, iron, 6)
      for (const s of [-1, 1]) box(sign, [x + s * w * .3, y + h / 2 + .022, z], [.012, .045, .006], iron)
    }

    // Irons. Where the wall is in sight behind the board, two arms run back to a plate on it. Where other boards
    // fill the way, the board is strapped to the frontmost of them instead.
    const places: [number, number][] = []
    for (const v of [.36, .2, -.05, -.3, .48, -.46]) for (const u of [-.36, .36, -.18, .18, 0, -.46, .46]) {
      const px = x + u * w, py = y + v * h
      if (places.length < 2 && clear(i, px, py) && (!places.length || Math.abs(places[0][0] - px) > w * .3 || Math.abs(places[0][1] - py) > h * .4)) places.push([px, py])
    }
    for (const [px, py] of places) {
      const flat = wallAt(px)
      if (flat == null) continue
      const wall = fixing(px, py, z, flat)
      rod(sign, [px, py, z + .02], [px, py, wall], .011, iron, 5)
      arms.push([px, py])
      box(sign, [px, py, wall - .006], [.07, .11, .012], iron)
      // A tie runs up from the arm to the wall on the longer irons.
      const top = py + .55
      const open = !standing.some(s => px > s.min.x - .03 && px < s.max.x + .03 && top > s.min.y && py < s.max.y)
        && !placed.slice(0, i).some(o => Math.abs(px - o.x) < o.w / 2 + .045 && top > o.y - o.h / 2 && py < o.y + o.h / 2)
      if (open && rnd() < .5) {
        const up = py + .28 + rnd() * .25
        rod(sign, [px, py, z + .09], [px, up, fixing(px, up, z, flat)], .004, iron, 4)
      }
    }
    if (places.length < 2) {
      const behind = placed.map((o, j) => j).filter(j => j < i && near(i, j)).sort((a, c) => placed[c].layer - placed[a].layer)
      // With nothing behind it and no clear run, one arm still holds it, from whichever point misses the shop boards.
      if (!places.length && !behind.length) {
        const free = [0, -.46, .46, -.25, .25].flatMap(u => [.46, -.46, .2].map(v => [x + u * w, y + v * h])).find(([px, py]) => !standing.some(s => px > s.min.x - .03 && px < s.max.x + .03 && py > s.min.y - .03 && py < s.max.y + .03))
        // Where the shop board below or behind covers every point, a hanger rises over it and the arm runs from there.
        let [px, py] = free ?? [x, y + h / 2]
        if (!free) {
          while (!clear(i, px, py) && py < y + 3) py += .05
          rod(sign, [px, y + h / 2, z], [px, py, z], .009, iron, 5)
        }
        const end = wallAt(px), wall = end == null ? null : fixing(px, py, z, end)
        if (wall != null) { rod(sign, [px, py, z + (free ? .02 : 0)], [px, py, wall], .011, iron, 5); arms.push([px, py]) }
      }
      for (const j of behind.slice(0, 2 - places.length)) {
        const o = placed[j]
        const px = (Math.max(x - w / 2, o.x - o.w / 2) + Math.min(x + w / 2, o.x + o.w / 2)) / 2
        const py = (Math.max(y - h / 2, o.y - o.h / 2) + Math.min(y + h / 2, o.y + o.h / 2)) / 2
        box(sign, [px, py, (z + .021 + depth(j) - .021) / 2], [.03, .018, depth(j) - z - .03], iron)
      }
    }
    g.add(tag(sign, 'road-sign-city4'))
  })
  return { arms, boards: placed.map((p, i) => ({ ...p, z: depth(i) })), cola: boards.findIndex(b => b.kind === 'cola') }
}

// The place on the road of a box measured on the photo, before any easing: for the things that are not boards.
export function city4Place([l, t, r, b]: [number, number, number, number]) {
  const s = scaleAt((l + r) / 2), high = (py: number) => baseHeight + taller * (baseRow - py) / s
  return { west: worldX(r), east: worldX(l), low: high(b), high: high(t) }
}
