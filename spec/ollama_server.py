"""Ollama, the program that runs Qwen on this Mac. It does not start by itself after a restart, so the build from a
brief (qwen_code.py) and the card queue (run_queue.py) call ensure() before they ask the model something."""

import os, pathlib, subprocess, time, urllib.request

URL = "http://localhost:11434"
LOG = pathlib.Path.home() / ".ollama/serve.log"
WAIT = 60   # seconds
SETTINGS = {"OLLAMA_CONTEXT_LENGTH": "65536", "OLLAMA_FLASH_ATTENTION": "1", "OLLAMA_KV_CACHE_TYPE": "q8_0"}


def up():
    try:
        urllib.request.urlopen(URL + "/api/version", timeout=2).close()
        return True
    except OSError:
        return False


def ensure():
    """Whether Ollama is running, after starting it if it was not. It keeps running when the caller ends."""
    if up():
        return True
    try:
        LOG.parent.mkdir(exist_ok=True)
        with open(LOG, "a") as log:
            subprocess.Popen(["ollama", "serve"], env={**os.environ, **SETTINGS}, stdin=subprocess.DEVNULL, stdout=log, stderr=log,
                             start_new_session=True)
    except OSError:   # not installed, or not on the PATH
        return False
    for _ in range(WAIT):
        if up():
            return True
        time.sleep(1)
    return False
