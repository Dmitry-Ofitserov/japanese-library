"""Library dedupe: remove kana-spelling duplicates of kanji entries.

A kana word K duplicates a kanji word J when J's reading (or J's own key) equals K,
i.e. the kanji entry explicitly declares that kana spelling. Jiten-separate
homophones (different words sharing a reading, e.g. person vs thing) are kept —
they are told apart by gloss similarity and reported, never auto-removed.

Run:  python tools/word_dedupe.py [--apply]
Default is a dry run. --apply removes the duplicates and remaps heads.
"""
import json, os, re, sys

sys.stdout.reconfigure(encoding="utf-8")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
lem_path = os.path.join(ROOT, "data", "lemmas.json")
idx_path = os.path.join(ROOT, "data", "audio", "index.json")
APPLY = "--apply" in sys.argv

lem = json.load(open(lem_path, encoding="utf-8"))
idx = json.load(open(idx_path, encoding="utf-8"))
words = lem["words"]
KANA = re.compile(r"^[぀-ヿ]+$")

def toks(g):
    return set(re.findall(r"[a-z]+", (g or "").lower()))

def overlap(a, b):
    A, B = toks(a), toks(b)
    if not A or not B:
        return 0.0
    return len(A & B) / min(len(A), len(B))

def eff_reading(w):
    rd = words[w][0]
    return rd if rd else w

kana_words = [w for w in words if KANA.fullmatch(w)]
candidates = {}
for k in kana_words:
    er = eff_reading(k)
    for other, meta in words.items():
        if other == k or KANA.fullmatch(other):
            continue
        if eff_reading(other) == er or meta[0] == k:
            candidates.setdefault((other, k), (meta[1], words[k][1], words[other][0], words[k][0]))

print(f"kana/kanji duplicate candidate pairs: {len(candidates)}")
collapsing, homophones, borderline = [], [], []
KEEP_BOTH = {("要る", "いる"), ("者", "もの")}  # genuine homophones: different words, same reading
FORCE = {("付ける", "つける"), ("物", "もの")}  # same word, kanji and kana spellings
for (j, k), (gj, gk, rj, rk) in sorted(candidates.items()):
    ov = overlap(gj, gk)
    if (j, k) in KEEP_BOTH:
        verdict = "HOMOPHONE (keep both)"
        homophones.append((j, k, round(ov, 2)))
    elif ov >= 0.5 or (j, k) in FORCE:
        verdict = "COLLAPSE"
        collapsing.append((j, k))
    else:
        verdict = "BORDERLINE"
        borderline.append((j, k, round(ov, 2), gj[:40], gk[:40]))
    print(f"  {j} <-> {k} | overlap {ov:.2f} | {verdict}")
for j, k, ov, gj, gk in borderline:
    print(f"  borderline: {j} <-> {k} | {gj} / {gk}")
for j, k, ov in homophones:
    print(f"  homophone kept: {j} <-> {k} ({ov})")

if not APPLY:
    print("DRY RUN — rerun with --apply to collapse the COLLAPSE pairs")
    sys.exit(0)

fixed_heads = 0
for j, k in collapsing:
    if k in lem["words"]:
        del lem["words"][k]
    idx["w"].pop(k, None)
    for h, mapping in lem["heads"].items():
        for pair in mapping:
            if pair and pair[0] == k:
                pair[0] = j
                if len(pair) > 1 and pair[1] == k:
                    pair[1] = k  # keep the written surface as-is
                fixed_heads += 1

lem["v"] = lem.get("v", 0) + 1
idx["v"] = idx.get("v", 1) + 1
json.dump(lem, open(lem_path, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
json.dump(idx, open(idx_path, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(f"applied: {len(collapsing)} pairs collapsed, {fixed_heads} head wirings remapped | lemmas v {lem['v']} | index v {idx['v']}")
