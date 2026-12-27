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

To rebuild, install PyMuPDF and the reference tools. Use the matching
private scan on the TX2 at
`/mnt/sda/kowloon-db/extras/references/city-of-darkness-1993.pdf`. Run
`python tools-project/city-book/import_book.py PATH_TO_PDF` to check the
scan locally. Add `--publish` to import the records, files and vectors with the
configured DINOv2 and Qwen models. Repeating the same import skips known
vectors. Changed records stop for review. Keep scans outside Git and dist.
