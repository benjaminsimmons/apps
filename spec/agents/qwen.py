"""Qwen, the local model on Ollama, behind the agent contract.

Build and fix jobs build each of their cards in order with the job checkout's own spec/qwen_build.py (exit 0 built,
3 an earlier build kept: both pass; 4 handed off, the same first failure twice: a failed Result whose log says
"result": "handed off", so a runner can give the fix to the next agent), stopping at the first card that fails. A job
with a brief in place of cards is built by Qwen Code (spec/qwen_code.py). Any
other role asks the model the job's prompt. Its time goes into cost.qwenMinutes and its tokens into cost.qwenTokens.
"""

import json, pathlib, subprocess, sys, time
import os

from . import contract

SPEC = str(pathlib.Path(__file__).resolve().parent.parent)
if SPEC not in sys.path:
    sys.path.insert(0, SPEC)
import qwen_build  # noqa: E402  (needs spec/ on the path for its own imports)

PASSING = (0, qwen_build.KEPT)
NAME = "qwen"
BUILD_LIMIT = 3 * 3600   # seconds: qwen_build gives each card 30 minutes of tries; this only stops a hang


class Qwen:
    name = NAME

    def run(self, job):
        start = time.monotonic()
        try:
            if job.role in ("build", "fix"):
                return self.build(job, start)
            return self.ask(job, start)
        except Exception as e:  # Ollama down, a card that cannot be read: a failed run, never a crash
            return contract.failed(NAME, job, f"Qwen could not run: {e}", contract.minutes_since(start))

    def build(self, job, start):
        """Builds each card in order with the checkout's own spec/qwen_build.py, stopping at the first that fails,
        since a later card may need its file."""
        if job.brief:   # the brief way: Qwen Code finds and changes the code itself
            import qwen_code
            return qwen_code.build(job, start)
        if not job.cards:
            return contract.failed(NAME, job, "a build or fix job for Qwen needs a card or a brief")
        folder, outputs, checks, tokens, code = pathlib.Path(job.folder), [], [], 0, 0
        log = folder / "spec" / "runs.jsonl"
        cards = list(map(pathlib.Path, job.cards))
        before = log_size(log)
        code, output = run_build(cards, folder)   # all together ("Build queue: build all of a work order's cards, then run the tests once")
        outputs.append(output)
        checks.append(contract.check("build " + ", ".join(c.name for c in cards), code in PASSING, output))
        tokens += sum(tokens_logged(log, c.name, before) for c in cards)
        spent = contract.minutes_since(start)
        result = contract.result(NAME, job, "\n".join(outputs), checks, spent, {"qwenMinutes": spent, "qwenTokens": tokens},
                                 tokens)
        if code == qwen_build.HANDED_OFF:
            result.log["result"] = "handed off"
        return result

    def ask(self, job, start):
        reply, tokens_in, tokens_out = qwen_build.ask([{"role": "user", "content": contract.prompt_of(job)}])
        spent = contract.minutes_since(start)
        checks = [contract.check("qwen replied", reply.strip(), "" if reply.strip() else "an empty reply")]
        return contract.result(NAME, job, reply, checks, spent, {"qwenMinutes": spent, "qwenTokens": tokens_in + tokens_out},
                               tokens_in + tokens_out)


def run_build(cards, folder):
    """(exit code, output) of the runner's own current spec/qwen_build.py building the cards together in the work
    order's checkout, which APPS_CHECKOUT names, so nothing is copied into the checkout ("Build queue: the runner stops
    copying its own scripts into each work branch")."""
    folder = pathlib.Path(folder)
    script = pathlib.Path(__file__).resolve().parent.parent / "qwen_build.py"
    cards = [cards] if isinstance(cards, (str, pathlib.Path)) else cards
    done = subprocess.run([sys.executable, str(script), *map(str, cards)], cwd=folder, env={**os.environ, "APPS_CHECKOUT": str(folder)},
                          capture_output=True, text=True, timeout=BUILD_LIMIT)
    return done.returncode, done.stdout + done.stderr


def log_size(log):
    return log.stat().st_size if log.exists() else 0


def tokens_logged(log, card_name, since):
    """The prompt and output tokens of the attempts logged for the card in spec/runs.jsonl after `since` bytes."""
    if not log.exists():
        return 0
    with log.open("rb") as f:
        f.seek(since)
        lines = f.read().decode().splitlines()
    entries = [json.loads(line) for line in lines if line.strip()]
    return sum((e.get("prompt_tokens") or 0) + (e.get("output_tokens") or 0) for e in entries if e.get("card") == card_name)


contract.register(NAME, Qwen)
