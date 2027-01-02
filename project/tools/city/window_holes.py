"""Find the dark window panes in the painted facades and save them as holes.

Curtains, lit rooms, air conditioners and washing stay. Needs opencv. Run again
only when a facade painting changes.
"""
from pathlib import Path

FACADES = Path(__file__).resolve().parents[2]/"materials/facades"
# Window grid as a share of the painting: first corner, step and size.
FIRST, STEP, SIZE = (.0147,.0263), (.25,.12516), (.2126,.0663)


def openings(picture):
    import cv2
    import numpy as np

    high,wide = picture.shape[:2]
    grey = cv2.medianBlur(cv2.cvtColor(picture,cv2.COLOR_BGR2GRAY),9)
    holes = np.zeros((high,wide),np.uint8)
    for row in range(7):
        for column in range(4):
            x,y = (FIRST[0]+column*STEP[0])*wide,(FIRST[1]+row*STEP[1])*high
            w,h = SIZE[0]*wide,SIZE[1]*high
            for pane in range(4):
                a,b = int(x+(pane+.10)*w/4),int(x+(pane+.90)*w/4)
                t,u = int(y+.09*h),int(y+.93*h)
                dark = (grey[t:u,a:b] < 88).astype(np.uint8)*255
                if (dark > 0).mean() < .45:
                    continue
                holes[t:u,a:b] = cv2.morphologyEx(dark,cv2.MORPH_OPEN,np.ones((21,21),np.uint8))
    return holes


if __name__ == "__main__":
    import cv2

    for kind in range(4):
        picture = cv2.imread(str(FACADES/f"tenement-{kind}.webp"))
        solid = 255-openings(picture)
        small = cv2.resize(solid,(512,896),interpolation=cv2.INTER_AREA)
        cv2.imwrite(str(FACADES/f"openings/tenement-{kind}.png"),small,[cv2.IMWRITE_PNG_COMPRESSION,9])
        print(kind,round(float((small < 128).mean()),3),"open")
