# Request and import Hong Kong photographs

Use the existing research queue when a builder lacks evidence. Search for
the component and the feature in question. Target 1989, accepting verified
capture years from 1987 through 1992. Record unsupported details as inferred.

## Ask and claim

Run from the repository root. Replace SCENE with the actual scene ID.

    python tools/workflow/scene.py research find "projecting sign brace"
    python tools/workflow/scene.py research request SCENE "sign brace" "How does the sign attach to a concrete wall?"
    python tools/workflow/scene.py research pending SCENE

Find returns catalog matches and a web search link. Open the relevant
records and verify the year before relying on them. If the gap remains,
submit one request per distinct question. Keep the returned task ID with
the object. Repeated identical requests preserve existing claims and status.
Research workers use their usual research run and lease. Claim the returned
task ID. Finish with source and asset IDs or record the blocker and next lead.

## Search and inspect

1. Search by object and neighbourhood in English and Traditional Chinese.
   Try Sham Shui Po, Mong Kok, Yau Ma Tei, Sheung Wan, To Kwa Wan and Kowloon City.
   Check [Hong Kong Memory](https://www.hkmemory.hk/en/collections-hkplaces-about.html),
   [HKU old stores](https://lib.hku.hk/files/general/research/guides/oldstores_photo_all.pdf),
   [Gwulo](https://gwulo.com/) and [Commons](https://commons.wikimedia.org/).
2. Open the original. Check capture date separately from publication or scan
   date. Record the author, location, source, license and permitted uses.
   Keep uncertain or restricted material as links in task notes. Check
   alternate scans, crops and mirrors visually before importing.
3. For cleared sources, save the image and a private JSON manifest together
   under .local. Inspect each crop in original pixel coordinates, left and
   top inclusive, right and bottom exclusive. Keep credit on derivatives.
   Use site for Walled City originals and period for comparisons. Verify
   location separately before using any site image as primary evidence.

Example manifest with placeholder filename, hash and crop coordinates

    [{
      "file": "photo.jpg", "sha256": "REPLACE_WITH_LOWERCASE_FILE_HASH",
      "source": "https://commons.wikimedia.org/wiki/File:Nathan_Road_in_Hong_Kong_in_1987.jpg",
      "year": 1987, "location": "Nathan Road, Hong Kong", "kind": "period",
      "creator": "Jan Kranendonk", "license": "CC BY-SA 4.0", "acquired": "2026-12-29",
      "caption": "Projecting signs along Nathan Road",
      "reviewed": true, "rights": "library-and-crops",
      "crops": [{"box": [315, 0, 790, 1100], "caption": "Yellow projecting sign"}]
    }]

## Register and verify

Use Pillow and the configured scene login. Preview first. Review the results
before importing. Check source rights yourself. The flags record your review.

    python tools/workflow/scene.py research preview .local/photos.json
    python tools/workflow/scene.py research import .local/photos.json
    python tools/workflow/scene.py research find "yellow projecting sign"

Import registers up to 20 originals per batch in the shared library. It
reuses matching file hashes, links crops to the original and stores captions
and provenance. It leaves scene saturation and scores untouched. Apply the
[indexing workflow](_workflow_shared_indexing.md). To limit work to the
returned assets, pass comma-separated IDs to vision-claim and separate
arguments to drain. Repeat claims in batches of up to 12.

    python tools/workflow/scene.py index SCENE vision-claim codex 12 ID1,ID2
    python tools/workflow/scene.py index SCENE vision-save TOKEN -
    python tools/workflow/scene.py index SCENE drain ID1 ID2

Check search results and report any pending models. Record which part of
the original each crop answers. Follow [secondary weights](visual-references.md)
for new cutout baselines. Do not count multiple crops as independent sources.
