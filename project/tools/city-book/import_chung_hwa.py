"""Index reviewed publisher samples. Originals and derived images stay in private storage."""
import argparse
from hashlib import sha256
from pathlib import Path
import subprocess
import tempfile

from PIL import Image, ImageChops

from import_book import encoder, publish, storage
import d1

PREFIX = "library/kowloon-chung-hwa/v1/"
ARTICLE = "https://www.chunghwabookstore.com/pages/%E5%9F%8E%E5%B8%82%E6%8B%BE%E9%81%BA"
ALSO = "https://www.chunghwabook.com.hk/blog/detail/id/404"
PDF = "https://www.chunghwabook.com.hk/upload/files/2026/07_09/8961d31fc1bbfcc1dbd8f8cb3e13d50a.pdf"
PDF_SHA = "36209bda2b02dae26f322377b9a04161aaaaa3310143c5a5d58c2626366eaf37"
PLAN = Path(__file__).resolve().parents[2]/"public/references/study-3.png"
# File hashes lock the notes to these copies. Album order may change.
SAMPLES = {
    "front": ("9deb83e2e280b5240d1fa07e09c44c6fa57e99f0dab4392fe646d4982ff9998e",
        "https://img.shoplineapp.com/media/image_clips/66a88eeab5fd9a000d56d7b5/original.png?1722322665"),
    "signs": ("b69edfeb78545f3acff7913cef71461a4e25cb49381082ecbf35ecee1c225c94",
        "https://img.shoplineapp.com/media/image_clips/66a88f6a7bd2400022e2a292/original.png?1722322794"),
    "yamen": ("d607c4287c0487c04267678db27638ddca70f665d1b9a34104c15c48d705a98e",
        "https://img.shoplineapp.com/media/image_clips/66a88f7f7422160019a85927/original.png?1722322815"),
    "plan": ("29c04e26b85d48528d0c62498af7e76c292c9e9404e8d2eff58edf7618a7134b",
        "https://img.shoplineapp.com/media/image_clips/66a88faaa8a1d0bcf917119d/original.png?1722322857"),
    "model": ("7670949714dfb5a1f29087d582a65447634573dfdb4aba4e8ff5fef87f70799c",
        "https://img.shoplineapp.com/media/image_clips/66a88fca5bed5b001961ef74/original.png?1722322889"),
    "cannons": ("11ae70e8e2a257b6ec4acd2f853190236ca59a171e5c6a855ba989fd8a42080f",
        "https://img.shoplineapp.com/media/image_clips/66a88ff04642d7cb825c77d6/original.png?1722322927"),
    "tin-hau": ("f0a2a4c9f1e1b3f1697533e1f7da8a8e27b4f09cfcc5edd43504193fb26213b6",
        "https://img.shoplineapp.com/media/image_clips/66a8901ff28a9e0013be5391/original.png?1722322974"),
    "dim-sum": ("137e0f509ba6fa00b028c607919eb22868d12709331b42f73bdc56cee0cc5960", None),
    "food-lane": ("28b5cf7d461f016f5223f084d27c65d6c57f80c987b5651de58acbb391242d4b", None),
    "tables": ("17e7163a394524cda802339817cad760be98655e3bf0ec87e044ed7c6ad1b598", None),
    "fuk-tak": ("0513e0406ff58ffc52639470a95b006cfb89102fe5f84b630779ab7abc80082b", None),
    "tin-hau-front": ("e65ad3335fb946a2541afd49b20c7b63a1d44f209e7674ef8097a721b579678d", None),
}

ARTICLE_KEYS = {
    "front": (1, "Long facade behind a fence and planted foreground. Compare balcony cages and exposed roof corners."),
    "signs": (3, "Street of projecting clinic signs, pedestrian rail, entrance and upper grilles. Check lettering individually."),
    "yamen": (4, "1990 view into the old people's centre from above. Roof ridges, courtyard, covered walk and windows."),
    "plan": (5, "Resident drawing credited to the Kowloon Walled City welfare association. Same pixels as study-3.png."),
    "model": (6, "Model and section based on the 1992 Japanese survey. Use for shape comparisons only."),
    "cannons": (7, "Two cannon barrels below wall mesh along Lung Chun Road. Check supports and surface at ground level."),
    "tin-hau": (8, "Tin Hau Temple doorway. Lettering, columns, threshold, pails, cleaning tools, light and altar."),
}
PAGES = {
    "dim-sum": (0,98,"Dim sum preparation table, crates and vertical ladder. Address unknown."),
    "food-lane": (1,98,"Food workshop alley. Grilles on the left, open counter and ledge on the right. Address unknown."),
    "tables": (2,98,"Work tables and tiled floor in a food workshop. Do not assume the same unit as the facing images."),
    "fuk-tak": (3,99,"Fuk Tak Temple open frontage, painted posts, lanterns and offset altar. Match Ho 114-2."),
    "tin-hau-front": (4,99,"Tin Hau Temple recessed door with lettered lintel, mouldings, narrow threshold and lit interior."),
}


def read_reviewed(path, expected):
    data = path.read_bytes()
    if sha256(data).hexdigest()!=expected:
        raise ValueError("Recheck the source for "+path.name)
    return data


def records(source, destination):
    """Use local, reviewed copies only. Do not fetch arbitrary files from a changed page."""
    pdf = source/"chung-hwa-preview.pdf"
    read_reviewed(pdf,PDF_SHA)
    for key,(n,title) in ARTICLE_KEYS.items():
        digest,link = SAMPLES[key]
        path = source/f"ch-{n}.img"
        read_reviewed(path,digest)
        meta = dict(source=ARTICLE,also=ALSO,url=link,credit="Chung Hwa Book Co., article by \u9673\u5929\u6b0a",
                    source_sha256=digest,kind="photograph",date="1990" if key=="yamen" else None)
        if key=="plan":
            with Image.open(path) as image, Image.open(PLAN) as original:
                if image.size!=original.size or ImageChops.difference(image.convert("RGB"),original.convert("RGB")).getbbox():
                    raise ValueError("Recheck resident drawing registration")
            meta.update(kind="plan comparison",match="lane-20261220/photo/05f5195930dfe2c4d71b4c19")
            path = None
        elif key=="model":
            meta.update(kind="model comparison")
        yield build_row(key,title,path,meta,destination)
    with tempfile.TemporaryDirectory() as tmp:
        base = Path(tmp)/"image"
        subprocess.run(["pdfimages","-f","10","-l","10","-j",str(pdf),str(base)],check=True)
        for key,(n,page,title) in PAGES.items():
            path = Path(tmp)/f"image-{n:03}.jpg"
            read_reviewed(path,SAMPLES[key][0])
            meta = dict(source=PDF+"#page=10",pdf_page=10,page=page,image=n,source_sha256=PDF_SHA,
                        credit="Chung Hwa Book Co., Kowloon Walled City book preview",kind="photograph",date=None)
            yield build_row(key,title,path,meta,destination)


def build_row(key,title,path,meta,destination):
    meta.update(title=title,usage="Private evidence only. No public image or automatic placement.")
    if path:
        target = destination/(key+(".jpg" if path.suffix==".jpg" else ".png"))
        target.parent.mkdir(parents=True,exist_ok=True)
        if target.exists():
            read_reviewed(target,SAMPLES[key][0])
        else:
            target.write_bytes(read_reviewed(path,SAMPLES[key][0]))
        with Image.open(target) as im:
            meta.update(sha256=SAMPLES[key][0],width=im.width,height=im.height)
            im.verify()
        path = target
    detail = "printed p. "+str(meta["page"]) if "page" in meta else "historic buildings article"
    return PREFIX+key, f"Kowloon Walled City / Chung Hwa / {detail} / {title}",path,title if path else None,meta


if __name__=="__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source",type=Path)
    parser.add_argument("--publish", action="store_true")
    args = parser.parse_args()
    rows = list(records(args.source,storage.HOME/"references/chung-hwa-v1"))
    print(len(rows),"records,",sum(bool(row[2]) for row in rows),"new views")
    if args.publish:
        model = encoder.Encoder()
        for attempt in range(5):
            try:
                publish(rows,model.encode,PREFIX)
                break
            except d1.Conflict:
                if attempt==4:
                    raise
        print("Verified",len(rows),"library rows")
