"""Tests for the build runner's pure helpers. Run: python3 -m unittest spec/test_build_helpers.py"""

import json, pathlib, sys, tempfile, unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import build_helpers as qb


class ModelVersions(unittest.TestCase):
    def log(self, *entries):
        f = tempfile.NamedTemporaryFile("w", suffix=".jsonl", delete=False)
        f.write("".join(json.dumps(e) + "\n" for e in entries))
        f.close()
        return pathlib.Path(f.name)

    def test_only_passing_runs_of_that_file_count(self):
        log = self.log({"file": "src/a.ts", "passed": True, "hash": "aa"},
                       {"file": "src/a.ts", "passed": False, "hash": "bb"},
                       {"file": "src/b.ts", "passed": True, "hash": "cc"},
                       {"file": "src/a.ts", "passed": True, "hash": None})
        self.assertEqual(qb.passing_hashes(log, "src/a.ts"), {"aa"})

    def test_a_missing_log_means_none(self):
        self.assertEqual(qb.passing_hashes(pathlib.Path("/nonexistent/runs.jsonl"), "src/a.ts"), set())


EDIT = "<<<<<<< SEARCH\n{0}\n=======\n{1}\n>>>>>>> REPLACE"


class ApplyEdits(unittest.TestCase):
    def test_each_edit_replaces_its_one_match(self):
        code = "a {\n  x;\n}\nb {\n  y;\n}\n"
        reply = "Here:\n" + EDIT.format("  x;", "  x2;") + "\n\n" + EDIT.format("b {\n  y;", "b {\n  y;\n  z;")
        self.assertEqual(qb.apply_edits(code, reply), ("a {\n  x2;\n}\nb {\n  y;\n  z;\n}\n", []))

    def test_untouched_code_is_kept_exactly(self):
        code = "keep 1\nchange\nkeep 2\n"
        new, problems = qb.apply_edits(code, EDIT.format("change", "changed"))
        self.assertEqual((new, problems), ("keep 1\nchanged\nkeep 2\n", []))

    def test_a_search_that_is_not_found_or_not_unique_is_reported_and_nothing_changes(self):
        code = "x\nx\ny\n"
        new, problems = qb.apply_edits(code, EDIT.format("x", "z") + "\n" + EDIT.format("nope", "z"))
        self.assertEqual(new, code)
        self.assertEqual(len(problems), 2)
        self.assertIn("2 times", problems[0])
        self.assertIn("not found", problems[1])

    def test_no_edit_blocks_returns_none(self):
        self.assertEqual(qb.apply_edits("x\n", "```ts\nwhole file\n```"), (None, []))

    def test_an_empty_replace_deletes(self):
        self.assertEqual(qb.apply_edits("a\nb\nc\n", EDIT.format("b\n", "")), ("a\nc\n", []))


if __name__ == "__main__":
    unittest.main()
