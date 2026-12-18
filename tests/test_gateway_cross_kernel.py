"""Cross-kernel return proof for the existing 12^4 x 12^4 formal state space."""
import importlib.util
import json
from pathlib import Path
import random
import shutil
import subprocess
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location(
    "omega_sparse_tensor_r902", ROOT / "tools/omega_sparse_tensor_r902.py"
)
r902 = importlib.util.module_from_spec(spec)
spec.loader.exec_module(r902)

REPLAY = r"""
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {cartesianAt, independentIndexFor, coupledCoverage,
        executeStructuralDynamic, verifyStructuralDynamic}
  from './src/system/structuralDynamicRelativity.mjs';
const cases = JSON.parse(fs.readFileSync(0, 'utf8'));
let count = 0, mass = 0;
for (const c of cases) {
  const seen = new Set();
  let localMass = 0;
  for (const [outer, inner, w] of c.rows) {
    const index = independentIndexFor(outer, inner, 4);
    assert(!seen.has(index));
    seen.add(index);
    const back = cartesianAt(index, 4);
    assert.equal(back.outer, String(outer));
    assert.equal(back.inner, String(inner));
    assert.equal(back.linear, String(BigInt(outer)*20736n+BigInt(inner)));
    localMass += w;
  }
  assert.equal(seen.size, c.count);
  assert.equal(localMass, c.mass);
  count += seen.size;
  mass += localMass;
}
const coverage = coupledCoverage();
assert.equal(coverage.independent, '429981696');
assert.equal(coverage.synchronous, '20736');
assert.equal(coverage.independentFull, true);
assert.equal(coverage.synchronousFull, false);
const [entity, origin] = cases[0].rows[0];
const ledger = await executeStructuralDynamic([
  {entity, pressure: {command: 'UNIT', observed: String((origin+1)%20736)}},
  {entity, pressure: {command: 'UNIT_INVERSE', observed: String(origin)}}
], {entity, origin});
assert.equal(ledger.states[0].traversal.position, String(origin));
assert.equal(ledger.states[0].evidence.contradictions, 0);
assert.equal(ledger.canonicalMutation, false);
await verifyStructuralDynamic(ledger);
const altered = structuredClone(ledger);
altered.states[0].traversal.position = String((origin+1)%20736);
await assert.rejects(() => verifyStructuralDynamic(altered));
console.log(JSON.stringify({count, mass, ledgerSha256: ledger.sha256}));
"""

class CrossKernelReturnProof(unittest.TestCase):
    @unittest.skipUnless(shutil.which("node"), "Node required for cross-kernel replay")
    def test_mixed_sparse_tensor_address_return_proof(self):
        rng = random.Random(20736)
        cases = []
        for ca in range(4):
            for la in range(4):
                cb, lb = 12**ca, 12**la
                def group(c, l):
                    return c-(c//cb%12)*cb, l-(l//lb%12)*lb
                for n in range(3, 9):
                    c, l = rng.randrange(20736), rng.randrange(20736)
                    seeds = [
                        {"cell": c, "lane": l, "mass": 4**n},
                        {"cell": r902.shift_axis(c,ca),
                         "lane": r902.shift_axis(l,la,-1), "mass": 3*4**n},
                    ]
                    seen = {group(c,l)}
                    while len(seeds) < 20:
                        u, v = rng.randrange(20736), rng.randrange(20736)
                        g = group(u,v)
                        if g in seen:
                            continue
                        seen.add(g)
                        seeds.append({"cell":u,"lane":v,"mass":rng.randrange(1,10)*4**n})
                    args = {"seeds":seeds,"steps":n,"cell_axis":ca,"lane_axis":la}
                    with self.subTest(cell_axis=ca,lane_axis=la,steps=n):
                        with patch.object(r902,"_mixed_factorized_r902",
                                          wraps=r902._mixed_factorized_r902) as mixed:
                            fast, rows = r902._compute_sparse_r902(args)
                            mixed.assert_called_once()
                        self.assertEqual((fast,rows),
                                         r902._compute_sparse_r902(args,use_factorized=False))
                        self.assertEqual(fast["totalMassBefore"],fast["totalMassAfter"])
                        self.assertFalse(fast["denseTensorAllocated"])
                        cases.append({"rows":rows,"count":fast["activeComponents"],
                                      "mass":fast["totalMassAfter"]})
        self.assertEqual(len(cases),96)
        run = subprocess.run(
            ["node","--input-type=module","-e",REPLAY], cwd=ROOT,
            input=json.dumps(cases,separators=(",",":")), text=True,
            capture_output=True, timeout=60, check=False,
        )
        self.assertEqual(run.returncode,0,run.stderr)
        result = json.loads(run.stdout)
        self.assertEqual(result["count"],sum(c["count"] for c in cases))
        self.assertEqual(result["mass"],sum(c["mass"] for c in cases))
        self.assertEqual(result["count"],47744)
        self.assertEqual(result["mass"],130298304)
        self.assertRegex(result["ledgerSha256"],r"^[0-9a-f]{64}$")

if __name__ == "__main__":
    unittest.main()
