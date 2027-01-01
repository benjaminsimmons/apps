"""The email to Ben after a release ("Build queue: the release script runs the guides review and sends the email").

This repository is public, so no address is in it. It sends only once Ben has set it up on his Mac:
- SETTINGS, `{"from": "<a Gmail address>", "to": "<where it goes>"}`;
- an app password for that Gmail account, in the Mac's Keychain under KEYCHAIN. He types it himself, into the prompt of
  `security add-generic-password -s apps-release-email -a <the Gmail address> -T /usr/bin/security -w`.
Until then, and whenever sending fails, the line it gives asks Claude to send the email instead.
"""

import json, pathlib, smtplib, subprocess
from email.message import EmailMessage

SETTINGS = pathlib.Path.home() / "Library/Application Support/apps-runner/release-email.json"
KEYCHAIN = "apps-release-email"
SITE = "https://benjaminsimmons.github.io/apps/test/"


def password(account):
    done = subprocess.run(["/usr/bin/security", "find-generic-password", "-s", KEYCHAIN, "-a", account, "-w"],
                          capture_output=True, text=True, timeout=30)
    return done.stdout.strip() if done.returncode == 0 else ""


def gmail(message, account, secret):
    with smtplib.SMTP_SSL("smtp.gmail.com", 465, timeout=30) as server:
        server.login(account, secret)
        server.send_message(message)


def send(subject, lines, url, *, site=SITE, settings=None, find_password=password, deliver=gmail):
    """Sends it; the line the release says about it. Never raises: the release is done whether or not it is sent."""
    by_hand = f"Email Ben: {' '.join(lines)}"
    path = settings or SETTINGS
    if not path.is_file():
        return by_hand
    try:
        who = json.loads(path.read_text())
        secret = find_password(who["from"])
        if not secret:
            return f"{by_hand} (not sent: no password in the Keychain under {KEYCHAIN})"
        message = EmailMessage()
        message["Subject"], message["From"], message["To"] = " ".join(subject.split()), who["from"], who["to"]
        message.set_content("\n".join([*(f"- {line}" for line in lines), "", f"Open it: {site}", f"The change: {url}"]))
        deliver(message, who["from"], secret)
    except Exception as e:   # the address and the password are never part of the line
        return f"{by_hand} (not sent: {type(e).__name__})"
    return "emailed Ben"
