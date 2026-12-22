"""The Claude monthly cap from Planner's Agents page, as the app's src/planner/agentSettings.ts works it out: the
Claude tokens each live task's steps record in this month (UTC), and Claude counting as running low once they reach
the cap. Pure: it reads tasks and settings and changes nothing.
"""


def claude_tokens_this_month(tasks, now):
    """The Claude tokens the steps of every live task (done ones too) record in the month of `now`, an ISO time."""
    month = now[:7]
    return sum(s.get("claudeTokens") or 0 for t in tasks if not t.get("deleted")
               for s in (t.get("work") or {}).get("steps", []) if str(s.get("at", "")).startswith(month))


def with_cap(settings, tasks, now):
    """The Agents settings with Claude running low when this month's Claude tokens have reached the monthly cap."""
    cap = settings.get("claudeMonthlyCap")
    if not isinstance(cap, (int, float)) or cap <= 0 or settings.get("claudeRunningLow"):
        return settings
    return {**settings, "claudeRunningLow": True} if claude_tokens_this_month(tasks, now) >= cap else settings
