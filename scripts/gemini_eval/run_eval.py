"""Score the apps' real Gemini prompts on made-up cases, with the developer's own key.

Run by hand only (never from the tests): python3 scripts/gemini_eval/run_eval.py [--feature booking] [--label name]
The key is read from GEMINI_TEST_KEY in the git-ignored .env.local and is never printed.
Each run appends one line per case to review/gemini-results.jsonl: the prompt as sent, the reply, what the
app's own parser made of it, the score, seconds and tokens.
"""
import argparse
import json
import subprocess
import time
import urllib.error
import urllib.request
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).parent
MODEL = __import__("re").search(r"GEMINI_MODEL = '([^']+)'",
                                (Path(__file__).resolve().parents[2] / "src/shared/gemini.ts").read_text()).group(1)  # the apps' one setting
RESULTS = ROOT / "review" / "gemini-results.jsonl"


def key() -> str:
    for line in (ROOT / ".env.local").read_text().splitlines():
        if line.startswith("GEMINI_TEST_KEY="):
            return line.split("=", 1)[1].strip()
    raise SystemExit("GEMINI_TEST_KEY is not set in .env.local")


def bridge(mode: str, feature: str, text: str) -> dict:
    out = subprocess.run(
        ["node", "--experimental-strip-types", "--no-warnings", str(HERE / "app_prompts.ts"), mode, feature],
        input=json.dumps({"text": text}), capture_output=True, text=True, cwd=ROOT, check=True)
    return json.loads(out.stdout)


def ask(prompt: str, api_key: str, config: dict) -> tuple[str, float, dict]:
    body = {"contents": [{"parts": [{"text": prompt}]}]}
    if config:
        body["generationConfig"] = config
    req = urllib.request.Request(
        f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent",
        data=json.dumps(body).encode(), method="POST",
        headers={"Content-Type": "application/json", "x-goog-api-key": api_key})
    start = time.time()
    try:
        with urllib.request.urlopen(req, timeout=60) as res:
            data = json.load(res)
    except urllib.error.HTTPError as e:
        return f"HTTP {e.code}: {json.load(e).get('error', {}).get('message', '')}", time.time() - start, {}
    text = "".join(p.get("text", "") for p in data.get("candidates", [{}])[0].get("content", {}).get("parts", []))
    return text, time.time() - start, data.get("usageMetadata", {})


def score(feature: str, parsed, expect: dict) -> tuple[float, list[str]]:
    """The share of expected fields the app ended up with, and what was missed."""
    missed = []
    if feature == "booking":
        if expect.get("nothing"):
            ok = parsed is None or not any(parsed.get(k) for k in ("date", "ref", "title"))
            return (1.0, []) if ok else (0.0, ["invented a booking"])
        parsed = parsed or {}
        for k in ("type", "date", "time", "ref"):
            if parsed.get(k) != expect[k]:
                missed.append(f"{k}: got {parsed.get(k)!r}, wanted {expect[k]!r}")
        if expect["place_has"].lower() not in str(parsed.get("place", "")).lower():
            missed.append(f"place: got {parsed.get('place')!r}")
        return (5 - len(missed)) / 5, missed
    if feature == "steps":
        n = len(parsed or [])
        if not expect["min"] <= n <= expect["max"]:
            missed.append(f"{n} steps")
        if any(s[:2].strip(".)- ").isdigit() for s in parsed or []):
            missed.append("numbering left in a step")
        return (2 - len(missed)) / 2, missed
    if feature == "draft":
        if not parsed or not parsed.get("items"):
            return 0.0, ["no plan"]
        days = {i["day"] for i in parsed["items"]}
        if len(days) < expect["min_days"]:
            missed.append(f"{len(days)} days, wanted at least {expect['min_days']}")
        if parsed.get("skipped", 0):
            missed.append(f"{parsed['skipped']} items dropped")
        return (2 - len(missed)) / 2, missed
    raise ValueError(feature)


def main() -> None:
    a = argparse.ArgumentParser()
    a.add_argument("--feature", action="append")
    a.add_argument("--label", default="current prompt")
    a.add_argument("--config", default="{}", help="generationConfig as JSON, to try a setting")
    a.add_argument("--gap", type=float, default=4.0, help="seconds between calls, to stay within the free tier")
    args = a.parse_args()
    cases = json.loads((HERE / "cases.json").read_text())
    api_key, config = key(), json.loads(args.config)
    RESULTS.parent.mkdir(exist_ok=True)
    for feature in args.feature or list(cases):
        total = 0.0
        for case in cases[feature]:
            prompt = bridge("prompt", feature, case["text"])["prompt"]
            reply, seconds, usage = ask(prompt, api_key, config)
            parsed = bridge("parse", feature, reply)["parsed"]
            s, missed = score(feature, parsed, case["expect"])
            total += s
            row = {"time": datetime.now().isoformat(timespec="seconds"), "label": args.label, "feature": feature,
                   "case": case["name"], "model": MODEL, "config": config, "prompt": prompt, "reply": reply,
                   "parsed": parsed, "score": s, "missed": missed, "seconds": round(seconds, 2),
                   "prompt_tokens": usage.get("promptTokenCount"), "output_tokens": usage.get("candidatesTokenCount"),
                   "thinking_tokens": usage.get("thoughtsTokenCount")}
            with RESULTS.open("a") as f:
                f.write(json.dumps(row) + "\n")
            print(f"{feature:8} {case['name']:38} {s:4.2f} {seconds:5.1f}s {'; '.join(missed)}")
            time.sleep(args.gap)
        print(f"{feature}: {total / len(cases[feature]):.0%} over {len(cases[feature])} cases ({args.label})")


if __name__ == "__main__":
    main()
