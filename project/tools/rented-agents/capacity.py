"""Read the Linux rental's CPU allowance, recent use and remaining memory."""
from collections import deque
import math
import os
from pathlib import Path
import shutil
import time

import contribute


def cpu_sample(read=contribute.cgroup, stat=Path('/proc/stat')):
    cpu = dict(line.split() for line in read('cpu.stat').splitlines() if len(line.split()) == 2)
    old = read('cpuacct/cpuacct.usage', 'cpu,cpuacct/cpuacct.usage')
    if 'usage_usec' in cpu:
        used = int(cpu['usage_usec']) / 1e6
    elif old.isdigit():
        used = int(old) / 1e9
    else:
        raise ValueError('No container CPU meter')
    host = {}
    affinity = os.sched_getaffinity(0)
    for line in stat.read_text().splitlines():
        label, *values = line.split()
        if label.startswith('cpu') and label[3:].isdigit() and int(label[3:]) in affinity:
            ticks = list(map(int, values[:8]))
            # Do not count time waiting for disk as spare CPU.
            host[int(label[3:])] = (sum(ticks), ticks[3])
    return time.monotonic(), used, host


def resources(folder, read=contribute.cgroup, meminfo=Path('/proc/meminfo')):
    memory = dict((key.rstrip(':'), int(value) * 1024)
                  for key, value, *_ in map(str.split, meminfo.read_text().splitlines()))
    threads = len(os.sched_getaffinity(0))
    quota, ram, free = contribute.container_limits(threads, memory['MemTotal'], memory['MemAvailable'], read)
    return quota, ram // 2 ** 30, free // 2 ** 30, shutil.disk_usage(folder).free // 2 ** 30


def measure(before, after):
    elapsed = after[0] - before[0]
    if elapsed <= 0 or after[1] < before[1]:
        raise ValueError('Unusable CPU counters')
    idle = {}
    for core, (ticks, rest) in after[2].items():
        if core in before[2]:
            old_ticks, old_rest = before[2][core]
            if ticks > old_ticks and rest >= old_rest:
                idle[core] = min(1., (rest - old_rest) / (ticks - old_ticks))
    if not idle:
        raise ValueError('No CPU readings on the allowed cores')
    return (after[1] - before[1]) / elapsed, idle


class Headroom:
    """The busiest of the last three intervals governs admission.

    Recheck local pressure during work. Consumption then includes our own
    process, so reserve headroom only once.
    """
    def __init__(self, folder):
        self.folder = folder
        self.history = deque(maxlen=3)
        self.previous = cpu_sample()

    def sample(self):
        current = cpu_sample()
        used, idle = measure(self.previous, current)
        self.previous = current
        self.history.append((used, sum(idle.values())))
        self.quota, self.ram, self.free, self.disk = resources(self.folder)
        self.used = max(item[0] for item in self.history)
        self.idle = min(item[1] for item in self.history)
        self.reserve = min(2., max(1., self.quota * .25))
        self.allowed = sorted(idle, key=idle.get, reverse=True)
        self.offered = 0
        if len(self.history) == self.history.maxlen:
            self.offered = max(0, math.floor(min(self.quota - self.used - self.reserve, self.idle - 1)))
        return self

    def pressure(self):
        return (self.quota - self.used < 1 or self.idle < 1 or self.free < 2 or self.disk < 2)

    def request(self, recipes, programs):
        _, total, free = contribute.gpu_memory(shutil.which('nvidia-smi'))
        hardware = dict(cores=self.offered, ram=self.ram, free=self.free, disk=self.disk,
                        programs=programs, vram=round(total / 1024), vramFree=free // 1024)
        return dict(version=1, quota=round(self.quota, 3), used=round(self.used, 3),
                    hardware=hardware, recipes=recipes)

    def can_start(self, task):
        need = task['requires']
        return (need['runner'] == 'cpu' and not need['gpu'] and need['vram'] == 0 and
                0 < need['cores'] <= self.offered and self.free >= need['ram'] + 2 and
                self.disk >= need['disk'] + 2)
