"""Exercise the sweep without downloading or publishing private photographs."""
import unittest

import cv2
import numpy as np

from datum import level
from geodesy import drawing, metric, unrotate
from plan import lots, ring
from planes import A, B, Plane, RESTRICTED, VIEWS, X0, Z0, earlier
from profiles import projection, sides
from sweep import PAIRS, correlation
from sweep_report import line_energy, peaks


class TestSweep(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cv2.setNumThreads(1)
        cls.p=Plane()

    def test_ownership(self):
        p=self.p
        self.assertEqual(len(p.keys),324)
        self.assertEqual(set(lots)-set(p.keys),{k for k,v in lots.items() if ring(v["at"]).intersects(RESTRICTED)})
        self.assertTrue(np.all(p.areas>0))
        self.assertEqual(set(int(s[0]) for s in sides(p)),set(range(len(p.keys))))
        self.assertTrue(np.allclose(p.average(np.ones_like(p.base)),1))
        self.assertTrue(np.array_equal(p.average(p.mask),np.arange(1,len(p.keys)+1)))
        for wall in p.rings.values():
            self.assertTrue(np.all((wall>=0)&(wall<p.size)))

    def test_every_camera(self):
        p=self.p
        for key in ("lung-chun-152-150","ttt-40","tai-chang-8"):
            i,j=np.rint(p.rings[key][0]).astype(int)
            x,z=X0+i/p.ppm,Z0+j/p.ppm
            uv=drawing(unrotate((x,z)))
            np.testing.assert_allclose(metric(*uv),[x,z],atol=1e-6)
            for pd in (19,44,60):
                for view in VIEWS:
                    if view=="V":
                        xy=earlier.top_pixel(uv,pd-level(*uv))
                    else:
                        xy=(A if view=="A" else B).project(uv,pd)
                    large=[m[j,i] for m in p.maps(view,pd)]
                    small=[v.item() for v in projection(view,np.array([[x]],"f"),np.array([[z]],"f"),pd)]
                    np.testing.assert_allclose(large,small,atol=.002)
                    # Earlier camera uses a coarse grade grid to correct relief.
                    np.testing.assert_allclose(large,xy,atol=.35 if view=="V" else .002)

    def test_contrast_and_empty_patches(self):
        a=np.random.default_rng(7).uniform(20,220,(60,60)).astype(np.float32)
        fields={"A":a,"V":a*.8+14,"B":255-a}
        scores={k:float(m.mean()) for k,m in zip(PAIRS,correlation(fields,19))}
        self.assertGreater(scores["AV"],.95)
        self.assertLess(scores["AB"],-.95)
        self.assertLess(scores["BV"],-.95)
        flat={k:np.full_like(a,130) for k in VIEWS}
        self.assertTrue(all(np.all(m==0) for m in correlation(flat,19)))

    def test_parallel_steps(self):
        img=np.zeros((100,3,16),np.uint8)
        img[55:,0]=75
        img[55:,1,::2]=75
        img[:55,1,1::2]=75
        score=line_energy(img)
        self.assertLess(abs(np.argmax(score[:,0])-55),2)
        self.assertTrue(np.all(score[:,1:]==0))

    def test_alternatives(self):
        pd=np.arange(9,69,.5)
        values=np.zeros_like(pd)
        for h,v in [(9,9),(20,3),(21,7),(23,6),(32,4),(52,8),(68,10)]:
            values[pd==h]=v
        self.assertEqual([p["pd"] for p in peaks(pd,values,10)],[52,21,32])


if __name__=="__main__":
    unittest.main()
