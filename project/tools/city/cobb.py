"""Locate a roof in the private 1989 Jodi Cobb photograph. No image is distributed."""
import argparse
from hashlib import sha256
from pathlib import Path

from PIL import Image

from oblique import Camera
from review_index import check_sources, library

CREDIT = "Jodi Cobb / National Geographic Image Collection"
ARTICLE = "https://www.nationalgeographic.com/history/article/kowloon-walled-city-history"
CAPTION = "library/kwc-roofs/cobb-1989-natgeomedia-caption"
PHOTO = "library/kwc-roofs/cobb-1989-full"
DIGEST = "e8938db00c30878af177af816aba34c4a703a798227bd2dd6ca6bea331f8bd63"
SIZE = (2600,1737)
# Position of the calibrated preview. The transfer below was fit to 1,402
# matched points. A held-out median of 1.15 px measures copy alignment only.
PREVIEW = Camera(dict(id=CAPTION,size=(1050,664),pose=[
    .9365294286744866,.46901351805876385,.02535461789227366,
    3210.2566544779534,-67.69875966932945,-54.39262100108697,832.3274607053476]))
MATRIX = ((4.778926993139131,.0009564716184312248,21.60779297044286),
          (-.00012742132726084598,4.785622667827605,26.45473371734684),
          (-5.903131862601465e-8,1.0917436196085053e-6,1))


class Native:
    source = PHOTO

    @staticmethod
    def project(uv,pd):
        x,y = PREVIEW.project(uv,pd)
        u,v,w = (a*x*538/1050+b*y*538/1050+c for a,b,c in MATRIX)
        return u/w,v/w


def publish(source):
    """Use the original private file only. Check the linked date before indexing."""
    lib = library()
    import d1
    check_sources([CAPTION])
    content = source.read_bytes()
    if sha256(content).hexdigest()!=DIGEST:
        raise ValueError("Recheck the registration of this file")
    with Image.open(source) as im:
        if im.size!=SIZE:
            raise ValueError("Use the registered frame")
        im.verify()
    destination = lib.storage.HOME/"references/kwc-roofs/cobb-1989-full.jpg"
    destination.parent.mkdir(exist_ok=True,parents=True)
    if not destination.exists():
        with destination.open("xb") as file:
            file.write(content)
    title = ("Oblique view of Kowloon Walled City from the southwest, 1989. "
             "Compare the stepped roof decks, enclosures, tanks and aerials. "
             "Overlapping silhouettes can hide the supporting roof.")
    meta = dict(title=title,credit=CREDIT,source=ARTICLE,date="1989",caption=CAPTION,
                sha256=DIGEST,width=SIZE[0],height=SIZE[1],kind="photograph",
                usage="Private evidence only. No public image or automatic placement.")
    row = (PHOTO,"Kowloon Walled City / "+CREDIT+" / 1989 southwest aerial",destination,title,meta)
    encode = lib.encoder.Encoder().encode
    for attempt in range(5):
        try:
            lib.publish([row],encode,PHOTO)
            return
        except d1.Conflict:
            if attempt==4:
                raise


if __name__=="__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--publish",required=True,type=Path,metavar="ORIGINAL")
    publish(parser.parse_args().publish)
    print("Verified",PHOTO)
