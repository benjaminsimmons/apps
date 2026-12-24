"""Tests for the agent adapters: one contract (a Job in, a Result out) for Qwen, Gemini and Claude.
Every model call is faked; no Ollama, Gemini or Claude is asked, and the real .env.local is never read.
Run: python3 -m pytest spec"""

import json, pathlib, subprocess, sys, urllib.error

import pytest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import agents
from agents import claude, contract, gemini, qwen

FAKE_KEY = "fake-gemini-key-123"
LOG_FIELDS = {"time", "agent", "role", "task", "passed", "minutes", "tokens"}
CHECK_FIELDS = {"name", "passed", "output", "at"}
COST_FIELDS = {"claudeTokens", "geminiTokens", "qwenMinutes", "qwenTokens", "claudeInputTokens", "claudeOutputTokens",
               "claudeCacheReadTokens"}


@pytest.fixture(autouse=True)
def no_real_calls(tmp_path, monkeypatch):
    """No test sees a real key or calls a real model: the environment is cleared, .env.local points at an empty
    folder, and every model call fails the test unless the test fakes it."""
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.setattr(gemini, "ENV_FILE", tmp_path / "no-env" / ".env.local")
    monkeypatch.setattr(gemini, "main_env", lambda root: tmp_path / "no-env" / "main.env.local")
    monkeypatch.setattr(gemini, "post", lambda url, body, key: pytest.fail("Gemini was called"))
    monkeypatch.setattr(claude, "call", lambda args, cwd: pytest.fail("Claude was called"))
    monkeypatch.setattr(claude, "claude_bin", lambda: "/fake/claude")
    monkeypatch.setattr(qwen.qwen_build, "ask", lambda messages: pytest.fail("Qwen was asked"))
    monkeypatch.setattr(qwen.qwen_build, "build", lambda card: pytest.fail("Qwen built a card"))


def job(role="review", prompt="Review this.", **more):
    return contract.Job(task="Add a recipe box", role=role, round=1, prompt=prompt, **more)


def gemini_reply(text="Looks right.", tokens=42):
    return {"candidates": [{"content": {"parts": [{"text": text}]}}],
            "usageMetadata": {"promptTokenCount": tokens - 2, "candidatesTokenCount": 2, "totalTokenCount": tokens}}


def claude_reply(text="Reviewed.", events=(), **usage):
    """What `claude -p --output-format stream-json` writes: one event a line, the result last."""
    usage = usage or {"input_tokens": 100, "output_tokens": 20}
    lines = [{"type": "system", "subtype": "init"}, *events, {"type": "assistant", "message": {}},
             {"type": "result", "is_error": False, "result": text, "usage": usage}]
    return "\n".join(json.dumps(line) for line in lines) + "\n"


@pytest.fixture
def fakes(monkeypatch):
    """Every agent answers; returns what each was sent."""
    sent = {}
    monkeypatch.setenv("GEMINI_API_KEY", FAKE_KEY)

    def ask(messages):
        sent["qwen"] = messages
        return "Qwen says fine.", 30, 5

    def post(url, body, key):
        sent["gemini"] = (url, body, key)
        return gemini_reply("Gemini says fine.")

    def call(args, cwd):
        sent["claude"] = (args, cwd)
        return 0, claude_reply("Claude says fine."), ""

    monkeypatch.setattr(qwen.qwen_build, "ask", ask)
    monkeypatch.setattr(gemini, "post", post)
    monkeypatch.setattr(claude, "call", call)
    return sent


# The contract and the registry

def test_every_agent_is_registered_by_name():
    assert {"qwen", "gemini", "claude", "claude-cloud"} <= set(agents.names())


def test_an_unknown_agent_name_fails_clearly():
    with pytest.raises(contract.UnknownAgent) as e:
        agents.get("nobody")
    assert "nobody" in str(e.value) and "qwen" in str(e.value)


def test_an_unknown_role_is_refused():
    with pytest.raises(ValueError, match="deploy"):
        job(role="deploy")


@pytest.mark.parametrize("name", ["qwen", "gemini", "claude"])
def test_every_adapter_returns_output_checks_and_a_log_line_through_the_same_contract(fakes, name):
    result = agents.get(name).run(job())
    assert isinstance(result, contract.Result)
    assert result.output.endswith("says fine.") and result.passed
    assert result.checks and all(set(c) == CHECK_FIELDS for c in result.checks)
    assert set(result.log) == LOG_FIELDS and set(result.cost) == COST_FIELDS
    assert result.log["agent"] == name and result.log["role"] == "review" and result.log["task"] == "Add a recipe box"
    line = contract.log_line(result)
    assert "\n" not in line and json.loads(line) == result.log


def test_swapping_the_name_in_a_lookup_swaps_the_agent(fakes):
    roles = {"review": "qwen"}
    assert agents.get(roles["review"]).run(job()).output == "Qwen says fine."
    roles["review"] = "gemini"
    assert agents.get(roles["review"]).run(job()).output == "Gemini says fine."


def test_anything_with_a_name_and_run_can_be_registered(monkeypatch):
    monkeypatch.setattr(contract, "REGISTRY", dict(contract.REGISTRY))

    class Echo:
        name = "echo"

        def run(self, j):
            return contract.result(self.name, j, j.prompt, [contract.check("echoed", True)])

    agents.register("echo", Echo)
    assert "echo" in agents.names()
    result = agents.get("echo").run(job(prompt="hello"))
    assert (result.output, result.passed, result.log["agent"]) == ("hello", True, "echo")


def test_a_result_passes_only_when_it_has_checks_and_every_one_passed():
    assert not contract.result("x", job(), "", []).passed
    assert not contract.result("x", job(), "", [contract.check("a", True), contract.check("b", False)]).passed
    assert contract.result("x", job(), "", [contract.check("a", True)]).passed


def test_a_job_without_a_prompt_sends_its_first_card(tmp_path):
    card = tmp_path / "a.md"
    card.write_text("# a card")
    assert contract.prompt_of(job(prompt="", cards=[card, tmp_path / "b.md"])) == "# a card"
    assert contract.prompt_of(job(prompt="Own words.", cards=[card])) == "Own words."


# Qwen

@pytest.fixture
def builds(monkeypatch):
    """Fakes running the checkout's own spec/qwen_build.py: {card name: exit code}, default 0; records each run."""
    ran, codes = [], {}

    def run_build(card, folder):
        ran.append((pathlib.Path(card).name, pathlib.Path(folder)))
        return codes.get(pathlib.Path(card).name, 0), f"APPLIED {pathlib.Path(card).name}'s exact code, 2s"
    monkeypatch.setattr(qwen, "run_build", run_build)
    return ran, codes


def test_qwen_builds_the_card_in_the_jobs_checkout_and_reports_the_build_as_its_check(builds, tmp_path):
    ran, _ = builds
    result = agents.get("qwen").run(job(role="build", prompt="", cards=[tmp_path / "a.md"], folder=tmp_path))
    assert ran == [("a.md", tmp_path)]
    assert result.passed and "APPLIED" in result.output and "APPLIED" in result.checks[0]["output"]
    assert result.cost["qwenMinutes"] >= 0 and result.log["minutes"] == result.cost["qwenMinutes"]


def test_qwen_builds_every_card_in_order_and_stops_at_the_first_that_fails(builds, tmp_path):
    ran, codes = builds
    cards = [tmp_path / n for n in ("a.md", "b.md", "c.md")]
    result = agents.get("qwen").run(job(role="build", cards=cards, folder=tmp_path))
    assert [name for name, _ in ran] == ["a.md", "b.md", "c.md"] and result.passed
    assert [c["name"] for c in result.checks] == ["build a.md", "build b.md", "build c.md"]
    ran.clear()
    codes["b.md"] = 1
    result = agents.get("qwen").run(job(role="build", cards=cards, folder=tmp_path))
    assert [name for name, _ in ran] == ["a.md", "b.md"] and not result.passed   # c.md may need b.md's file


def test_qwen_runs_the_runners_own_qwen_build_against_the_checkout_it_builds_in(monkeypatch, tmp_path):
    """"Build queue: the runner stops copying its own scripts into each work branch": the runner's current
    spec/qwen_build.py builds in the work order's checkout, named by APPS_CHECKOUT, so nothing is copied there."""
    seen = {}

    def fake_run(argv, cwd, env=None, **k):
        seen.update(argv=argv, cwd=cwd, env=env or {})
        return subprocess.CompletedProcess(argv, 0, "APPLIED", "")
    monkeypatch.setattr(qwen.subprocess, "run", fake_run)
    assert qwen.run_build(tmp_path / "spec/cards/a.md", tmp_path) == (0, "APPLIED")
    runner_spec = pathlib.Path(qwen.__file__).resolve().parent.parent
    assert seen["argv"][1:] == [str(runner_spec / "qwen_build.py"), str(tmp_path / "spec/cards/a.md")]
    assert seen["cwd"] == tmp_path and seen["env"]["APPS_CHECKOUT"] == str(tmp_path)


def test_qwens_tokens_for_a_build_come_from_the_runs_logged_in_its_checkout(monkeypatch, tmp_path):
    log = tmp_path / "spec/runs.jsonl"
    log.parent.mkdir()
    log.write_text(json.dumps({"card": "a.md", "prompt_tokens": 999, "output_tokens": 1}) + "\n")   # an earlier build

    def run_build(card, folder):
        with log.open("a") as f:
            for name, tokens_in, tokens_out in (("a.md", 5655, 751), ("a.md", 100, 20), ("b.md", 7, 3)):
                if name == pathlib.Path(card).name:
                    f.write(json.dumps({"card": name, "prompt_tokens": tokens_in, "output_tokens": tokens_out}) + "\n")
        return 0, "built"
    monkeypatch.setattr(qwen, "run_build", run_build)
    result = agents.get("qwen").run(job(role="build", cards=[tmp_path / "a.md", tmp_path / "b.md"], folder=tmp_path))
    assert result.cost["qwenTokens"] == 5655 + 751 + 100 + 20 + 10 and result.log["tokens"] == 6536


@pytest.mark.parametrize("code, passed", [(0, True), (3, True), (1, False), (2, False)])
def test_qwen_exit_codes_zero_and_kept_pass_and_the_rest_fail(builds, code, passed):
    builds[1]["a.md"] = code
    assert agents.get("qwen").run(job(role="fix", cards=["spec/cards/a.md"])).passed is passed


def test_qwen_cannot_build_without_a_card():
    result = agents.get("qwen").run(job(role="build"))
    assert not result.passed and "card" in result.output


def test_qwen_asks_the_model_with_the_prompt_for_other_roles(fakes):
    result = agents.get("qwen").run(job(role="test", prompt="Write the tests."))
    assert fakes["qwen"] == [{"role": "user", "content": "Write the tests."}]
    assert result.log["tokens"] == 35 and result.cost["claudeTokens"] == result.cost["geminiTokens"] == 0


def test_qwen_unreachable_is_a_failed_result_not_an_exception(monkeypatch):
    def down(messages):
        raise urllib.error.URLError("connection refused")
    monkeypatch.setattr(qwen.qwen_build, "ask", down)
    result = agents.get("qwen").run(job())
    assert not result.passed and "connection refused" in result.output


# Gemini

def test_gemini_sends_the_prompt_to_generate_content_and_counts_its_tokens(fakes):
    result = agents.get("gemini").run(job(prompt="Check the cards."))
    url, body, key = fakes["gemini"]
    assert url.endswith(f"/models/{gemini.MODEL}:generateContent") and key == FAKE_KEY
    assert body["contents"][0]["parts"][0]["text"] == "Check the cards."
    assert result.cost["geminiTokens"] == 42 and result.log["tokens"] == 42


def test_gemini_reads_the_test_key_from_env_local(monkeypatch, tmp_path):
    env = tmp_path / ".env.local"
    env.write_text(f"OTHER=1\nGEMINI_TEST_KEY='{FAKE_KEY}'\n")
    monkeypatch.setattr(gemini, "ENV_FILE", env)
    keys = []
    monkeypatch.setattr(gemini, "post", lambda url, body, key: keys.append(key) or gemini_reply())
    assert agents.get("gemini").run(job()).passed and keys == [FAKE_KEY]


def git_in(folder, *args):
    subprocess.run(["git", "-C", str(folder), *args], check=True, capture_output=True)


def test_gemini_finds_the_key_in_the_main_checkouts_env_local_from_any_worktree(monkeypatch, tmp_path):
    main, worktree = tmp_path / "apps", tmp_path / "apps-worktrees" / "work-a-task"
    main.mkdir()
    for args in (["init", "-q", "-b", "integration"], ["config", "user.name", "Test"],
                 ["config", "user.email", "test@example.invalid"], ["commit", "-q", "--allow-empty", "-m", "start"]):
        git_in(main, *args)
    git_in(main, "worktree", "add", "-q", "-b", "work-a-task", str(worktree))
    (main / ".env.local").write_text(f"GEMINI_TEST_KEY={FAKE_KEY}\n")
    assert gemini.main_checkout_env(worktree) == (main / ".env.local").resolve()
    assert gemini.main_checkout_env(main) == (main / ".env.local").resolve()
    assert gemini.main_checkout_env(tmp_path / "not-a-repo") is None
    monkeypatch.setattr(gemini, "main_env", gemini.main_checkout_env)
    monkeypatch.setattr(gemini.contract, "ROOT", worktree)
    monkeypatch.setattr(gemini, "ENV_FILE", worktree / ".env.local")
    assert gemini.gemini_key() == FAKE_KEY


def test_the_checkouts_own_env_local_comes_before_the_main_checkouts(monkeypatch, tmp_path):
    own, main = tmp_path / "own.env", tmp_path / "main.env"
    own.write_text("GEMINI_TEST_KEY=own-key\n")
    main.write_text("GEMINI_TEST_KEY=main-key\n")
    monkeypatch.setattr(gemini, "ENV_FILE", own)
    monkeypatch.setattr(gemini, "main_env", lambda root: main)
    assert gemini.gemini_key() == "own-key"
    own.unlink()
    assert gemini.gemini_key() == "main-key"


def test_gemini_without_a_key_fails_saying_so():
    result = agents.get("gemini").run(job())
    assert not result.passed and "key" in result.output.lower()


def test_gemini_key_never_appears_in_a_result_or_log_line(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", FAKE_KEY)

    def refused(url, body, key):
        raise urllib.error.URLError(f"bad request for key {key}")
    monkeypatch.setattr(gemini, "post", refused)
    result = agents.get("gemini").run(job())
    assert not result.passed and "bad request" in result.output
    assert FAKE_KEY not in repr(result) and FAKE_KEY not in contract.log_line(result)


def test_gemini_reply_without_text_fails(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", FAKE_KEY)
    monkeypatch.setattr(gemini, "post", lambda url, body, key: {"candidates": [], "usageMetadata": {"totalTokenCount": 3}})
    result = agents.get("gemini").run(job())
    assert not result.passed and result.cost["geminiTokens"] == 3


# Claude

def test_claude_runs_headless_in_the_jobs_folder_and_counts_its_tokens(fakes, tmp_path):
    result = agents.get("claude").run(job(prompt="Review the build.", folder=tmp_path))
    args, cwd = fakes["claude"]
    assert args[:6] == ["/fake/claude", "-p", "Review the build.", "--output-format", "stream-json", "--verbose"]
    assert cwd == tmp_path
    assert result.cost["claudeTokens"] == 120 and result.log["tokens"] == 120


def test_every_headless_build_or_fix_may_edit_files_without_asking(fakes, tmp_path):
    """Ben's decision, 2026-12-22: the headless run passes --permission-mode acceptEdits, so a build or fix can edit."""
    agents.get("claude").run(job(role="fix", prompt="Fix it.", folder=tmp_path))
    args, _ = fakes["claude"]
    assert args[args.index("--permission-mode") + 1] == "acceptEdits"
    agents.get("claude-cloud").run(job(role="fix", prompt="Fix it.", folder=tmp_path))
    args, _ = fakes["claude"]
    assert args[args.index("--permission-mode") + 1] == "acceptEdits"


def flag(args, name):
    """The value after a flag in a command line, or True for a flag with none; None when it is not there."""
    if name not in args:
        return None
    i = args.index(name)
    return args[i + 1] if i + 1 < len(args) and not args[i + 1].startswith("--") else True


def test_a_headless_claude_run_loads_only_what_its_step_needs(fakes, tmp_path):
    """Measured 2026-12-23 on a one-line edit: 209,852 tokens as before, 26,552 with these flags."""
    for name in ("claude", "claude-cloud"):
        agents.get(name).run(job(role="fix", prompt="Fix it.", folder=tmp_path))
        args, _ = fakes["claude"]
        assert flag(args, "--setting-sources") == "project,local"          # not Ben's own settings, hooks or CLAUDE.md
        assert flag(args, "--strict-mcp-config") is True
        assert json.loads(flag(args, "--mcp-config")) == {"mcpServers": {}}  # and no MCP servers
        assert flag(args, "--tools") == "Read,Edit,Write,Glob,Grep,Bash"     # only the built-in tools a step uses
        assert flag(args, "--append-system-prompt") == claude.HOUSE_RULES
        assert "--bare" not in args                                       # --bare signs in with an API key only, never Ben's plan


@pytest.mark.parametrize("role", ["cards", "test", "review"])
def test_a_step_that_writes_a_document_runs_claude_able_to_read_and_check_but_never_to_change_a_file(fakes, tmp_path, role):
    agents.get("claude").run(job(role=role, prompt="Write it.", folder=tmp_path))
    args, _ = fakes["claude"]
    assert flag(args, "--tools") == "Read,Glob,Grep,Bash"
    assert flag(args, "--permission-mode") == "default"     # acceptEdits would let shell file commands through
    assert set(claude.CHECK_COMMANDS) <= set(args[args.index("--allowedTools") + 1:])


@pytest.mark.parametrize("role", ["build", "fix"])
def test_a_build_or_fix_may_still_edit(fakes, tmp_path, role):
    agents.get("claude").run(job(role=role, prompt="Build it.", folder=tmp_path))
    args, _ = fakes["claude"]
    assert flag(args, "--tools") == "Read,Edit,Write,Glob,Grep,Bash" and flag(args, "--permission-mode") == "acceptEdits"


def allowed_tools(args):
    allowed = []
    for a in args[args.index("--allowedTools") + 1:]:
        if a.startswith("--"):
            break
        allowed.append(a)
    return allowed


CHECKS = ["Bash(npx tsc:*)", "Bash(npx eslint:*)", "Bash(npx vitest:*)", "Bash(npm run build)",
          "Bash(python3 spec/provenance.py)"]
CARD_BUILD = ["Bash(python3 spec/card_code.py:*)", "Bash(python3 spec/qwen_build.py:*)"]


@pytest.mark.parametrize("role", ["cards", "test", "review"])
def test_a_step_that_writes_a_document_may_run_exactly_the_check_commands_and_nothing_else(fakes, tmp_path, role):
    agents.get("claude").run(job(role=role, prompt="Review it.", folder=tmp_path))
    args, _ = fakes["claude"]
    assert allowed_tools(args) == CHECKS
    assert args.count("--allowedTools") == 1 and "--dangerously-skip-permissions" not in args


@pytest.mark.parametrize("role", ["build", "fix"])
def test_a_build_or_fix_may_also_build_its_cards_through_the_card_commands(fakes, tmp_path, role):
    """On 2026-12-23 a headless Claude build was refused `python3 spec/qwen_build.py` ("requires approval"), so it
    could only edit src/ by hand, which provenance fails."""
    agents.get("claude").run(job(role=role, prompt="Build it.", folder=tmp_path))
    args, _ = fakes["claude"]
    assert allowed_tools(args) == CHECKS + CARD_BUILD
    assert args.count("--allowedTools") == 1 and "--dangerously-skip-permissions" not in args


def test_the_house_rules_are_short_and_say_what_ben_asks_of_every_step():
    rules = claude.HOUSE_RULES
    assert len(rules) < 600
    assert "plain words" in rules and "numbered labels or codes" in rules
    assert "Done, Verified, Not done and Needs your call only when the step asks" in rules


def test_each_claude_run_leaves_its_5_hour_and_weekly_reading_for_the_runner(monkeypatch, tmp_path):
    usage = tmp_path / "claude-usage.json"
    monkeypatch.setattr(claude.claude_limits, "USAGE", usage)
    limit = {"type": "rate_limit_event", "rate_limit_info": {"status": "allowed_warning", "rateLimitType": "five_hour",
                                                             "utilization": 0.86, "resetsAt": 4102444800}}
    monkeypatch.setattr(claude, "call", lambda args, cwd: (0, claude_reply(events=[limit]), ""))
    result = agents.get("claude").run(job())
    assert result.passed and result.output == "Reviewed."
    assert json.loads(usage.read_text())["windows"] == {"five_hour": {"utilization": 0.86, "resetsAt": 4102444800}}


def test_a_claude_reply_with_no_result_line_fails_the_step(monkeypatch, tmp_path):
    monkeypatch.setattr(claude.claude_limits, "USAGE", tmp_path / "claude-usage.json")
    monkeypatch.setattr(claude, "call", lambda args, cwd: (1, '{"type": "system"}\nnot json\n', "it stopped"))
    result = agents.get("claude").run(job())
    assert not result.passed and "it stopped" in result.checks[0]["output"]


def test_claude_records_input_output_and_cache_read_tokens_apart_and_its_total_leaves_cache_reads_out(monkeypatch):
    """"Build queue: record input, output and cache-read tokens separately": a read-only step that re-reads its context
    from the cache 1.7 million times is not 1.7 million tokens of use. Writing to the cache counts as input."""
    usage = {"input_tokens": 1, "output_tokens": 2, "cache_creation_input_tokens": 3, "cache_read_input_tokens": 4000}
    monkeypatch.setattr(claude, "call", lambda args, cwd: (0, claude_reply(**usage), ""))
    result = agents.get("claude").run(job())
    assert {k: result.cost[k] for k in ("claudeInputTokens", "claudeOutputTokens", "claudeCacheReadTokens", "claudeTokens")} \
        == {"claudeInputTokens": 4, "claudeOutputTokens": 2, "claudeCacheReadTokens": 4000, "claudeTokens": 6}
    assert result.log["tokens"] == 6


def app_build(base, version, build="b1"):
    exe = base / version / build / "claude.app/Contents/MacOS/claude"
    exe.parent.mkdir(parents=True)
    exe.write_text("")
    return str(exe)


def test_claude_executable_comes_from_env_then_path_then_the_newest_desktop_app_version(monkeypatch, tmp_path):
    find = claude.find_claude
    monkeypatch.setattr(claude, "APP_VERSIONS", tmp_path)
    app_build(tmp_path, "2.1.99")
    newest = app_build(tmp_path, "2.1.354", "b8af")
    (tmp_path / "predownload-version").mkdir()
    (tmp_path / "2.2.0").mkdir()  # a version still downloading, with no executable yet
    monkeypatch.setattr(claude.shutil, "which", lambda name: "/usr/bin/claude")
    monkeypatch.setenv("CLAUDE_BIN", "/opt/claude")
    assert find() == "/opt/claude"            # CLAUDE_BIN beats PATH and the app
    monkeypatch.delenv("CLAUDE_BIN")
    assert find() == "/usr/bin/claude"        # PATH beats the app
    monkeypatch.setattr(claude.shutil, "which", lambda name: None)
    assert find() == newest                   # the app's newest version, only when neither is there


def test_claude_not_found_is_a_failed_result_naming_all_three_places(monkeypatch, tmp_path):
    monkeypatch.setattr(claude, "claude_bin", claude.find_claude)
    monkeypatch.setattr(claude, "APP_VERSIONS", tmp_path / "none")
    monkeypatch.delenv("CLAUDE_BIN", raising=False)
    monkeypatch.setattr(claude.shutil, "which", lambda name: None)
    result = agents.get("claude").run(job())
    assert not result.passed
    assert all(place in result.output for place in ("CLAUDE_BIN", "PATH", str(tmp_path / "none")))


@pytest.mark.parametrize("reply", [
    (1, "", "not logged in"),
    (1, json.dumps({"is_error": False, "result": "partial answer", "usage": {}}), ""),
    (0, json.dumps({"is_error": True, "result": "usage limit reached", "usage": {}}), ""),
    (0, "not json", ""),
    (0, "[]", ""),
    (0, '"just text"', ""),
])
def test_claude_failures_are_failed_results(monkeypatch, reply):
    monkeypatch.setattr(claude, "call", lambda args, cwd: reply)
    assert not agents.get("claude").run(job()).passed


def test_claude_missing_or_slow_is_a_failed_result(monkeypatch):
    def missing(args, cwd):
        raise FileNotFoundError("no such file: claude")
    monkeypatch.setattr(claude, "call", missing)
    assert "no such file" in agents.get("claude").run(job()).output

    def slow(args, cwd):
        raise subprocess.TimeoutExpired(args, 1)
    monkeypatch.setattr(claude, "call", slow)
    assert not agents.get("claude").run(job()).passed



def test_the_gemini_model_is_read_from_the_apps_one_setting():
    """"Build queue: tidy-up from the AI development run": the model is named once, in src/shared/gemini.ts (built
    from spec/cards/gemini.md), and the runner's Gemini adapter and the eval script read it from there."""
    import re
    app = (contract.ROOT / "src/shared/gemini.ts").read_text()
    named = re.search(r"GEMINI_MODEL = '([^']+)'", app).group(1)
    assert gemini.MODEL == named
    for script in ("spec/agents/gemini.py", "spec/agents/README.md", "scripts/gemini_eval/run_eval.py"):
        assert named not in (contract.ROOT / script).read_text(), script
