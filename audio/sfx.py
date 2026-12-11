#!/usr/bin/env python3
"""Procedural frame-locked maritime, underwater, rock-crack, and bronze-gear SFX."""
import numpy as np
from dsp import SR, TAU, ns, tt, rng, lp, hp, bp, pan, place, fades, smooth_noise, modal, make_ir, convolve_st


def sfx_sea_breeze(dur, r):
    n = ns(dur)
    nz = r.standard_normal(n)
    env = 0.62 + 0.38 * smooth_noise(n, r, 0.7)
    return fades(bp(nz, 180, 1400, 2) * env * 0.22, 0.15, 0.25)


def sfx_underwater_bed(dur, r):
    n = ns(dur)
    nz = r.standard_normal(n)
    env = 0.65 + 0.35 * smooth_noise(n, r, 0.5)
    return fades(lp(nz, 280) * env * 0.32, 0.18, 0.22)


def sfx_chime(r, f0=1046.5):
    dur = 1.2
    y = modal(dur, [(f0, 1.0, 0.78), (f0 * 1.5, 0.46, 0.62), (f0 * 2.0, 0.30, 0.48)], r)
    return fades(y * 0.46, 0.004, 0.10)


def sfx_whoosh(r, dur=0.52):
    t = tt(dur)
    nz = bp(r.standard_normal(len(t)), 240, 2600, 2)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.4
    return fades(nz * env * 0.46, 0.02, 0.08)


def sfx_thump(r):
    dur = 0.72
    t = tt(dur)
    body = np.sin(TAU * (115 * np.exp(-t / 0.065) + 40) * t) * np.exp(-t / 0.20)
    snap = hp(r.standard_normal(len(t)), 1350) * np.exp(-t / 0.025) * 0.34
    return fades(body * 0.88 + snap, 0.002, 0.08)


def sfx_gear_click(r, f0=1850.0):
    dur = 0.16
    y = modal(dur, [(f0, 1.0, 0.05), (f0 * 1.48, 0.65, 0.04), (f0 * 2.3, 0.4, 0.03)], r)
    return fades(y * 0.55, 0.001, 0.02)


def render_sfx(tl):
    r = rng(1902)
    dur = float(tl["duration_s"])
    fps = tl["fps"]
    ev = tl.get("events", {})
    shots = tl.get("shots", [])
    N = ns(dur)
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))
    cues = []

    def add(sig, t_s, label, gain=1.0, p=0.0, rev=0.25):
        if t_s < 0 or t_s >= dur - 0.02:
            return
        st_sig = pan(sig, p) if sig.ndim == 1 else sig
        place(dry, st_sig, t_s, gain)
        if rev > 0:
            place(wet, st_sig, t_s, gain * rev)
        cues.append((t_s, label, gain, p))

    # Full ambience bed + underwater rumble during Shot 2
    add(sfx_sea_breeze(dur, r), 0.0, "ambience_sea_wind", 0.42, 0.0, 0.20)
    if len(shots) >= 2:
        s2a = shots[1]["a"] / fps
        s2b = shots[1]["b"] / fps
        add(sfx_underwater_bed(max(0.5, s2b - s2a), r), s2a, "underwater_depth_bed", 0.65, 0.0, 0.28)

    # Shot transitions
    for s in shots[1:]:
        add(sfx_whoosh(r), s["a"] / fps - 0.08, f"shot_{s['id']}_transition", 0.52, 0.0, 0.26)

    # Story-locked impact, rock-crack, and clockwork gear cues
    for idx, (name, frame) in enumerate(sorted(ev.items(), key=lambda kv: kv[1])):
        t_s = frame / fps
        if name in ("F_STORM", "F_CRACK", "F_NOT_CLOCK", "F_NOT_TOY"):
            add(sfx_thump(r), t_s, name.lower(), 0.92, 0.0, 0.30)
            if name == "F_CRACK":
                add(sfx_chime(r, 1174.66), t_s + 0.06, "bronze_gears_glint", 0.72, 0.0, 0.45)
        elif name in ("F_GEARS", "F_MECH"):
            for k in range(5):
                add(sfx_gear_click(r, 1650 + k * 140), t_s + k * 0.12, f"{name.lower()}_tick_{k}", 0.58, -0.2 + k * 0.1, 0.28)
            add(sfx_chime(r, 1046.5), t_s, f"{name.lower()}_chime", 0.58, 0.0, 0.42)
        elif name in ("F_COMPUTER", "F_ECLIPSES", "F_REVEAL"):
            add(sfx_chime(r, 880.0 if idx % 2 == 0 else 1318.5), t_s, name.lower(), 0.54, -0.15 if idx % 2 else 0.15, 0.45)

    ir = make_ir(0.95, seed=31, pre=0.012, hf=1.0, density_lp=5000)
    out = dry + convolve_st(wet, ir) * 0.34
    return fades(out, 0.01, 0.12), cues
