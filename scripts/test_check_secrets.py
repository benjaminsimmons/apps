"""Tests for check_secrets.py. Every secret here is made up, and each is built from pieces
so that this file does not itself trip the check."""
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from check_secrets import findings, blocked_name  # noqa: E402

GOOGLE_KEY = "AI" + "za" + "Sy" + "A" * 33
GOOGLE_BOUND_KEY = "A" + "Q." + "Ab8RN6" + "f" * 44
OAUTH_SECRET = "GOC" + "SPX-" + "b" * 28
GITHUB_TOKEN = "gh" + "p_" + "c" * 36
AWS_KEY = "AK" + "IA" + "D" * 16
PRIVATE_KEY = "-----BEGIN " + "RSA PRIVATE KEY-----"
ANTHROPIC_KEY = "sk-" + "ant-" + "e" * 40


def kinds(text: str) -> list[str]:
    return [kind for _, kind in findings(text)]


def test_each_kind_of_secret_is_found():
    assert kinds(f"key = '{GOOGLE_KEY}'") == ["Google API key"]
    assert kinds(f"pasted {GOOGLE_BOUND_KEY} here") == ["Google API key"]
    assert kinds(f"secret: {OAUTH_SECRET}") == ["Google OAuth client secret"]
    assert kinds(f"token={GITHUB_TOKEN}") == ["GitHub token"]
    assert kinds(f"id {AWS_KEY}") == ["AWS access key"]
    assert kinds(PRIVATE_KEY) == ["private key"]
    assert kinds(f"ANTHROPIC_API_KEY={ANTHROPIC_KEY}") == ["Anthropic or OpenAI key"]


def test_a_long_value_given_to_a_key_name_is_found():
    assert kinds("VITE_GEMINI_TEST_KEY=" + "Zx9" * 12) == ["value assigned to a secret name"]
    assert kinds('const apiToken = "' + "q7W" * 8 + '"') == ["value assigned to a secret name"]


def test_line_numbers_are_reported():
    assert findings("first\nsecond " + AWS_KEY + "\n") == [(2, "AWS access key")]


def test_ordinary_code_passes():
    assert kinds("export const GEMINI_KEY = 'apps:gemini-key'") == []
    assert kinds("export const GOOGLE_CLIENT_ID = '840422606157-abc.apps.googleusercontent.com'") == []
    assert kinds("headers: { Authorization: `Bearer ${token}` }") == []
    assert kinds("VITE_GEMINI_TEST_KEY=") == []
    assert kinds("'#access_token=fake-token&expires_in=3599'") == []


def test_a_line_marked_as_allowed_passes():
    assert kinds(f"{GOOGLE_KEY}  # secret-check: allow") == []


def test_env_files_are_blocked_but_the_example_is_not():
    assert blocked_name(".env")
    assert blocked_name(".env.local")
    assert blocked_name("tools/.env.production")
    assert not blocked_name(".env.example")
    assert not blocked_name("src/environment.ts")


def git(repo: Path, *args: str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(["git", "-C", str(repo), *args], capture_output=True, text=True)


def run_check(repo: Path, *args: str) -> subprocess.CompletedProcess[str]:
    script = Path(__file__).parent / "check_secrets.py"
    return subprocess.run([sys.executable, str(script), *args], cwd=repo, capture_output=True, text=True)


def test_staged_secret_blocks_the_commit_and_is_not_printed(tmp_path: Path):
    git(tmp_path, "init", "-q")
    (tmp_path / "config.ts").write_text(f"export const k = '{GOOGLE_KEY}'\n")
    git(tmp_path, "add", "config.ts")
    result = run_check(tmp_path)
    assert result.returncode == 1
    assert "config.ts:1: Google API key" in result.stdout
    assert GOOGLE_KEY not in result.stdout + result.stderr


def test_staged_env_file_blocks_the_commit(tmp_path: Path):
    git(tmp_path, "init", "-q")
    (tmp_path / ".env.local").write_text("NOTHING=1\n")
    git(tmp_path, "add", "-f", ".env.local")
    result = run_check(tmp_path)
    assert result.returncode == 1
    assert ".env.local: an environment file" in result.stdout


def test_the_staged_version_is_checked_not_the_working_copy(tmp_path: Path):
    git(tmp_path, "init", "-q")
    target = tmp_path / "a.txt"
    target.write_text(AWS_KEY + "\n")
    git(tmp_path, "add", "a.txt")
    target.write_text("clean now\n")
    assert run_check(tmp_path).returncode == 1


def test_clean_staged_files_pass(tmp_path: Path):
    git(tmp_path, "init", "-q")
    (tmp_path / "ok.ts").write_text("export const x = 1\n")
    git(tmp_path, "add", "ok.ts")
    result = run_check(tmp_path)
    assert result.returncode == 0, result.stdout


def test_all_mode_checks_every_tracked_file(tmp_path: Path):
    git(tmp_path, "init", "-q")
    (tmp_path / "old.md").write_text(f"token {GITHUB_TOKEN}\n")
    git(tmp_path, "add", "old.md")
    git(tmp_path, "-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-qm", "x", "--no-verify")
    assert run_check(tmp_path).returncode == 0  # nothing staged
    result = run_check(tmp_path, "--all")
    assert result.returncode == 1
    assert "old.md:1: GitHub token" in result.stdout
