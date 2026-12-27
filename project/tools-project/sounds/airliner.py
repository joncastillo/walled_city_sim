"""Makes the sound of the airliner that comes low over the roofs, from nothing but noise and numbers.

python tools-project/sounds/airliner.py out.wav

It follows the plane of world/kowloon/ground/kwong-ming/airliner-flight.ts past somebody standing on a roof: 62 m/s and 15 m
above their ears. The plane is right overhead OVERHEAD seconds into the sound. No recording is used.
"""
import sys
import wave
import numpy as np

RATE, LENGTH, OVERHEAD = 44100, 17.0, 6.5
SPEED, HEIGHT, SOUND = 62.0, 15.0, 340.0
FRAME, HOP = 2048, 512
dice = np.random.default_rng(747)
count = int(RATE * LENGTH)
time = np.arange(count) / RATE - OVERHEAD


def path(heard):
    """Distance, the cosine of the angle from its nose to the listener, and how far the pitch is moved, when heard."""
    # What is heard now left the plane earlier.
    left = heard - HEIGHT / SOUND
    for _ in range(30):
        left = heard - np.hypot(SPEED * left, HEIGHT) / SOUND
    away = np.hypot(SPEED * left, HEIGHT)
    ahead = -SPEED * left / away
    return away, ahead, 1 / (1 - SPEED / SOUND * ahead)


def shaped(gain):
    """Noise whose strength at each moment and pitch is gain(moment, pitch)."""
    noise = dice.standard_normal(count + 2 * FRAME)
    window = np.hanning(FRAME + 1)[:-1]
    pitch = np.fft.rfftfreq(FRAME, 1 / RATE)
    out = np.zeros_like(noise)
    for at in range(0, count + FRAME, HOP):
        moment = (at - FRAME / 2) / RATE - OVERHEAD
        spectrum = np.fft.rfft(noise[at:at + FRAME] * window)
        out[at:at + FRAME] += np.fft.irfft(spectrum * gain(moment, pitch)) * window
    return out[FRAME:FRAME + count] / 1.5


def hill(pitch, middle, width):
    """A smooth rise and fall round one pitch, in octaves."""
    return np.exp(-.5 * (np.log2(np.maximum(pitch, 1) / middle) / width) ** 2)


def air(pitch, away):
    """High notes die in the air on the way."""
    return np.exp(-away * (pitch / 9000) ** 1.6 / 60)


def roar(moment, pitch):
    away, ahead, shift = path(np.array(moment))
    # The jets are loudest behind the plane, so the roar breaks just after it has passed.
    behind = .35 + 1.15 * np.clip(.35 - ahead, 0, 1.2) ** 1.2
    return (15 / away) ** .85 * behind * air(pitch, away) * (hill(pitch, 210 * shift, 1.5) + .8 * hill(pitch, 70 * shift, .8))


def rush(moment, pitch):
    away, ahead, shift = path(np.array(moment))
    # Air torn by the wheels, the flaps and the fans, heard ahead of it and overhead.
    return (15 / away) ** 1.05 * (.45 + .4 * ahead) * air(pitch, away) * (hill(pitch, 1500 * shift, 1.0) + .5 * hill(pitch, 4200 * shift, .7))


def whine():
    away, ahead, shift = path(time)
    out = np.zeros(count)
    # Four engines, none quite alike.
    for turn in (1.0, 1.006, .991, 1.013):
        waver = 1 + .0016 * np.interp(time, np.arange(-8, 12, .35), dice.standard_normal(58)[:len(np.arange(-8, 12, .35))])
        phase = 2 * np.pi * np.cumsum(turn * waver * shift) / RATE
        for pitch, strength in ((1730, 1), (3460, .45), (865, .35), (577, .22), (2595, .18)):
            out += strength * np.sin(pitch * phase + dice.uniform(0, 6.28)) * np.exp(-away * (pitch / 9000) ** 1.6 / 60)
    return out * (15 / away) * np.clip(.35 + .75 * ahead, .08, 1) * .06


def late(sound, seconds):
    """The same sound some seconds later. The wait may change from moment to moment."""
    return np.interp(np.arange(count) - seconds * RATE, np.arange(count), sound, left=0)


def rattle():
    """Loose roof sheets and window panes, shaken while it is close."""
    out = np.zeros(count)
    for _ in range(170):
        begin = dice.normal(.35, .75)
        at = int((begin + OVERHEAD) * RATE)
        length = int(RATE * .09)
        if at < 0 or at + length > count:
            continue
        ring = np.arange(length) / RATE
        hit = sum(np.sin(2 * np.pi * dice.uniform(700, 4200) * ring + dice.uniform(0, 6)) for _ in range(5))
        out[at:at + length] += hit * np.exp(-ring * 60) * dice.uniform(.1, 1)
    return out * .022


def channel():
    direct = shaped(roar) * 1.0 + shaped(rush) * .8 + whine()
    away, _, _ = path(time)
    # The roof throws the sound back up to the ear a moment later. As the plane moves that moment changes, and the
    # two together make the sweeping note of a jet overhead.
    heard = direct + .55 * late(direct, 2 * 1.6 * HEIGHT / away / SOUND)
    # Walls round about.
    for seconds, strength in ((.11, .22), (.19, .16), (.31, .13), (.47, .09), (.72, .06), (1.05, .035)):
        heard = heard + strength * late(direct, seconds * dice.uniform(.95, 1.05))
    return heard + rattle()


sides = np.stack([channel(), channel()])
# Both ears hear mostly the same.
middle = sides.mean(0)
sides = .62 * middle + .38 * sides
# It comes out of nothing and goes back to it.
fade = np.clip((time + OVERHEAD) / 1.2, 0, 1) ** 2 * np.clip((LENGTH - OVERHEAD - time) / 3.5, 0, 1) ** 1.5
sides = sides * fade
# Press the loudest second down a little, as an ear does, and stay clear of the limit.
sides = np.tanh(1.5 * sides / np.quantile(np.abs(sides), .9985))
sides *= .89 / np.abs(sides).max()
with wave.open(sys.argv[1], 'wb') as out:
    out.setnchannels(2)
    out.setsampwidth(2)
    out.setframerate(RATE)
    out.writeframes((sides.T * 32767).astype('<i2').tobytes())
