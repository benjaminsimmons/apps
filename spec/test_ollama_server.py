"""Starting Ollama when it is not running ("Build queue: start Ollama when Qwen builds from a brief and it is not
running"). Nothing real is started."""

import pytest

import ollama_server


@pytest.fixture
def mac(monkeypatch, tmp_path):
    """`answers` is what each look at Ollama finds, the last one repeating; `started` is what was run."""
    answers, started = [], []
    monkeypatch.setattr(ollama_server, "up", lambda: answers.pop(0) if len(answers) > 1 else answers[0])
    monkeypatch.setattr(ollama_server, "LOG", tmp_path / ".ollama/serve.log")
    monkeypatch.setattr(ollama_server.time, "sleep", lambda s: None)
    monkeypatch.setattr(ollama_server.subprocess, "Popen", lambda argv, **how: started.append((argv, how)))
    return answers, started


def test_ollama_already_running_is_left_alone(mac):
    answers, started = mac
    answers.append(True)
    assert ollama_server.ensure() and started == []


def test_ollama_is_started_once_and_outlives_the_run_that_started_it(mac):
    answers, started = mac
    answers += [False, False, False, True]
    assert ollama_server.ensure() and len(started) == 1
    argv, how = started[0]
    assert argv == ["ollama", "serve"] and how["start_new_session"] and how["env"]["OLLAMA_FLASH_ATTENTION"] == "1"


def test_ollama_that_never_answers_or_is_not_installed_is_said_to_be_down(mac, monkeypatch):
    mac[0].append(False)
    assert not ollama_server.ensure()

    def missing(*a, **k):
        raise FileNotFoundError("ollama")
    monkeypatch.setattr(ollama_server.subprocess, "Popen", missing)
    assert not ollama_server.ensure()
