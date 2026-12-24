"""The build scripts work on the checkout APPS_CHECKOUT names, so the runner can run its own current copies against a
work order's checkout ("Build queue: the runner stops copying its own scripts into each work branch")."""

import os, pathlib, subprocess, sys

import pytest

SPEC = pathlib.Path(__file__).resolve().parent


@pytest.mark.parametrize("module", ["card_code", "provenance", "qwen_build", "qwen_model"])
def test_a_build_script_works_on_the_checkout_apps_checkout_names(module, tmp_path):
    env = {**os.environ, "APPS_CHECKOUT": str(tmp_path)}
    root = subprocess.run([sys.executable, "-c", f"import {module}; print({module}.ROOT)"], cwd=SPEC, env=env,
                          capture_output=True, text=True, check=True).stdout.strip()
    assert root == str(tmp_path.resolve())


@pytest.mark.parametrize("module", ["card_code", "provenance", "qwen_build", "qwen_model"])
def test_without_apps_checkout_a_build_script_works_on_its_own_repository(module):
    env = {k: v for k, v in os.environ.items() if k != "APPS_CHECKOUT"}
    root = subprocess.run([sys.executable, "-c", f"import {module}; print({module}.ROOT)"], cwd=SPEC, env=env,
                          capture_output=True, text=True, check=True).stdout.strip()
    assert root == str(SPEC.parent)


def test_the_provenance_trust_check_runs_the_runners_own_script_on_the_checkout():
    import work_trust
    cmd = dict(work_trust.TRUST_CHECKS)["provenance"]
    assert cmd[:2] == ["env", "APPS_CHECKOUT=."] and cmd[-1] == str(SPEC / "provenance.py")
