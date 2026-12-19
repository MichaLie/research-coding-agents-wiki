"""Offline checks for the reader overlay, generator and machine-readable data."""
from contextlib import redirect_stderr
from copy import deepcopy
from io import StringIO
from html.parser import HTMLParser
import hashlib
import json
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from build_html import read_json, reader_data, script_json  # noqa: E402


class ReaderDocument(HTMLParser):
    def __init__(self):
        super().__init__()
        self.seen = set()
        self.duplicates = []
        self.payload = []
        self.in_data = False
        self.external_scripts = []

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        identifier = attributes.get("id")
        if identifier in self.seen:
            self.duplicates.append(identifier)
        if identifier:
            self.seen.add(identifier)
        if tag == "script":
            if "src" in attributes:
                self.external_scripts.append(attributes["src"])
            self.in_data = identifier == "catalogue-data" and attributes.get("type") == "application/json"

    def handle_data(self, data):
        if self.in_data:
            self.payload.append(data)

    def handle_endtag(self, tag):
        if tag == "script":
            self.in_data = False


class ReaderBuildTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = read_json(ROOT / "tools.json")
        cls.plans = read_json(ROOT / "education_plans.json")
        cls.links = read_json(ROOT / "reader_links.json")
        cls.by_id = {r["id"]: r for r in cls.rows}
        cls.document = ReaderDocument()
        cls.document.feed((ROOT / "docs/index.html").read_text(encoding="utf-8"))
        cls.document.close()
        cls.data = json.loads("".join(cls.document.payload))

    def test_records_and_evidence_round_trip(self):
        self.assertEqual(self.data["tools"], self.rows)
        self.assertEqual((ROOT / "docs/tools.json").read_bytes(), (ROOT / "tools.json").read_bytes())

    def test_document_uses_inline_data_only(self):
        self.assertEqual(self.document.duplicates, [])
        self.assertEqual(self.document.external_scripts, [])
        for element in ("q", "reset", "refine", "dcb", "results", "tb", "readerNote"):
            self.assertIn(element, self.document.seen)

    def test_generation_preserves_source_data(self):
        original = deepcopy(self.rows)
        self.assertEqual(reader_data(self.rows, self.plans, self.links), self.data)
        self.assertEqual(self.rows, original)

    def test_descriptions_with_markup_round_trip_as_plain_data(self):
        strange_text = ["</script>", "<b>A & B</b>", '"', "__READER_DATA__", "Příliš", "\u2028"]
        serialized = script_json(strange_text)
        self.assertNotIn("<", serialized)
        self.assertEqual(json.loads(serialized), strange_text)

    def test_duplicate_ids_fail_build(self):
        with self.assertRaisesRegex(ValueError, "Duplicate"):
            reader_data(self.rows + [deepcopy(self.rows[0])], self.plans, self.links)

    def test_education_eligibility_follows_record_and_wording(self):
        eligible = {key for key, digest in self.plans.items()
                    if hashlib.sha256(self.by_id[key]["academic"].encode()).hexdigest() == digest}
        self.assertEqual(set(self.data["education"]), eligible)

    def test_changed_offer_is_excluded(self):
        record = {"id": "test", "academic": "Eligibility is being reconsidered.",
                  "links": {}, "sources": []}
        digest = hashlib.sha256(b"Former offer").hexdigest()
        with redirect_stderr(StringIO()) as notices:
            result = reader_data([record], {"test": digest}, {"routes": [], "warnings": {}})
        self.assertIn("Excluded", notices.getvalue())
        self.assertEqual(result["education"], [])

    def test_unrelated_source_cannot_back_a_warning(self):
        links = {"routes": [], "warnings": {self.rows[0]["id"]: {
            "label":"Read", "text":"Notice", "source":"https://example.org/new",
            "historical":"https://example.org/old"}}}
        with self.assertRaisesRegex(ValueError, "cited sources"):
            reader_data(self.rows, self.plans, links)

    def test_companion_link_must_belong_to_collection(self):
        with self.assertRaisesRegex(ValueError, "Companion links"):
            reader_data(self.rows, {}, {"routes":[["Outside","https://example.org/"]], "warnings":{}})

    def test_invalid_destinations_do_not_become_clickable(self):
        item = deepcopy(self.rows[0])
        item["links"]["docs"] = "file:///unavailable"
        with self.assertRaisesRegex(ValueError, "HTTP"):
            reader_data([item], {}, {"routes":[], "warnings":{}})

    def test_links_are_attached_to_the_correct_source(self):
        for key, notice in self.data["warnings"].items():
            for field in ("source", "historical"):
                self.assertIn(notice[field], self.by_id[key]["sources"])
            self.assertNotEqual(notice["source"], notice["historical"])


if __name__ == "__main__":
    unittest.main()
