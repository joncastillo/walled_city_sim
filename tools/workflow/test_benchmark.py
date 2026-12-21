import json
import unittest
import test_workflow
from scene import run


class Performance(unittest.TestCase):
    setUp = test_workflow.Workflow.setUp

    def test_gate(self):
        run("start", "r", "demo", "optimize")
        lease = run("join", "r", "worker", "tree")
        task = run("claim", lease=lease)[0]
        run("finish", task["id"], "done", "tested", lease=lease)
        run("set", "scene", "demo", "desktop_p95_ms", "50")
        review = '{"comparison":"baseline","visuals":"matched","controls":"walked"}'

        def record(platform="desktop", build="a", p95=18, worst=40, fps=60):
            samples = [dict(fps=fps, p50=16, p95=p95, worst=worst)] * 3
            return run(
                "benchmark", "r", platform, build, "lane", "test", json.dumps(samples)
            )

        with self.assertRaises(ValueError):
            record(p95=10)
        self.assertEqual(record(p95=29)["status"], "slow")
        self.assertEqual(record(worst=200)["status"], "slow")
        self.assertEqual(record(fps=50)["status"], "slow")
        run("verify", "r", review)
        with self.assertRaisesRegex(ValueError, "Missing or slow"):
            run("stop", "r", "goal", "next")
        record()
        record("mobile", "b", 35, 60, 30)
        run("verify", "r", review)
        with self.assertRaisesRegex(ValueError, "same build"):
            run("stop", "r", "goal", "next")
        record(build="b")
        with self.assertRaisesRegex(ValueError, "Verify"):
            run("stop", "r", "goal", "next")
        run("verify", "r", review)
        run("stop", "r", "goal", "next")
        self.assertEqual(len(run("report", "demo")["benchmarks"]), 6)
        with self.assertRaises(ValueError):
            record()
