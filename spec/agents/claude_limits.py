"""Claude's 5-hour and weekly limits, read at no token cost: every headless Claude run reports them in its stream
(`rate_limit_event` lines, from the API's own rate-limit headers), and the adapter keeps the newest reading per window
in USAGE. The runner counts Claude as running low while either window is at the limit (80% unless the Agents page
sets `claudeUsageLimit`, a percentage) and has not reset since, which moves every Claude step to Gemini first. A
refused request counts as high. The monthly cap plays no part. The stream gives no figure until a limit is close, so
`poll` also asks `claude -p /usage`, which spends no tokens, at most every POLL_EVERY seconds. Claude also counts as
running low once the weekly figure passes the day's allowance: the day of the week times DAY_SHARE, counted from the
weekly reset, or the figure Ben set on the Agents page for today, until midnight.
"""

import datetime, json, pathlib, re, subprocess
from zoneinfo import ZoneInfo

USAGE = pathlib.Path.home() / "Library/Application Support/apps-runner/claude-usage.json"   # beside the runner log
LIMIT = 0.8
POLL_EVERY = 600
A_RESET = 1799211600   # one of the weekly resets: every Wednesday at 05:00 UTC, 3 pm in Brisbane
DAY_SHARE, WEEK = 14, 7 * 86400   # each day of the week may use 14% more of the weekly limit
USAGE_LINES = {"five_hour": r"Current session: (\d+)% used.*?resets (\w{3} \d+) at (\d+(?::\d+)?[ap]m) \(([^)]+)\)",
               "seven_day": r"Current week \(all models\): (\d+)% used.*?resets (\w{3} \d+) at (\d+(?::\d+)?[ap]m) \(([^)]+)\)"}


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
            if window["utilization"] is None:   # no figure far from a limit: keep the last one, from /usage
                window["utilization"] = read(path)["windows"].get(info["rateLimitType"], {}).get("utilization")
            if info.get("status") == "rejected":
                window["status"] = "rejected"
            windows[info["rateLimitType"]] = window
    if not windows:
        return
    reading = read(path)
    path = pathlib.Path(path or USAGE)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps({**reading, "windows": {**reading["windows"], **windows}, "at": now}))


def parse_usage(text, now):
    """Each window's share used and reset time (unix seconds) from the text of `claude -p /usage`; {} if none."""
    windows = {}
    for name, pattern in USAGE_LINES.items():
        m = re.search(pattern, text)
        if not m:
            continue
        zone, year = ZoneInfo(m[4]), datetime.datetime.fromtimestamp(now, datetime.timezone.utc).year
        clock = m[3] if ":" in m[3] else m[3][:-2] + ":00" + m[3][-2:]
        for y in (year, year + 1):   # a reset in early January read in late December
            at = datetime.datetime.strptime(f"{m[2]} {y} {clock}", "%b %d %Y %I:%M%p").replace(tzinfo=zone).timestamp()
            if at > now - 86400:
                break
        windows[name] = {"utilization": int(m[1]) / 100, "resetsAt": int(at)}
    return windows


def ask_usage(argv):
    return subprocess.run(argv, capture_output=True, text=True, timeout=60).stdout


def poll(path=None, now=None, run=None, claude=None):
    """Asks `claude -p /usage` for both windows unless asked in the last POLL_EVERY seconds; a failure changes nothing."""
    reading = read(path)
    if claude is None or now - reading.get("polledAt", 0) < POLL_EVERY:
        return
    try:
        windows = parse_usage(json.loads((run or ask_usage)([claude, "-p", "/usage", "--output-format", "json"])).get("result", ""), now)
    except (OSError, ValueError, subprocess.SubprocessError, AttributeError):
        return
    if windows:
        path = pathlib.Path(path or USAGE)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps({**reading, "windows": {**reading["windows"], **windows}, "at": now, "polledAt": now}))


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


def local_date(seconds):
    return datetime.datetime.fromtimestamp(seconds).date()


def day_allowance(settings, now, week_resets_at=None):
    """The percentage of the weekly limit Claude may have used by tonight: Ben's figure for today if he set one, else the
    day of the week times DAY_SHARE, counted from the week's start (its reset, a week before `week_resets_at`), or with no
    reset known, the last Wednesday at 05:00 UTC ("Planner: allow Claude a share of its weekly limit each day")."""
    own = settings.get("claudeDayAllowance")
    if isinstance(own, dict) and own.get("date") == local_date(now).isoformat() and isinstance(own.get("percent"), int) \
            and 1 <= own["percent"] <= 100:
        return own["percent"]
    if isinstance(week_resets_at, (int, float)):
        start = week_resets_at - WEEK if week_resets_at > now else week_resets_at
    else:
        start = now - (now - A_RESET) % WEEK
    day = (local_date(now) - local_date(start)).days + 1
    return min(max(day, 1), 7) * DAY_SHARE


def over_the_day(settings, reading, now):
    """True when the weekly figure, read since the week last reset, passes the day's allowance."""
    week = reading["windows"].get("seven_day")
    if not isinstance(week, dict) or not isinstance(week.get("utilization"), (int, float)):
        return False
    resets = week.get("resetsAt")
    if isinstance(resets, (int, float)) and resets <= now:
        return False   # read before the reset: this week's use is not known yet
    return week["utilization"] * 100 > day_allowance(settings, now, resets)


def with_limits(settings, now, path=None):
    """The Agents settings with Claude running low while the last reading has a window at the limit, or the weekly
    figure is past the day's allowance."""
    if settings.get("claudeRunningLow"):
        return settings
    reading = read(path)
    low = high_windows(reading, now, limit_of(settings)) or over_the_day(settings, reading, now)
    return {**settings, "claudeRunningLow": True} if low else settings
