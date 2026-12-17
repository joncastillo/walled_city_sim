"""Keep Windows console tools in one invisible console under pythonw."""
from pathlib import Path
import subprocess
import sys


def hide_worker_console():
    executable = Path(sys.executable)
    if sys.platform != "win32" or executable.name.lower() != "pythonw.exe":
        return
    # pythonw has no console. Git, Node and Codex otherwise create their own.
    result = subprocess.run(
        [str(executable.with_name("python.exe")), *sys.argv],
        creationflags=subprocess.CREATE_NO_WINDOW,
        stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    sys.exit(result.returncode)
