"""Unloads the runner's and the watcher's LaunchAgents and deletes their files (see launch_agents.py):

    python3 scripts/launchd/uninstall.py
"""

import pathlib, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import launch_agents  # noqa: E402

if __name__ == "__main__":
    print("\n".join(launch_agents.uninstall(launch_agents.Places())))
