"""Claude Code running inside a Claude cloud session, behind the agent contract, as `claude-cloud`.

It is the `claude` adapter (claude.py: `claude -p <prompt> --output-format stream-json` in the job's folder) under its own
name, so a work order shows the step was done in the cloud; its tokens still go into cost.claudeTokens.
In the cloud there is no Qwen, so the cloud runner gives Qwen's roles (the brief, build and typing, fix) to this agent.
"""

from . import claude, contract

NAME = "claude-cloud"


class ClaudeCloud:
    name = NAME

    def run(self, job):
        result = claude.Claude().run(job)
        result.log["agent"] = NAME
        return result


contract.register(NAME, ClaudeCloud)
