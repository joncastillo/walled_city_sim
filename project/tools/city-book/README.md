# City of Darkness reference index

Greg Girard and Ian Lambot, *City of Darkness: Life in Kowloon Walled City*
(Watermark, 1993). Captions and commentary by Charles Goddard. Interviews
by Emmy Lung. Anna Dalgliesh drew the map on pp. 214-215. See p. 216 for
historical credits. The book gives joint credit for colour photographs.

Use the private library prefix `library/city-1993/`. Search with the
[scene index](../../../tools/reference-search/README.md). For the stairs use
`049-P0-2`. For Tung Tau Tsuen Road use `172-P0`, `178-P0` and `179-P1`.
Topic 40 covers the estate agency and payment offices. The picture on
that page shows a water supplier. It does not establish an office layout.

Each image links to its source page, picture layer, crop, credit and topic.
Map numbers describe the topic. A nearby image may show a different place.
Some images span pages. Keep their separate panels and check the spread.
The notes are selective summaries. Check the original before assigning an
address, identifying a person or reading lettering.

Use the [photo and map review](../../docs/research/places.md) before
extracting a cutout. The immutable labels in views.txt reflect the first
pass. Look up the source suffix under `library/kowloon-views/v1/` for the
reviewed subject, restrictions and comparison images. For example,
039-P0-1 shows the public tap, 146-P2-2 shows a workshop birdcage and
199-P0 shows plants. No tank is identified in that view. Check both
numbered sheets and the corresponding `library/kowloon-markers/v1/`
record before treating a profile as a location.

To rebuild, install PyMuPDF and the reference tools. Use the matching
private scan on the TX2 at
`/mnt/sda/kowloon-db/extras/references/city-of-darkness-1993.pdf`. Run
`python tools/city-book/import_book.py PATH_TO_PDF` to check the
scan locally. Add `--publish` to import the records, files and vectors with the
configured DINOv2 and Qwen models. Repeating the same import skips known
vectors. Changed records stop for review. Keep scans outside Git and dist.

## Additional cutout sources

Use primary label search with the subject words below. The private library
holds 22 complete plates and 13 details from [Betty Ho's HKU study](https://tehne.com/library/ho-siu-fong-betty-redevelopment-kowloon-city-feasibility-study-hong-kong-1986).
IDs start with `library/ho-1986/` and use the PDF page number. Metadata gives
the printed page, figure, source digest and crop. A detail's parent is the
full plate. The PDF asset is linked by `document_asset` in the metadata of
`library/kowloon-studies/ho-1986`. Use the private research copy only.

| PDF page | What to check |
| --- | --- |
| 042-045, 047 | Facades, skyline, airport limits and boundary map. The limits are elevations above datum. |
| 050-051, 053 | Projections, roofs, light wells and blocked openings |
| 054-055 | Eight standpipes, containers and hoses. The map does not trace connections to individual homes. |
| 058-059 | Open drains, sewage pipes, overhead electrical cables and low water pipes |
| 067-068, 071-072, 075, 077, 079 | Services, trades, domestic catering kitchen, shop signs and waste |
| 112-114 | Existing Yamen, cannons, Tin Hau Temple and separate shrine. Exclude redevelopment proposals. |

Ho reports about 300 buildings averaging 11 storeys on printed pp. 35-37.
Do not assign that mean to a lot. Printed pp. 41-46 document water carriers,
piped household supply and multiple sewage routes. Confirm a specific
connection with a view or plan before drawing it as known.

To recheck this scan with PyMuPDF, run
`python project/tools/city-book/import_ho.py PATH_TO_PDF` from the repository
root. Add `--publish` for the private image and vector import.

## Chung Hwa comparisons

Use `library/kowloon-chung-hwa/v1/` in the private library. The
[publisher's article](https://www.chunghwabook.com.hk/blog/detail/id/404)
and [illustrated edition](https://www.chunghwabookstore.com/pages/%E5%9F%8E%E5%B8%82%E6%8B%BE%E9%81%BA)
give a second source for the resident drawing. The 850 by 672 RGB image
matches study-3.png exactly. The plan record links to the existing photo.
Use front, signs, yamen (dated 1990), cannons, tin-hau and model.
Use the later model as a comparison only. Check dates against photographs of the site.

The [preview on PDF page 10](https://www.chunghwabook.com.hk/upload/files/2026/07_09/8961d31fc1bbfcc1dbd8f8cb3e13d50a.pdf#page=10)
adds dim-sum, food-lane and tables from printed p. 98, and fuk-tak and
tin-hau-front from p. 99. Compare the lettering, posts and offset altar
with Ho 114-2. The roadside shrine is Fuk Tak. The enclosed doorway and
columns match Ho 114-1 at Tin Hau. Verify orientation separately.

Recheck with `python project/tools/city-book/import_chung_hwa.py SOURCE`.
Keep the preview as chung-hwa-preview.pdf and the article images as
ch-N.img using the numbered links in ARTICLE_KEYS and SAMPLES. Use
pdfimages from Poppler or MiKTeX. The importer checks the PDF and
each original image. Only --publish changes the private database.
Keep photographs and plates out of the build.

## Other studies

Under `library/kowloon-studies/`, `revisited-01` through `revisited-06`
are six [publisher samples](https://watermarkpublications.co.uk/books/city-of-darkness-revisited).
Use `revisited-04` for caged balconies. Keep these separate from the 1993 edition.
The following are citations only. They do not supply pixels for cutouts.

- [Sinn, 1987](https://hkjo.lib.hku.hk/archive/files/8c4660d80839be32cbc3eac632e3e6df.pdf) covers early history.
- [Lai and Chua](https://hub.hku.hk/bitstream/10722/245207/1/content.pdf) cite the 1972 multistorey study (HKRS 163-9-233 Part II) and 1975 height cases (HKRS 396). Check the original files and dates before assigning heights.
- [Lau, Lai and Ho](https://hub.hku.hk/bitstream/10722/259448/1/Content.pdf#page=4) reproduce flat plans in Fig. 1.
- [The 1997 Japanese guide](https://ndlsearch.ndl.go.jp/en/books/R100000002-I000002622642) credits the exploration team, Hitomi Terasawa and Hiroaki Kani. Search for `grand-panorama-whole` and the five separate panels for existing section studies.

<!-- tool directory -->

## Find a command

Register private book pages and details with stable links to their original plates.

- [import_book.py](import_book.py) Private City of Darkness index.
- [import_chung_hwa.py](import_chung_hwa.py) Index reviewed publisher samples.
- [import_ho.py](import_ho.py) Register selected existing-city plates from Betty Ho's 1986 HKU study.

[Browse the group and check its usage](../../../tools/index.html#folder=project/tools/city-book).
