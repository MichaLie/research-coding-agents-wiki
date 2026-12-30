"""Verify the standalone reader contains this edition's reviewed vocabulary."""
import json
from pathlib import Path
import re
import unicodedata
import unittest

ROOT = Path(__file__).resolve().parents[1]


class TaskSearchTests(unittest.TestCase):
    def test_published_terms_and_local_code(self):
        page = (ROOT / 'docs/index.html').read_text(encoding='utf-8')
        terms = json.loads((ROOT / 'search_terms.json').read_text(encoding='utf-8'))
        script = (ROOT / 'task_search.js').read_text(encoding='utf-8')
        self.assertIn(script, page)
        self.assertNotRegex(script, r'\b(?:fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage)\b')
        embedded = re.search(r'<script id="search-terms" type="application/json">(.*?)</script>',page,re.S)
        self.assertEqual(json.loads(embedded[1]), terms)
        self.assertNotRegex(embedded[1], r'\b(?:bfm|asa|rca)-[a-z0-9]')
        ids, phrases = set(), {}
        for entry in terms['terms']:
            key = entry['key']
            self.assertNotIn(key, ids)
            ids.add(key)
            self.assertTrue(entry['label'].strip())
            self.assertIn(entry['field'], {'input','output','any','require'})
            if entry['field']!='require':
                self.assertTrue(entry['evidence'])
            self.assertTrue(entry['phrases'])
            for phrase in entry['phrases']:
                normalized = re.sub(r'[_\W]+', ' ', unicodedata.normalize('NFKC',phrase).lower().replace('&',' and ')).strip()
                self.assertTrue(normalized)
                self.assertEqual(phrases.setdefault(normalized,key), key, normalized)
        self.assertTrue(ids)
