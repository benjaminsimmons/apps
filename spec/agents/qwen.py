"""Qwen, the local model on Ollama, behind the agent contract.

Build and fix jobs build their card with spec/qwen_build.py (exit 0 built, 3 an earlier build kept: both pass;
4 handed off, the same first failure twice: a failed Result whose log says "result": "handed off", so a runner can
give the fix to the next agent); any other role asks the model the job's prompt. Its time goes into cost.qwenMinutes.
"""

import contextlib, json, io, pathlib, sys, time

from . import contract

SPEC = str(pathlib.Path(__file__).resolve().parent.parent)
if SPEC not in sys.path:
    sys.path.insert(0, SPEC)
import qwen_build  # noqa: E402  (needs spec/ on the path for its own imports)

PASSING = (0, qwen_build.KEPT)
NAME = "qwen"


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
        if not job.card:
            return contract.failed(NAME, job, "a build or fix job for Qwen needs a card")
        printed, before = io.StringIO(), log_size()
        with contextlib.redirect_stdout(printed):
            code = qwen_build.build(job.card)
        output = printed.getvalue()
        checks = [contract.check(f"build {pathlib.Path(job.card).name}", code in PASSING, output)]
        spent, tokens = contract.minutes_since(start), tokens_logged(pathlib.Path(job.card).name, before)
        result = contract.result(NAME, job, output, checks, spent, {"qwenMinutes": spent, "qwenTokens": tokens}, tokens)
        if code == qwen_build.HANDED_OFF:
            result.log["result"] = "handed off"
        return result

    def ask(self, job, start):
        reply, tokens_in, tokens_out = qwen_build.ask([{"role": "user", "content": contract.prompt_of(job)}])
        spent = contract.minutes_since(start)
        checks = [contract.check("qwen replied", reply.strip(), "" if reply.strip() else "an empty reply")]
        return contract.result(NAME, job, reply, checks, spent, {"qwenMinutes": spent, "qwenTokens": tokens_in + tokens_out},
                               tokens_in + tokens_out)


def log_size():
    return qwen_build.LOG.stat().st_size if qwen_build.LOG.exists() else 0


def tokens_logged(card_name, since):
    """The prompt and output tokens of the attempts qwen_build logged for the card in spec/runs.jsonl after `since` bytes."""
    if not qwen_build.LOG.exists():
        return 0
    with qwen_build.LOG.open("rb") as f:
        f.seek(since)
        lines = f.read().decode().splitlines()
    entries = [json.loads(line) for line in lines if line.strip()]
    return sum((e.get("prompt_tokens") or 0) + (e.get("output_tokens") or 0) for e in entries if e.get("card") == card_name)


contract.register(NAME, Qwen)
