#!/usr/bin/env python3
"""Procedural cinematic score for 'The Shipwreck That Changed Archaeology' driven by timeline.json."""
import numpy as np
from dsp import SR, ns, rng, pan, place, make_ir, convolve_st, lp, fades
from instruments import m2f, pad, pluck, musicbox, vibes, timpani, brush

MUSIC_TARGET = {
    "hook": -10.2,
    "body": -10.6,
    "payoff": -10.0,
}


def build_sections(tl):
    fps = tl["fps"]
    shots = {s["id"]: s for s in tl["shots"]}
    dur = float(tl["duration_s"])
    t_body = shots[3]["a"] / fps if 3 in shots else dur * 0.28
    t_payoff = shots[6]["a"] / fps if 6 in shots else max(t_body, dur - 8.0)
    return [
        ("hook", 0.0, t_body),
        ("body", t_body, t_payoff),
        ("payoff", t_payoff, dur),
    ]


def render_music(tl):
    r = rng(1900)
    dur = float(tl["duration_s"])
    fps = tl["fps"]
    ev = tl.get("events", {})
    N = ns(dur)
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))

    def add(sig, t_s, gain=1.0, p=0.0, rev=0.30):
        if t_s < 0 or t_s >= dur - 0.02:
            return
        st_sig = pan(sig, p) if sig.ndim == 1 else sig
        place(dry, st_sig, t_s, gain)
        if rev > 0:
            place(wet, st_sig, t_s, gain * rev)

    t_crack = ev.get("F_CRACK", 637) / fps
    t_mech = ev.get("F_MECH", 821) / fps

    # Atmospheric harmonic pads (D minor mystery -> A minor -> D major cosmic wonder)
    add(pad([m2f(50), m2f(57), m2f(62)], min(10.0, dur), 0.45, r, att=0.30, rel=0.45, warm=780), 0.0, 0.40, 0.0, 0.38)
    if dur > 10.5:
        add(pad([m2f(53), m2f(57), m2f(60)], min(10.5, dur - 10.0), 0.42, r, att=0.35, rel=0.45, warm=920), 10.0, 0.36, 0.0, 0.36)
    if dur > t_crack + 0.5:
        add(pad([m2f(50), m2f(57), m2f(66), m2f(69)], max(1.0, dur - t_crack), 0.48, r, att=0.40, rel=0.55, warm=1150), t_crack, 0.44, 0.0, 0.42)

    # Rhythmic storytelling pulse (D Dorian / Aegean plucked ostinato + timpani)
    step = 0.44
    t = 0.0
    prog_minor = [62, 65, 69, 65, 60, 64, 67, 64, 58, 62, 65, 62, 57, 61, 64, 61]
    prog_major = [62, 66, 69, 74, 67, 71, 74, 79, 69, 73, 76, 81, 62, 66, 69, 74]
    i = 0
    while t < dur - 0.3:
        is_rev = t >= t_crack
        note = prog_major[i % len(prog_major)] if is_rev else prog_minor[i % len(prog_minor)]
        add(pluck(m2f(note - 12), 0.56, r, dur=0.38), t, 0.42, -0.18 if i % 2 == 0 else 0.18, 0.26)
        if i % 2 == 0:
            bass = 38 if not is_rev else 45
            add(timpani(m2f(bass), 0.42, r, dur=0.45), t, 0.30, 0.0, 0.22)
        else:
            add(brush(0.30, r, dur=0.14), t, 0.20, 0.12, 0.16)
        if i % 4 == 0:
            add(vibes(m2f(note + 12), 0.48, r, dur=0.95), t, 0.30, 0.22, 0.44)
        # Clockwork musicbox shimmer once the bronze gears are revealed!
        if is_rev and i % 2 == 1:
            add(musicbox(m2f(note + 12), 0.46, r, dur=0.65), t, 0.28, -0.22 if i % 4 == 1 else 0.22, 0.45)
        t += step
        i += 1

    # Grand Antikythera Mechanism reveal arpeggio
    for k, mn in enumerate([74, 78, 81, 86]):
        add(musicbox(m2f(mn), 0.58, r, dur=1.4), t_mech + k * 0.14, 0.36, -0.25 + k * 0.16, 0.48)

    ir = make_ir(1.05, seed=19, pre=0.012, hf=1.0, density_lp=5400)
    out = dry + convolve_st(wet, ir) * 0.36
    return fades(lp(out, 14000), 0.01, 0.18)
