"""The build queue's agents, each behind one contract (see contract.py and README.md), so they can be swapped.

    import agents
    result = agents.get("qwen").run(agents.Job(task="...", role="build", cards=["spec/cards/a.md"]))
    print(agents.log_line(result))
"""

from .contract import Job, Result, UnknownAgent, get, log_line, names, register  # noqa: F401
from . import claude, claude_cloud, gemini, qwen  # noqa: F401,E402  (each registers itself)
