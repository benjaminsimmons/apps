"""The build queue tells Ben when it keeps failing, once, and when it works again. No notification is shown here."""

import pathlib, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import queue_trouble


def test_it_says_so_once_after_three_failures_in_a_row_and_again_when_it_works():
    said = []
    trouble = queue_trouble.Trouble(said.append)
    for _ in range(5):
        trouble.pass_failed(OSError("could not read planner.json: the Mac's copy is cut short"))
    assert said == ["Stuck: could not read planner.json: the Mac's copy is cut short. Open Planner and press Sync."]
    trouble.pass_worked()
    trouble.pass_worked()
    assert said[1:] == ["Working again."]


def test_one_bad_pass_says_nothing_and_a_good_one_starts_the_count_again():
    said = []
    trouble = queue_trouble.Trouble(said.append)
    for _ in range(3):
        trouble.pass_failed(ValueError("x"))
        trouble.pass_failed(ValueError("x"))
        trouble.pass_worked()
    assert said == []


def test_the_text_is_handed_over_as_a_word_of_its_own_and_a_failed_notification_is_ignored():
    ran = []
    queue_trouble.notify('a "quoted" reason', run=lambda argv, **k: ran.append(argv))
    assert ran[0][-2:] == ["Build queue", 'a "quoted" reason'] and not any("quoted" in a for a in ran[0][:-1])

    def broken(*a, **k):
        raise OSError("no osascript")
    queue_trouble.notify("x", run=broken)
