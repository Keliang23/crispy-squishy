"""Render the game's mono 24 kHz foley from impulses and filtered noise."""

import base64
import json
import wave
from pathlib import Path

import numpy as np


RATE = 24000
rng = np.random.default_rng(3140782)


def grain(count, low, high):
    """One fresh band of friction noise with a smooth spectral roll-off."""
    white = rng.normal(size=count)
    freq = np.fft.rfftfreq(count, 1 / RATE)
    shape = (freq / np.hypot(freq, low)) ** 2 / np.sqrt(1 + (freq / high) ** 8)
    wave = np.fft.irfft(np.fft.rfft(white) * shape, n=count)
    return wave / max(0.01, np.sqrt(np.mean(wave ** 2)))


def contact(track, at, strength, decay, pitch, brightness, ring):
    start = round(at * RATE)
    count = min(len(track) - start, round(6 * decay * RATE))
    if count < 2:
        return
    t = np.arange(count) / RATE
    attack = 1 - np.exp(-t / min(0.0011, decay * 0.12))
    shell = np.sin(2 * np.pi * pitch * t) * np.exp(-1.65 * t / decay)
    dust = grain(count, pitch * 0.6, brightness)
    pulse = (1 - ring) * dust + ring * shell
    track[start:start + count] += strength * attack * np.exp(-t / decay) * pulse


def fracture(crumb):
    duration = rng.uniform(0.036, 0.060) if crumb else rng.uniform(0.068, 0.095)
    track = np.zeros(round(RATE * duration))
    at = rng.uniform(0.003, 0.009)
    pitch = rng.uniform(900, 1700) if crumb else rng.uniform(510, 740)
    contact(track, at, 1, rng.uniform(0.003, 0.006), pitch,
            rng.uniform(2400, 4200), 0.28 if crumb else rng.uniform(0.48, 0.82))
    for i in range(rng.integers(1, 4)):
        at += rng.uniform(0.003, 0.011)
        contact(track, at, rng.uniform(0.10, 0.32) / (1 + i), 0.0035,
                pitch * rng.uniform(1, 1.6), rng.uniform(1700, 3500), 0.2)
    return track


def rub():
    duration = rng.uniform(0.105, 0.145)
    track = np.zeros(round(RATE * duration))
    t = np.arange(len(track)) / RATE
    track += 0.075 * grain(len(track), 330, 2000) * np.sin(np.pi * t / duration) ** 2
    at = rng.uniform(0.003, 0.013)
    while at < duration - 0.016:
        contact(track, at, rng.uniform(0.12, 0.55), rng.uniform(0.002, 0.006),
                rng.uniform(720, 1750), rng.uniform(2200, 4200), 0.20)
        at += rng.uniform(0.006, 0.027)
    return track


def soft_contact(kind):
    # Foam grains break separately. Clay and gel move in broader, softer strokes.
    duration, low, high, ticks = {
        'crumble': (0.19, 370, 1900, 12),
        'knead': (0.24, 190, 1000, 4),
        'peel': (0.17, 320, 1650, 7),
    }[kind]
    t = np.arange(round(RATE * duration)) / RATE
    window = np.sin(np.pi * t / duration) ** 1.8
    track = 0.13 * window * grain(len(t), low, high)
    for at in sorted(rng.uniform(0.009, duration * 0.87, ticks)):
        contact(track, at, rng.uniform(0.15, 0.5), rng.uniform(0.003, 0.009),
                rng.uniform(low, 2 * low), high, 0.34)
    return track


def encode(track):
    fade = np.linspace(0, 1, round(0.0015 * RATE))
    track[:len(fade)] *= fade
    track[-len(fade):] *= fade[::-1]
    pcm = np.rint(track * (26000 / np.max(np.abs(track)))).astype('<i2')
    return base64.b64encode(pcm.tobytes()).decode('ascii')


if __name__ == '__main__':
    banks = {
        'waxBreak': [encode(fracture(False)) for _ in range(8)],
        'waxCrumb': [encode(fracture(True)) for _ in range(10)],
        'waxRub': [encode(rub()) for _ in range(8)],
    }
    for material in ('crumble', 'knead', 'peel'):
        banks[material] = [encode(soft_contact(material)) for _ in range(4)]
    project = Path(__file__).resolve().parents[1]
    unity_audio = project / 'Crispy Squishy 3D' / 'Assets' / 'Squishy' / 'Audio'
    if unity_audio.is_dir():
        for group, file_stem in [('waxBreak', 'chocolate'), ('waxRub', 'knead'), ('waxCrumb', 'crumble')]:
            for i in range(2):
                with wave.open(str(unity_audio / f'{file_stem}{i}.wav'), 'rb') as clip:
                    if (clip.getnchannels(), clip.getsampwidth(), clip.getframerate()) != (1, 2, RATE):
                        raise ValueError(f'{file_stem}{i} requires mono 16-bit PCM at {RATE} Hz')
                    banks[group][i] = base64.b64encode(clip.readframes(clip.getnframes())).decode('ascii')
    output = project / 'original-foley.js'
    output.write_text('const foleyPCM=' + json.dumps(banks, separators=(',', ':')) + ';\n',
                      encoding='ascii')
