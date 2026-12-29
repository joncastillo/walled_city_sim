"""Prepare the existing shop walks for the CPU queue. No scene files are written."""
import json
from math import atan2, cos, dist, sin
from pathlib import Path

PROJECT = Path(__file__).resolve().parents[2]
SALON = PROJECT / 'world/kowloon/shops/barber/salon-places.json'
KEUNG = PROJECT / 'tools/keung-motion/route.json'
SPEED = .62  # metres per second, as in tools/motion/salon-walks.py


def salon_walk(start, end, via):
    """Keep the salon's facing directions and estimate time for each turn at 30 fps."""
    points = [start['at'], *via, end['at']]
    heading = atan2(*start['face'])
    spec = {'from': [*points[0], heading], 'keys': []}
    for i, point in enumerate(points[1:], 1):
        last = i == len(points) - 1
        previous = points[i - 1]
        face = end['face'] if last else [b - a for a, b in zip(previous, points[i + 1])]
        toward = atan2(*face)
        turn = abs(atan2(sin(toward - heading), cos(toward - heading)))
        seconds = dist(previous, point) / SPEED + turn * .3 + 8 / 30
        key = {'at': [*point, toward], 'seconds': round(seconds, 3)}
        if not last:
            # The salon centres four frames on each passing point. The CPU
            # generator takes the final frame of those four as the target.
            key['speed'] = SPEED
            key['at'][0] += sin(toward) * 1.5 * SPEED / 30
            key['at'][1] += cos(toward) * 1.5 * SPEED / 30
        spec['keys'].append(key)
        heading = toward
    return spec


def walks(path=None):
    if path:
        return json.loads(Path(path).read_text(encoding='utf-8'))
    routes = json.loads(KEUNG.read_text(encoding='utf-8'))
    plan = json.loads(SALON.read_text(encoding='utf-8'))
    for name, route in plan['routes'].items():
        start, end = (plan['stations'][place] for place in name.split('-'))
        routes['salon-' + name] = salon_walk(start, end, route['via'])
    return routes
