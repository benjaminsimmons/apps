"""'Build queue: build all of a work order's cards, then run the tests once': cards that need each other pass in one go."""
import pathlib, sys

import pytest

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import qwen_build


def card(root, name, target, tests, code):
    path = root / "spec/cards" / name
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(f"# {name}\n\n**File:** `{target}`\n**Tests:** `{tests}`\n**Depends on:** none\n\n## Exact code\n```ts\n{code}\n```\n")
    return path


@pytest.fixture
def repo(tmp_path, monkeypatch):
    monkeypatch.setattr(qwen_build, "ROOT", tmp_path)
    monkeypatch.setattr(qwen_build, "LOG", tmp_path / "spec/runs.jsonl")
    ran = []

    def run(cmd, limit=180):   # the tests pass only once both files exist, as when one card's test needs the other's file
        ran.append(cmd)
        both = (tmp_path / "src/a.ts").exists() and (tmp_path / "src/b.ts").exists()
        if cmd.startswith("npx vitest"):
            return both, "" if both else "FAIL tests/a.test.ts: cannot find src/b.ts"
        return True, ""
    monkeypatch.setattr(qwen_build, "run", run)
    return tmp_path, ran


def test_cards_that_need_each_other_build_in_one_pass_with_one_test_run(repo):
    root, ran = repo
    a = card(root, "a.md", "src/a.ts", "tests/a.test.ts", "export const a = 1")
    b = card(root, "b.md", "src/b.ts", "tests/b.test.ts", "export const b = 2")
    assert qwen_build.build_cards([a, b]) == 0
    assert (root / "src/a.ts").read_text().strip() == "export const a = 1" and (root / "src/b.ts").exists()
    assert len([c for c in ran if c.startswith("npx vitest")]) == 1
    assert "tests/a.test.ts" in ran[0] and "tests/b.test.ts" in ran[0]


def test_a_failure_names_the_card_at_fault_and_puts_every_file_back(repo, capsys):
    root, _ = repo
    (root / "src").mkdir()
    (root / "src/a.ts").write_text("old a\n")
    a = card(root, "a.md", "src/a.ts", "tests/a.test.ts", "export const a = 1")
    c = card(root, "c.md", "src/c.ts", "tests/c.test.ts", "export const c = 3")
    assert qwen_build.build_cards([a, c]) == 1
    out = capsys.readouterr().out
    assert "AT FAULT: a.md" in out and "c.md" not in out.split("AT FAULT:")[1].splitlines()[0]
    assert (root / "src/a.ts").read_text() == "old a\n" and not (root / "src/c.ts").exists()


def test_one_card_builds_as_before(repo):
    root, _ = repo
    a = card(root, "a.md", "src/a.ts", "tests/a.test.ts", "export const a = 1")
    b = card(root, "b.md", "src/b.ts", "tests/b.test.ts", "export const b = 2")
    assert qwen_build.build_cards([b]) == 1   # alone, a's file is missing, so the tests fail
    assert qwen_build.build_cards([a, b]) == 0
