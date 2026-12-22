# Cloudflare and scene search

As of 2026-12-22, agents use the [local SQLite index](../tools/reference-search/README.md).
The [worker API](../docs/DATABASE_how_to_manage.txt) supports reports and
task coordination. Search still runs in the checkout.

| Service | Intended use | Verified status |
| --- | --- | --- |
| D1 | Scene records and asset links | Account read access checked. Scene data remains in SQLite. |
| R2 | Photos, cutouts and renders | Private bucket tested with a temporary file. Project images remain local. |
| Vectorize | Find similar cutouts | Temporary index tested and removed. |

## Cutout search trial

Of 279 cutout records, 206 had image embeddings. Some records share the
same crop, leaving 148 distinct indexed images. The other 73 records
had assets but lacked image embeddings.

We sent 768-dimensional DINOv2 vectors and temporary IDs to Vectorize.
The images stayed local. After all 148 vectors were indexed, we queried
with [pipes-1](../progress/data/studies/img/4f83c609fdf2932a.jpg).
Excluding the query itself, both cosine searches returned the same order.

| Cutout | Description | Local | Vectorize |
| --- | --- | ---: | ---: |
| pipes-2 | Pipes and cables | 0.7794 | 0.7794 |
| pipes-4 | Cable mass on hanger bars | 0.6703 | 0.6702 |
| pipes-3 | Pipes and cables | 0.6606 | 0.6606 |

These scores compare image features. Check the crop and source photo
before reusing a match. The regular search also includes photos and
object renders, so its rankings can differ.
