"""Shared test setup for spec/: no test waits on the real browser-test port, which a running build may hold."""

import pathlib, sys

import pytest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import work_take


@pytest.fixture(autouse=True)
def port_4175_free(monkeypatch):
    """Port 4175 looks free; a test that needs it busy patches work_take.port_free itself."""
    monkeypatch.setattr(work_take, "port_free", lambda port: True)
