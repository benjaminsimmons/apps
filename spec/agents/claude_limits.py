"""Claude's 5-hour and weekly limits, read at no token cost: every headless Claude run reports them in its stream
(`rate_limit_event` lines, from the API's own rate-limit headers), and the adapter keeps the newest reading per window
in USAGE. The runner counts Claude as running low while either window is at the limit (80% unless the Agents page
sets `claudeUsageLimit`, a percentage) and has not reset since, which moves every Claude step to Gemini first. A
refused request counts as high. The monthly cap plays no part.
"""

import json, pathlib

USAGE = pathlib.Path.home() / "Library/Application Support/apps-runner/claude-usage.json"   # beside the runner log
LIMIT = 0.8


def read(path=None):
    """The last reading, {"windows": {name: {utilization, resetsAt[, status]}}, "at": unix seconds}; no windows if none."""
    try:
        reading = json.loads(pathlib.Path(path or USAGE).read_text())
        return reading if isinstance(reading.get("windows"), dict) else {"windows": {}}
    except (OSError, ValueError, AttributeError):
        return {"windows": {}}


def record(events, path=None, now=None):
    """Adds a run's rate_limit_event lines to the reading, newest per window; writes nothing when there are none."""
    windows = {}
    for e in events:
        info = e.get("rate_limit_info") if isinstance(e, dict) and e.get("type") == "rate_limit_event" else None
        if isinstance(info, dict) and info.get("rateLimitType"):
            window = {"utilization": info.get("utilization"), "resetsAt": info.get("resetsAt")}
            if info.get("status") == "rejected":
                window["status"] = "rejected"
            windows[info["rateLimitType"]] = window
    if not windows:
        return
    reading = read(path)
    path = pathlib.Path(path or USAGE)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps({"windows": {**reading["windows"], **windows}, "at": now}))


def high_windows(reading, now, limit=LIMIT):
    """The windows at or over the limit, or refused, that have not reset by `now` (unix seconds)."""
    def high(w):
        used = w.get("utilization")
        return w.get("status") == "rejected" or (isinstance(used, (int, float)) and used >= limit)
    return [name for name, w in reading["windows"].items()
            if isinstance(w, dict) and high(w) and not (isinstance(w.get("resetsAt"), (int, float)) and w["resetsAt"] <= now)]


def limit_of(settings):
    percent = settings.get("claudeUsageLimit")
    return percent / 100 if isinstance(percent, (int, float)) and 0 < percent <= 100 else LIMIT


def with_limits(settings, now, path=None):
    """The Agents settings with Claude running low while the last reading has a window at the limit."""
    if settings.get("claudeRunningLow"):
        return settings
    return {**settings, "claudeRunningLow": True} if high_windows(read(path), now, limit_of(settings)) else settings
