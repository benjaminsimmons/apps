"""Gemini follows the tester's walkthrough on the real screens: it opens the build in a browser, does each line, keeps a
screenshot of each and says whether the screen matches ("Build queue: Gemini's test step runs the walkthrough on the real
screens"). It starts with made-up data only (spec/walk_sample.json). A line that does not match fails the test step once, and the tester writes again knowing what the screens showed. If a
line still does not match, the app itself is probably wrong: the step passes, and the walkthrough and review say so. When the walk
could not run at all (no key, no browser, Gemini down) the step still passes, and the walkthrough says it was not tried.
"""

import base64, json, pathlib, re, socket, subprocess, time

import review_text, walk_shots, work_brief, work_prompts
from agents import contract, gemini

NAME = work_prompts.WALKED
SHOWN = "the walkthrough was followed on the screens"   # a second mismatch: shown to the reviewer and Ben, not tried again
PARTS = ("What to open", "What to do", "What you should see")
TURNS, MOST_TURNS = 8, 60   # looks at the screen for one line, and for a whole walkthrough
MATCHES, WRONG, NOT_HERE, MORE = "matches", "does not match", "cannot be tried here", "more to do"
BROWSER = pathlib.Path(__file__).resolve().parent / "walk_browser.mjs"

ASK = """You are testing a web app in a real browser by following a walkthrough, one line at a time, as a careful person would.
Everything is kept in this browser only. Planner and App Builder started with a few made-up tasks, and the other apps empty. The pages: / (all apps), planner/, builder/, menu/, exercise/, trip/, retirement/.
Before a line, make whatever else it needs (a plan, a recipe, a trip) with the app's own buttons. Links and buttons may be off screen or behind a menu: the outline lists them all.

The line to follow now, from "{part}": {line}

What you have done so far, for this line and the ones before it:
{done}

The page now ({url}), as an outline; [ref=...] names what you can act on. A screenshot is attached.
{outline}

Answer with JSON only: {{"saw": "", "verdict": "", "actions": []}}
saw: one short sentence on what the screen shows about this line.
verdict: decide it first, for this line alone. Do nothing the line does not ask for, except what it needs first. One of:
- "{matches}": the line is already done and the screen agrees with it. Every action it names, such as a reload, must be
  in the list above; every button and word it names must be what the app really shows, and a result must be on the screen now: go to the page that shows it. Then give no actions.
- "{wrong}": a button, page or result the line names is not there or is different, after you have looked where it should be. Then give no actions.
- "{not_here}": it needs something a fresh browser cannot have: a Google sign-in, a phone, another person or an agent's work. Then give no actions.
- "{more}": the line still needs something done. Only then give actions, at most four, and none that depends on a page you have not seen.
Each action is one of: {{"do": "click", "ref": "e5"}}, {{"do": "fill", "ref": "e5", "value": "text"}} (dates as YYYY-MM-DD),
{{"do": "select", "ref": "e5", "value": "the option's words"}}, {{"do": "press", "value": "Enter"}}, {{"do": "goto", "value": "planner/"}},
{{"do": "upload", "ref": "e5"}} (a small picture), {{"do": "reload"}}, {{"do": "back"}}."""


class NotRun(Exception):
    """The walk could not happen, which says nothing about the build."""


def lines_of(walkthrough):
    """Each (part, line) to follow, in order, without the tester's own Cards checked line."""
    return [(part, line) for part in PARTS for line in review_text.under(walkthrough, part) if not line.lower().startswith("cards checked")]


def free_port():
    """A port nothing uses, so a walk never waits for the browser tests or for a server an earlier run left."""
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


class Browser:
    def __init__(self, folder):
        port = free_port()
        address = f"http://localhost:{port}/"
        vite = pathlib.Path(folder) / "node_modules/.bin/vite"
        built = subprocess.run([vite, "build"], cwd=folder, capture_output=True, text=True, timeout=300)
        if built.returncode:
            raise NotRun("the build could not be made for the browser")
        self.site = subprocess.Popen([vite, "preview", "--port", str(port), "--strictPort"], cwd=folder,
                                     stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        time.sleep(2)
        if self.site.poll() is not None:
            raise NotRun("the preview of the build did not start")
        try:
            self.page = subprocess.Popen(["node", str(BROWSER), address], cwd=folder, text=True,
                                         stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
        except OSError:
            self.close()
            raise

    def ask(self, command):
        try:
            self.page.stdin.write(json.dumps(command) + "\n")
            self.page.stdin.flush()
            return json.loads(self.page.stdout.readline())
        except (OSError, ValueError):
            raise NotRun("the browser stopped") from None

    def close(self):
        """Ends the browser by closing its input, so Chrome goes with it, then the preview; either is killed if it hangs."""
        if page := getattr(self, "page", None):
            page.stdin.close()
        for process, stop in ((page, False), (getattr(self, "site", None), True)):
            if process is not None:
                if stop:
                    process.terminate()
                try:
                    process.wait(timeout=10)
                except subprocess.TimeoutExpired:
                    process.kill()


def ask_gemini(prompt, picture):
    """(Gemini's answer as a dict, the tokens used)."""
    key = gemini.gemini_key()
    if not key:
        raise NotRun("there is no Gemini key")
    body = {"contents": [{"parts": [{"text": prompt}, {"inlineData": {"mimeType": "image/jpeg", "data": base64.b64encode(picture).decode()}}]}],
            "generationConfig": {"responseMimeType": "application/json"}}
    for wait in (5, 20, 0):
        try:
            reply = gemini.post(f"{gemini.API}/{gemini.MODEL}:generateContent", body, key)
            break
        except Exception as e:   # never let the key out in an error
            if not wait:
                raise NotRun(f"Gemini did not answer: {e}".replace(key, "(the key)")[:300]) from None
            time.sleep(wait)
    tokens = reply.get("usageMetadata", {}).get("totalTokenCount", 0)
    try:
        said = json.loads(gemini.reply_text(reply))
    except ValueError:
        said = {}
    return said if isinstance(said, dict) else {}, tokens


def follow(part, line, done, browser, ask, shot, turns):
    """One line: does what it says and judges the screen. (verdict, what was seen, tokens, turns used)."""
    spent = 0
    for turn in range(1, min(TURNS, turns) + 1):
        seen = browser.ask({"look": str(shot)})
        if "error" in seen:
            raise NotRun(f"the browser could not show the page: {seen['error']}")
        said, tokens = ask(ASK.format(part=part, line=line, done="\n".join(done[-25:]) or "nothing yet", url=seen["url"],
                                      outline=seen["outline"], matches=MATCHES, wrong=WRONG, not_here=NOT_HERE, more=MORE), shot.read_bytes())
        spent += tokens
        if said.get("verdict") in (MATCHES, WRONG, NOT_HERE):
            return said["verdict"], str(said.get("saw", ""))[:300], spent, turn
        done.append(f"- saw: {said.get('saw', '')}")
        for action in (said.get("actions") or [])[:4]:
            answer = browser.ask({"act": action}) if isinstance(action, dict) else {"error": "not an action"}
            done.append(f"- {json.dumps(action)}" + (f" failed: {answer['error']}" if "error" in answer else ""))
            if "error" in answer:
                break
    if turns < TURNS:
        raise NotRun(f"it took more than {MOST_TURNS} looks at the screen")
    return WRONG, f"the line could not be finished in {TURNS} looks at the screen", spent, TURNS


def walk(walkthrough, folder, shots, browser=None, ask=ask_gemini):
    """Every line followed in order: ([(part, line, verdict, saw)], tokens). It stops at the first that does not match."""
    found, done, tokens, left = [], [], 0, MOST_TURNS
    if not lines_of(walkthrough):
        raise NotRun("its steps are not under headings that can be read")
    opened = browser or Browser(folder)
    try:
        opened.ask({"act": {"do": "goto", "value": ""}})
        for n, (part, line) in enumerate(lines_of(walkthrough), 1):
            shot = pathlib.Path(shots) / f"{n} {re.sub(r'[^A-Za-z0-9 ]+', '', line)[:60].strip()}.jpg"
            verdict, saw, spent, used = follow(part, line, done, opened, ask, shot, left)
            tokens, left = tokens + spent, left - used
            found.append((part, line, verdict, saw))
            done.append(f"- finished the line \"{line}\": {verdict}")
            if verdict == WRONG:
                break
    finally:
        opened.close()
    return found, tokens


def try_it(task, walkthrough, folder, round_, attempt):
    """For the test step: (the check, the Screenshots part to add to the walkthrough, Gemini's tokens)."""
    changed, _ = work_brief.change(folder)
    if changed and not any(name.startswith("src/") for name in changed):
        return contract.check(NAME, True, "the app did not change, so there was nothing to follow"), "", 0
    try:
        shots = walk_shots.folder_for(task, round_, attempt, folder)
        found, tokens = walk(walkthrough, folder, shots)
        address = walk_shots.link(shots)
    except (NotRun, OSError, subprocess.SubprocessError) as e:
        why = f"not tried on the screens: {e}"
        return contract.check(NAME, True, why), f"\n\n## Screenshots\nNobody has followed these steps on the screens yet: {e}.", 0
    told = "\n".join(f"- {line}: {verdict}. {saw}" for _, line, verdict, saw in found)
    right = all(v != WRONG for _, _, v, _ in found)
    return contract.check(NAME if right or attempt < 2 else SHOWN, right or attempt > 1, told), walk_shots.part(found, address, NOT_HERE, WRONG), tokens
