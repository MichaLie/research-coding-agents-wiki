"""Monthly changes invalidate the old location judgment. Tests use copied rows."""
from pathlib import Path
import contextlib
import copy
import hashlib
import importlib.util
import io
import json
import unittest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('location_evidence', ROOT/'location_evidence.py')
location = importlib.util.module_from_spec(spec)
spec.loader.exec_module(location)
load = lambda file: json.loads((ROOT/file).read_bytes())


class LocationReview(unittest.TestCase):
    def setUp(self):
        self.rows = load('tools.json')
        self.notes = load('location_review.json')
        self.row = next(r for r in self.rows if self.notes[r['id']]['device'])
        self.key = self.row['id']

    def pending(self, rows, decisions, key):
        with self.assertRaisesRegex(ValueError, key):
            location.project(rows, decisions, strict=True)
        with contextlib.redirect_stderr(io.StringIO()):
            provisional = location.project(rows, decisions)
        self.assertNotIn(key, provisional)
        self.assertEqual(set(provisional), {r['id'] for r in rows} - {key})

    def test_exact_coverage(self):
        result = location.load(self.rows, strict=True)
        self.assertEqual(len(result), len(self.rows))
        self.assertTrue(all(not t['inference'] or
                            (t['client'] and t['controlled'] and t['interfaces'] and t['setup'])
                            for t in result.values()))
        plans=load('education_plans.json')
        self.assertEqual({r['id'] for r in self.rows
                          if plans.get(r['id'])==hashlib.sha256(r['academic'].encode()).hexdigest()},
                         {k for k,v in result.items() if v['education']})

    def test_added_does_not_inherit_tags(self):
        extra = dict(self.row, id='rca-new-synthetic-tool')
        self.pending(self.rows+[extra], self.notes, extra['id'])

    def test_retirement_requires_removing_decision(self):
        keep = [r for r in self.rows if r['id']!=self.key]
        self.pending(keep, self.notes, self.key)
        del self.notes[self.key]
        self.assertEqual(len(location.project(keep, self.notes, strict=True)), len(keep))

    def test_changed_evidence(self):
        for field in ('deployment','sources','model_backend','special_route','data_handling_note','suitability','academic'):
            with self.subTest(field=field):
                item=copy.deepcopy(self.row)
                item[field]='changed value'
                self.pending([item],{self.key:self.notes[self.key]},self.key)

    def test_quote_required(self):
        self.notes[self.key]['evidence'] = 'quotation not found anywhere in this entry'
        self.pending(self.rows,self.notes,self.key)

    def test_date_only_does_not_rewrite_a_decision(self):
        self.row['verified'] = '2000-01-01'
        self.assertIn(self.key,location.project(self.rows,self.notes,strict=True))

    def test_client_or_server_does_not_imply_device(self):
        review = dict(self.notes[self.key],device=False,setup='',interfaces=[])
        row = copy.deepcopy(self.row)
        row['special_route']['inference']='customer-controlled-endpoint'
        review['sha256']=location.signature(row)
        t=location.project([row],{self.key:review},strict=True)[self.key]
        self.assertTrue(t['controlled'] and t['client'])
        self.assertFalse(t['inference'])

    def test_no_device_without_supported_controls(self):
        row = copy.deepcopy(self.row)
        row['special_route'].update(status='config-required',required_controls=[])
        review = dict(self.notes[self.key],sha256=location.signature(row))
        t=location.project([row],{self.key:review},strict=True)[self.key]
        self.assertFalse(t['inference'] or t['controlled'])

    def test_bad_interface_and_missing_setup(self):
        for change in (dict(interfaces=[]),dict(interfaces=['unreviewed']),dict(setup=''),dict(client=False)):
            self.pending([self.row],{self.key:dict(self.notes[self.key],**change)},self.key)
