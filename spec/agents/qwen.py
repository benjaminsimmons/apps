"""Qwen, the local model on Ollama, behind the agent contract.

Build and fix jobs are built from the job's brief by Qwen Code (spec/qwen_code.py). Any other role asks the model the
job's prompt. Its time goes into cost.qwenMinutes and its tokens into cost.qwenTokens.
"""

import pathlib, sys, time

from . import contract

SPEC = str(pathlib.Path(__file__).resolve().parent.parent)
if SPEC not in sys.path:
    sys.path.insert(0, SPEC)
import qwen_model  # noqa: E402  (needs spec/ on the path for its own imports)

NAME = "qwen"


class Qwen:
    name = NAME

    def run(self, job):
        start = time.monotonic()
        try:
            if job.role in ("build", "fix"):
                import qwen_code   # here, as it imports the agents itself
                return qwen_code.build(job, start) if job.brief else contract.failed(NAME, job, "a build or fix job for Qwen needs a brief")
            return self.ask(job, start)
        except Exception as e:  # Ollama down: a failed run, never a crash
            return contract.failed(NAME, job, f"Qwen could not run: {e}", contract.minutes_since(start))

    def ask(self, job, start):
        reply, tokens_in, tokens_out = qwen_model.ask([{"role": "user", "content": job.prompt}])
        spent = contract.minutes_since(start)
        checks = [contract.check("qwen replied", reply.strip(), "" if reply.strip() else "an empty reply")]
        return contract.result(NAME, job, reply, checks, spent, {"qwenMinutes": spent, "qwenTokens": tokens_in + tokens_out},
                               tokens_in + tokens_out)


contract.register(NAME, Qwen)
