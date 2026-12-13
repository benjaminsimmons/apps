"""Tests for save_gemini_key_to_drive.py. Every key and token here is made up. No Google calls:
Drive and Gemini are replaced by a fake `call` function."""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from save_gemini_key_to_drive import (  # noqa: E402
    DRIVE_FILES, DRIVE_UPLOAD, GEMINI_MODELS, merged_settings, read_env_key, save_key, sign_in_url, key_works,
)


def test_reads_the_key_from_env_local(tmp_path):
    env = tmp_path / ".env.local"
    env.write_text("# a comment\nOTHER=1\nGEMINI_TEST_KEY = 'made-up-key' \n")
    assert read_env_key(env) == "made-up-key"
    env.write_text('GEMINI_TEST_KEY="made-up-key"\n')
    assert read_env_key(env) == "made-up-key"
    env.write_text("OTHER=1\n")
    assert read_env_key(env) == ""
    assert read_env_key(tmp_path / "missing") == ""


def test_merge_keeps_other_settings():
    merged = merged_settings({"fromAnotherApp": 1, "geminiApiKey": "old"}, "made-up-key", "2027-01-04T09:00:00.000Z")
    assert merged == {"fromAnotherApp": 1, "geminiApiKey": "made-up-key", "version": 1, "updatedAt": "2027-01-04T09:00:00.000Z"}


def test_sign_in_asks_only_for_the_hidden_app_folder():
    url = sign_in_url("made-up-client", "http://localhost:4190/", "made-up-state")
    assert "scope=https%3A%2F%2Fwww.googleapis.com%2Fauth%2Fdrive.appdata&" in url
    assert "response_type=token" in url and "state=made-up-state" in url
    assert "redirect_uri=http%3A%2F%2Flocalhost%3A4190%2F" in url


class FakeGoogle:
    def __init__(self, existing):
        self.existing = existing
        self.calls = []

    def __call__(self, method, url, headers, body=None):
        self.calls.append((method, url, headers, body))
        if url.startswith(DRIVE_FILES + "?q="):
            return {"files": [] if self.existing is None else [{"id": "file-1"}]}
        if url == DRIVE_FILES + "/file-1?alt=media":
            return json.dumps(self.existing)
        if url.startswith(DRIVE_UPLOAD):
            return {"id": "file-1"}
        if url == GEMINI_MODELS:
            return {"models": []}
        raise AssertionError(url)


def test_updates_an_existing_settings_file():
    google = FakeGoogle({"fromAnotherApp": 1})
    save_key(google, "made-up-token", "test-settings.json", "made-up-key", "2027-01-04T09:00:00.000Z")
    method, url, headers, body = google.calls[-1]
    assert (method, url) == ("PATCH", DRIVE_UPLOAD + "/file-1?uploadType=media")
    assert headers["Authorization"] == "Bearer made-up-token"
    assert json.loads(body) == {"fromAnotherApp": 1, "geminiApiKey": "made-up-key", "version": 1, "updatedAt": "2027-01-04T09:00:00.000Z"}
    listing = google.calls[0][1]
    assert "spaces=appDataFolder" in listing and "test-settings.json" in listing


def test_creates_the_file_in_the_hidden_app_folder():
    google = FakeGoogle(None)
    save_key(google, "made-up-token", "settings.json", "made-up-key", "2027-01-04T09:00:00.000Z")
    method, url, headers, body = google.calls[-1]
    assert (method, url) == ("POST", DRIVE_UPLOAD + "?uploadType=multipart&fields=id")
    assert headers["Content-Type"].startswith("multipart/related; boundary=")
    assert '"parents": ["appDataFolder"]' in body and '"name": "settings.json"' in body
    assert '"geminiApiKey": "made-up-key"' in body


def test_key_check_sends_the_key_only_in_a_header():
    google = FakeGoogle(None)
    assert key_works(google, "made-up-key") is True
    method, url, headers, _ = google.calls[0]
    assert url == GEMINI_MODELS and "made-up-key" not in url
    assert headers == {"x-goog-api-key": "made-up-key"}

    def refuse(*_args, **_kwargs):
        raise OSError("400")
    assert key_works(refuse, "made-up-key") is False
