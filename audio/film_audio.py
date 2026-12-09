# Soundtrack of Piramida Agung Giza (9:16, 94.02 s): original score + synthesized SFX + Indonesian VO.
# Mix: voice untouched, music ~8 LU under voice + -3 dB ducking on words.json, SFX ~14 LU under voice,
# look-ahead limiter at -1.2 dBTP. Writes audio/out/mix.wav, stems, and cues.md.
import os
import json
import numpy as np
from scipy import signal
from dsp import (SR, ns, rng, pan, place, dbg, make_ir, convolve_st, integrated, true_peak, hp, st,
                 read_wav, write_wav)
import instruments as I
import sfx_gen as X

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(HERE, "out")
os.makedirs(OUT, exist_ok=True)

FPS, TOTAL = 60, 5641
DUR = TOTAL / FPS
N = ns(DUR)
F = I.m2f
R0 = rng(2560)
def R():
    return rng(int(R0.integers(1 << 30)))

FLASH = 192 / FPS  # 3.20 s

cues = []
def cue(t, what):
    cues.append((t, what))

class Band:
    def __init__(self):
        self.tr = {}
    def add(self, name, x, t, p=0.0, g=1.0):
        if name not in self.tr:
            self.tr[name] = np.zeros((2, N))
        place(self.tr[name], pan(x, p) if np.ndim(x) == 1 else x, t, g)

B = Band()
def TR(hz, depth=0.3):
    return lambda t: 1 - depth * (0.5 + 0.5 * np.sin(2 * np.pi * hz * t))

# =====================================================================================================================
# MUSIC: D Phrygian/minor cinematic documentary theme -> rhythmic work motif -> majestic limestone reprise -> warm outro
# =====================================================================================================================
# 1. Mysterious Hook (0.0 - 15.4 s)
B.add("pad", I.pad([F(38), F(45), F(50), F(53)], 7.2, 0.36, R(), att=1.0, rel=1.2, warm=680, trem=TR(0.4, 0.18)), 0.05)
B.add("perc", I.cymbal(0.55, R(), 2.4), FLASH, 0.0)
B.add("perc", I.timpani(F(38), 0.7, R(), dur=1.8), FLASH, 0.0)
B.add("pad", I.pad([F(38), F(45), F(50), F(57)], 7.6, 0.42, R(), att=0.5, rel=0.9, warm=800), 7.5)
B.add("lead", I.brass(F(50), 2.4, 0.62, R(), kind="horn"), 10.2, 0.0)
B.add("perc", I.timpani(F(38), 0.75, R(), dur=1.6), 13.0, 0.0)
cue(0.05, "music: mysterious desert pad + timpani swell at flash & 146m")

# 2. Khufu & Core Question (15.4 - 25.0 s)
for k, (m, d) in enumerate([(62, 1.0), (65, 0.7), (69, 1.4), (67, 1.0)]):
    B.add("lead", I.brass(F(m), d * 0.9, 0.58, R(), kind="horn"), 15.4 + k * 0.95, 0.05)
B.add("pad", I.pad([F(50), F(57), F(62)], 4.2, 0.36, R(), att=0.35, rel=0.7), 15.4)
# Question pizzicato pulse (19.6 - 24.8 s)
t = 19.6
while t < 24.7:
    i = int(round((t - 19.6) / 0.34))
    m = [50, 57, 62, 63, 62, 57][i % 6]
    B.add("pizz", I.pluck(F(m), 0.45, R(), dur=0.5, bright=0.5), t, -0.2 if i % 2 else 0.2)
    t += 0.34
cue(15.4, "music: Khufu horn motif -> questioning pizzicato")

# 3. Quarry & Wooden Sledge (25.0 - 34.0 s)
t = 25.1
while t < 33.8:
    i = int(round((t - 25.1) / 0.58))
    m = [38, 45, 50, 45][i % 4]
    B.add("low", I.brass(F(m), 0.46, 0.52, R(), kind="tuba"), t, -0.1)
    B.add("perc", I.timpani(F(38 + (i % 2) * 7), 0.42, R(), dur=0.85), t, 0.0)
    if i % 2 == 1:
        B.add("perc", I.snare(0.28, R(), dur=0.18), t, 0.15)
    t += 0.58
cue(25.1, "music: rhythmic quarry & hauling pulse")

# 4. Wet Sand Discovery (34.0 - 40.0 s)
B.add("pad", I.pad([F(50), F(57), F(62), F(66)], 5.8, 0.42, R(), att=0.45, rel=0.8), 34.1)
for k, m in enumerate([74, 78, 81, 86, 81, 78, 74]):
    B.add("glock", I.glock(F(m), 0.48, R()), 35.1 + k * 0.42, 0.25)
cue(34.1, "music: lighter Major lift + glockenspiel for wet sand physics")

# 5. Ramp & Mystery (40.0 - 56.0 s)
B.add("pad", I.pad([F(45), F(52), F(57), F(60)], 8.6, 0.42, R(), att=0.5, rel=0.7, trem=TR(5.5, 0.18)), 40.2)
t = 43.2
while t < 48.4:
    i = int(round((t - 43.2) / 0.52))
    B.add("perc", I.timpani(F(40 + (i % 2) * 5), 0.50, R(), dur=0.75), t, 0.0)
    t += 0.52
# Soft enigmatic pad for ramp mystery (48.8 - 55.8 s)
B.add("pad", I.pad([F(50), F(57), F(61)], 6.8, 0.34, R(), att=0.6, rel=0.9, warm=600), 48.8)
cue(43.2, "music: ramp tension -> mysterious quiet chord")

# 6. Construction, Khufu Tomb & White Limestone (56.0 - 78.7 s)
for bar in range(4):
    tb = 56.2 + bar * 2.05
    c = [[50, 57, 62], [46, 53, 58], [48, 55, 60], [50, 57, 62]][bar]
    B.add("pad", I.pad([F(x) for x in c], 2.05, 0.48, R(), att=0.22, rel=0.35), tb)
    B.add("lead", I.brass(F(c[2] + 12), 1.5, 0.62, R(), kind="horn"), tb, 0.08)
    B.add("perc", I.timpani(F(c[0] - 12), 0.52, R(), dur=1.1), tb, 0.0)
# Interior tomb (64.7 - 73.0 s): reverent low pad & vibes
B.add("pad", I.pad([F(38), F(45), F(50), F(53)], 8.1, 0.42, R(), att=0.75, rel=0.9, warm=640), 64.7)
for k, m in enumerate([62, 65, 69, 65]):
    B.add("vibes", I.vibes(F(m), 1.4, R()), 66.2 + k * 1.35, -0.15 if k % 2 else 0.15)
# White gleaming limestone (73.0 - 78.7 s): bright D major brass + glock
B.add("pad", I.pad([F(50), F(57), F(62), F(66)], 5.5, 0.54, R(), att=0.3, rel=0.7), 73.0)
B.add("lead", I.brass(F(74), 2.6, 0.68, R(), kind="horn"), 73.6, 0.0)
for k, m in enumerate([86, 90, 93, 98]):
    B.add("glock", I.glock(F(m), 0.52, R()), 75.3 + k * 0.18, 0.3)
cue(56.2, "music: construction swell -> reverent chamber -> gleaming white limestone")

# 7. Time Passage & Reflective Ending (78.7 - 94.02 s)
B.add("pad", I.pad([F(50), F(57), F(62), F(69)], 15.0, 0.44, R(), att=0.7, rel=1.4, warm=720), 78.7)
for k, (m, d) in enumerate([(74, 1.4), (73, 1.2), (69, 1.6), (62, 2.8)]):
    B.add("lead", I.brass(F(m), d, 0.50, R(), kind="soft"), 83.2 + k * 1.9, 0.05)
cue(78.7, "music: warm reflective finale")

# =====================================================================================================================
# SFX: desert wind, quarry hammers, wooden sledge drag, water splash on sand, ramp strain, stone placement
# =====================================================================================================================
S = {}
def sfx(name, x, t, p=0.0, g=1.0):
    if name not in S:
        S[name] = np.zeros((2, N))
    place(S[name], pan(x, p) if np.ndim(x) == 1 else x, t, g)

# Desert wind bed across exterior sections
sfx("wind", X.breeze(14.5, R(), level=1.4, gust=0.35, bright=1100), 0.1, 0.0, 0.62)
sfx("wind", X.breeze(14.5, R(), level=1.3, gust=0.3, bright=1000), 78.7, 0.0, 0.58)

# Quarry hammer strikes (25.2 - 29.8 s)
rr = R()
for k in range(7):
    ts = 25.2 + k * 0.68 + rr.uniform(-0.04, 0.04)
    sfx("stone", X.hammer_hit(rr, big=0.9 + 0.2 * (k % 2)), ts, rr.uniform(-0.5, 0.5), 0.75)
cue(25.2, "sfx: quarry limestone hammer & chisel strikes")

# Wooden sledge creak + footsteps (30.1 - 33.8 s)
sfx("wood", X.creak(3.5, R(), rate0=65, rate1=110, scale=1.1), 30.2, -0.1, 0.75)
for k in range(9):
    sfx("feet", X.stroll_step(rr), 30.1 + k * 0.42, rr.uniform(-0.4, 0.4), 0.45)

# Wet sand water pour + lighter glide (34.8 - 39.6 s)
sfx("water", X.splash_big(R()), 35.0, 0.15, 0.7)
sfx("water", X.water_bed(2.4, R(), close=1.3, slosh_rate=1.8), 35.3, 0.15, 0.55)
sfx("wood", X.creak(2.8, R(), rate0=95, rate1=135, scale=0.8), 36.8, 0.0, 0.5)
cue(35.0, "sfx: water poured onto sand in front of sledge")

# Ramp haul strain (43.2 - 48.3 s)
sfx("wood", X.chain_groan(4.8, R(), 0.25, 0.8), 43.3, 0.0, 0.55)
for k in range(10):
    sfx("feet", X.boot(rr, hard=0.7), 43.3 + k * 0.48, rr.uniform(-0.5, 0.5), 0.45)
cue(43.3, "sfx: ramp rope strain & workers hauling")

# Block placement thumps (56.4 - 62.6 s)
for k in range(5):
    sfx("stone", X.push_thump(rr), 56.4 + k * 1.35, rr.uniform(-0.3, 0.3), 0.75)
cue(56.4, "sfx: limestone block placement")

# =====================================================================================================================
# MIX
# =====================================================================================================================
def load_voice():
    v, sr = read_wav(os.path.join(ROOT, "voice", "voice.wav"))
    v = v.mean(0)
    if sr != SR:
        g = np.gcd(sr, SR)
        v = signal.resample_poly(v, SR // g, sr // g)
    out = np.zeros(N)
    out[: min(N, len(v))] = v[:N]
    return st(out)

def ndimax(p, w):
    from scipy.ndimage import maximum_filter1d
    return maximum_filter1d(p, size=2 * w + 1, mode="nearest")

def limiter(x, ceil_db=-1.2, look=0.003, rel=0.08):
    c = dbg(ceil_db)
    peak = np.max(np.abs(x), axis=0)
    pk = ndimax(peak, ns(look))
    g = np.minimum(1.0, c / np.maximum(pk, 1e-9))
    a = np.exp(-1.0 / (rel * SR))
    gs = np.empty_like(g)
    cur = 1.0
    for i in range(len(g)):
        cur = g[i] if g[i] < cur else g[i] + (cur - g[i]) * a
        gs[i] = cur
    return x * gs

words = json.load(open(os.path.join(ROOT, "voice", "words.json"), encoding="utf-8"))
def duck_curve(depth=-3.0, pre=0.08, post=0.15):
    g = np.zeros(N)
    for w in words:
        a, b = ns(max(0, w["s"] - pre)), ns(min(DUR, w["e"] + post))
        g[a:b] = 1
    k = ns(0.12)
    g = np.convolve(g, np.ones(k) / k, mode="same")
    return dbg(depth * g)

voice = load_voice()
Lv = integrated(voice)
hall = make_ir(1.5, 5, pre=0.016, hf=1.4)
music = sum(B.tr.values())
music = music + 0.22 * convolve_st(music.mean(0), hall)[:, :N]
music = hp(music, 35, 2)
music *= dbg((Lv - 8.0) - integrated(music))
music *= duck_curve(-3.0)[None, :]

sfxbus = sum(S.values())
sfxbus = hp(sfxbus, 28, 2)
sfxbus *= dbg((Lv - 14.0) - integrated(sfxbus))

mix = voice + music + sfxbus
mix = limiter(mix)
fi, fo = ns(0.02), ns(1.2)
mix[:, :fi] *= np.linspace(0, 1, fi)
mix[:, -fo:] *= np.linspace(1, 0, fo)

write_wav(os.path.join(OUT, "mix.wav"), mix)
write_wav(os.path.join(OUT, "stem_voice.wav"), voice)
write_wav(os.path.join(OUT, "stem_music.wav"), music)
write_wav(os.path.join(OUT, "stem_sfx.wav"), sfxbus)

rep = {
    "voice_LUFS": round(Lv, 2),
    "music_LUFS": round(integrated(music), 2),
    "sfx_LUFS": round(integrated(sfxbus), 2),
    "mix_LUFS": round(integrated(mix), 2),
    "mix_dBTP": round(float(true_peak(mix)), 2),
    "seconds": round(N / SR, 3),
}
with open(os.path.join(OUT, "cues.md"), "w", encoding="utf-8") as f:
    f.write("# Piramida Agung Giza - sound cues\n\n")
    for t_, w in sorted(cues):
        f.write(f"- {t_:6.2f} s  {w}\n")
    f.write("\n## Loudness\n\n" + json.dumps(rep, indent=1) + "\n")
print(json.dumps(rep))
