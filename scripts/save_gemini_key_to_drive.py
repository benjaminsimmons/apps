"""Save the Gemini key from .env.local into your Google Drive's hidden app data, so the apps
pick it up when you sign in with Google Drive, with nothing to type.

    python3 scripts/save_gemini_key_to_drive.py            # the test version (test-settings.json)
    python3 scripts/save_gemini_key_to_drive.py --main     # the main version (settings.json)

It reads GEMINI_TEST_KEY from .env.local, checks that Gemini accepts it, opens Google's
sign-in in your browser (you sign in yourself), and writes the key into the same hidden
settings file the apps read. The key is never printed. Stop the dev server first: this
script borrows its address, http://localhost:4190/, for Google's sign-in reply.
"""
import argparse
import json
import secrets
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import webbrowser
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

CLIENT_ID = "840422606157-jgehf3berpq98g851bgmlinvfja8jieh.apps.googleusercontent.com"
APPDATA_SCOPE = "https://www.googleapis.com/auth/drive.appdata"
DRIVE_FILES = "https://www.googleapis.com/drive/v3/files"
DRIVE_UPLOAD = "https://www.googleapis.com/upload/drive/v3/files"
GEMINI_MODELS = "https://generativelanguage.googleapis.com/v1beta/models?pageSize=1"
PORT = 4190
ENV_FILE = Path(__file__).resolve().parent.parent / ".env.local"


def read_env_key(path: Path) -> str:
    """GEMINI_TEST_KEY from a .env file, without quotes; '' when it is missing."""
    if not path.exists():
        return ""
    for line in path.read_text().splitlines():
        name, sep, value = line.partition("=")
        if sep and name.strip() == "GEMINI_TEST_KEY":
            return value.strip().strip("'\"")
    return ""


def merged_settings(current: dict, key: str, now: str) -> dict:
    return {**current, "geminiApiKey": key, "version": 1, "updatedAt": now}


def sign_in_url(client_id: str, redirect_uri: str, state: str) -> str:
    return "https://accounts.google.com/o/oauth2/v2/auth?" + urllib.parse.urlencode({
        "client_id": client_id, "redirect_uri": redirect_uri, "response_type": "token",
        "scope": APPDATA_SCOPE, "state": state, "prompt": "select_account",
    })


def call(method: str, url: str, headers: dict, body: str | None = None):
    """One request; JSON replies are parsed, others come back as text."""
    data = body.encode() if body is not None else None
    with urllib.request.urlopen(urllib.request.Request(url, data=data, headers=headers, method=method)) as reply:
        text = reply.read().decode()
        return json.loads(text) if reply.headers.get_content_type() == "application/json" and text else text


def key_works(call, key: str) -> bool:
    try:
        call("GET", GEMINI_MODELS, {"x-goog-api-key": key})
        return True
    except (OSError, urllib.error.URLError):
        return False


def save_key(call, token: str, file_name: str, key: str, now: str) -> None:
    auth = {"Authorization": "Bearer " + token}
    q = urllib.parse.quote(f"name='{file_name}' and trashed=false")
    listed = call("GET", f"{DRIVE_FILES}?q={q}&spaces=appDataFolder&fields=files(id)&pageSize=1", auth)
    files = listed.get("files", []) if isinstance(listed, dict) else []
    if files:
        file_id = files[0]["id"]
        try:
            current = json.loads(call("GET", f"{DRIVE_FILES}/{file_id}?alt=media", auth) or "{}")
        except json.JSONDecodeError:
            current = {}
        body = json.dumps(merged_settings(current if isinstance(current, dict) else {}, key, now))
        call("PATCH", f"{DRIVE_UPLOAD}/{file_id}?uploadType=media", {**auth, "Content-Type": "application/json"}, body)
    else:
        boundary = "settings" + secrets.token_hex(8)
        meta = json.dumps({"name": file_name, "parents": ["appDataFolder"], "mimeType": "application/json"})
        content = json.dumps(merged_settings({}, key, now))
        body = (f"--{boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n{meta}\r\n"
                f"--{boundary}\r\nContent-Type: application/json\r\n\r\n{content}\r\n--{boundary}--")
        call("POST", f"{DRIVE_UPLOAD}?uploadType=multipart&fields=id",
             {**auth, "Content-Type": "multipart/related; boundary=" + boundary}, body)


# The sign-in reply comes back in the address after '#', which only the browser sees, so this
# page posts it to the script and then closes itself.
REPLY_PAGE = """<!DOCTYPE html><meta charset="utf-8"><title>Saving your key</title>
<p id="m">Finishing sign-in…</p><script>
const p = new URLSearchParams(location.hash.slice(1))
if (!p.get('access_token')) { document.getElementById('m').textContent = 'Sign-in did not finish: ' + (p.get('error') || 'no reply') }
fetch('/token', { method: 'POST', body: JSON.stringify({ token: p.get('access_token') || '', state: p.get('state') || '', error: p.get('error') || '' }) })
  .then(r => r.text()).then(t => { document.getElementById('m').textContent = t })
</script>"""


def wait_for_token(state: str, open_browser: bool = True) -> str:
    got: dict = {}

    class Reply(BaseHTTPRequestHandler):
        def log_message(self, *_args):  # keep the token out of the terminal
            pass

        def do_GET(self):
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.end_headers()
            self.wfile.write(REPLY_PAGE.encode())

        def do_POST(self):
            reply = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            ok = reply.get("state") == state and reply.get("token")
            got.update(reply if ok else {"error": reply.get("error") or "the reply did not match this sign-in"})
            self.send_response(200)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.end_headers()
            self.wfile.write(("Signed in. You can close this tab; the terminal says when the key is saved." if ok
                              else "Sign-in did not finish. See the terminal.").encode())

    try:
        server = HTTPServer(("localhost", PORT), Reply)
    except OSError:
        sys.exit(f"Port {PORT} is in use. Stop the dev server, then run this again.")
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = sign_in_url(CLIENT_ID, f"http://localhost:{PORT}/", state)
    if open_browser:
        webbrowser.open(url)
        print("Sign in with Google in the browser tab that just opened…")
    else:
        print("Open this address and sign in with Google:", url, flush=True)
    deadline = time.time() + 300
    while not got and time.time() < deadline:
        time.sleep(0.5)
    server.shutdown()
    if not got.get("token"):
        sys.exit("Sign-in did not finish: " + got.get("error", "no reply within 5 minutes"))
    return got["token"]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--main", action="store_true", help="save for the main version instead of the test version")
    parser.add_argument("--no-browser", action="store_true", help="print the sign-in address instead of opening it")
    args = parser.parse_args()
    file_name = "settings.json" if args.main else "test-settings.json"
    key = read_env_key(ENV_FILE)
    if not key:
        sys.exit(f"No GEMINI_TEST_KEY in {ENV_FILE}.")
    if not key_works(call, key):
        sys.exit("Gemini did not accept the key in .env.local, so nothing was saved.")
    token = wait_for_token(secrets.token_urlsafe(16), open_browser=not args.no_browser)
    try:
        save_key(call, token, file_name, key, datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z"))
    except urllib.error.HTTPError as e:
        sys.exit(f"Drive refused the save ({e.code}).")
    print(f"Saved. Your Gemini key is in {file_name}, in your Drive's hidden app data. "
          "Sign in with Google Drive in the app and the key fills in by itself.")


if __name__ == "__main__":
    main()
