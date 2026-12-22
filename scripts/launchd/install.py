"""Installs the runner's and the watcher's LaunchAgents (see launch_agents.py):

    python3 scripts/launchd/install.py --planner "<Ben's Planner file>"
"""

import argparse, pathlib, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import launch_agents  # noqa: E402

if __name__ == "__main__":
    p = argparse.ArgumentParser(description="Install the apps runner and Planner watcher LaunchAgents.")
    p.add_argument("--planner", required=True, type=pathlib.Path, help="Ben's Planner file, read by both")
    said = launch_agents.install(launch_agents.Places(), p.parse_args().planner.expanduser())
    print("\n".join(said))
    sys.exit(1 if any(line.startswith(("failed", "no Gemini key")) for line in said) else 0)
