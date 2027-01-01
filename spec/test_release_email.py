"""Tests for the email after a release: made-up addresses, and nothing is sent. Run: python3 -m pytest spec"""

import json, pathlib, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import release_email


def sent(tmp_path, *, secret="s3cret", deliver=None, setup=True):
    path, out = tmp_path / "release-email.json", []
    if setup:
        path.write_text(json.dumps({"from": "a@example.com", "to": "b@example.com"}))
    said = release_email.send("Test build 9:\nCopy a list", ["Copy a list.", "Faster."], "https://example.invalid/9", settings=path,
                              find_password=lambda account: secret, deliver=deliver or (lambda *args: out.append(args)))
    return said, out


def test_it_sends_what_the_release_brings_with_the_links(tmp_path):
    said, out = sent(tmp_path)
    message, account, secret = out[0]
    assert said == "emailed Ben" and (account, secret) == ("a@example.com", "s3cret")
    assert (message["To"], message["Subject"]) == ("b@example.com", "Test build 9: Copy a list")
    assert "- Copy a list.\n- Faster.\n" in message.get_content() and "https://example.invalid/9" in message.get_content()


def test_not_set_up_it_asks_claude_to_send_it(tmp_path):
    assert sent(tmp_path, setup=False) == ("Email Ben: Copy a list. Faster.", [])
    said, out = sent(tmp_path, secret="")
    assert said.startswith("Email Ben: ") and "Keychain" in said and out == []


def test_a_failure_never_stops_the_release_or_says_the_password_or_address(tmp_path):
    def broken(message, account, secret):
        raise OSError(f"refused {account} {secret}")
    said, _ = sent(tmp_path, deliver=broken)
    assert said.startswith("Email Ben: ") and "OSError" in said and "s3cret" not in said and "example.com" not in said
