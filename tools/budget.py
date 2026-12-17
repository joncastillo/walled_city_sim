"""Read the signed-in account limits. Unknown or stale readings stop unattended work."""
import json
import subprocess
import time
from threading import Timer


def require_weekly_reserve(used):
    if used is None or not 0 <= used <= 100:
        raise RuntimeError("Weekly meter unavailable")
    if 100 - used <= 40:
        raise RuntimeError("Paused at 40 percent or less weekly allowance remaining")
    return used


def check_budget():
    with subprocess.Popen(
        ["codex", "app-server"], text=True, encoding="utf8", stdin=subprocess.PIPE,
        stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
    ) as server:
        def send(**data):
            server.stdin.write(json.dumps(data) + "\n")
            server.stdin.flush()

        timer = Timer(20, server.kill)
        timer.start()
        try:
            send(id=0, method="initialize", params={"clientInfo": {"name": "kowloon", "version": "1"}})
            for line in server.stdout:
                response = json.loads(line)
                if response.get("id") == 0:
                    send(method="initialized")
                    send(id=1, method="account/rateLimits/read", params={})
                if response.get("id") == 1:
                    limits = response["result"]["rateLimits"]
                    break
            else:
                raise RuntimeError("No account limits")
        finally:
            timer.cancel()
            server.terminate()

    weekly = None
    for key in ["primary", "secondary"]:
        window = limits.get(key)
        if not window:
            continue
        used = window["usedPercent"]
        if not 0 <= used <= 100 or window["resetsAt"] <= time.time():
            raise RuntimeError("Invalid account limit")
        if window["windowDurationMins"] == 10080:
            weekly = used
        if used >= 90:
            raise RuntimeError("Account window nearly full")
    return require_weekly_reserve(weekly)


if __name__ == "__main__":
    print("Weekly use", check_budget(), "percent")
