import json, os, sys

sys.stdout.reconfigure(encoding="utf-8")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
lem = json.load(open(os.path.join(ROOT, "app", "data", "lemmas.json"), encoding="utf-8"))
idx = json.load(open(os.path.join(ROOT, "app", "data", "audio", "index.json"), encoding="utf-8"))

pairs = []
for w, meta in lem["words"].items():
    rd = meta[0]
    if rd and rd in lem["words"] and rd != w:
        pairs.append((w, rd, w in idx["w"], rd in idx["w"]))
print(f"spelling-variant duplicate pairs remaining: {len(pairs)}")
for a, b, aa, ab in sorted(pairs):
    print(f"  {a} <-> {b} | audio: {a}={aa}, {b}={ab}")
