import importlib.util
import unittest
from pathlib import Path

path=Path(__file__).resolve().parents[1]/"tools"/"omega_sparse_tensor_r902.py"
spec=importlib.util.spec_from_file_location("omega_sparse_tensor_r902",path)
r902=importlib.util.module_from_spec(spec)
spec.loader.exec_module(r902)


class SparseTensorR902Tests(unittest.TestCase):
    def test_dimensions_and_address_digit_wrapping(self):
        self.assertEqual(r902.DIMENSIONS,20736)
        self.assertEqual(r902.TOTAL_POSSIBLE,429981696)
        self.assertEqual(r902.shift_axis(11,0),0)
        self.assertEqual(r902.shift_axis(143,1),11)
        self.assertEqual(r902.shift_axis(20735,3),1727)
        self.assertEqual(r902.shift_axis(0,3),1728)

    def test_r960_strict_shift_and_bounded_sparse_capacity(self):
        from unittest.mock import patch
        for delta in (True, 0.5, "1", None):
            with self.subTest(delta=delta), self.assertRaises(ValueError):
                r902.shift_axis(0,0,delta)
        self.assertEqual(r902.shift_axis(0,0,-1),11)
        self.assertEqual(r902.shift_axis(0,0,24),0)
        with patch.object(r902,"MAX_NONZERO",2):
            with self.assertRaisesRegex(ValueError,"R902_SPARSE_ACTIVE_LIMIT_HELD"):
                r902.sparse_tensor_rows_r904({"steps":0,"seeds":[
                    {"cell":0,"lane":i,"mass":1} for i in range(3)]})
            with self.assertRaisesRegex(ValueError,"R902_SPARSE_ACTIVE_LIMIT_HELD"):
                r902.sparse_tensor_run_r902({"steps":1,"seeds":[
                    {"cell":0,"lane":0,"mass":4}]})
            receipt=r902.sparse_tensor_run_r902({"steps":0,"seeds":[
                {"cell":0,"lane":0,"mass":1},{"cell":0,"lane":1,"mass":1},
                {"cell":0,"lane":0,"mass":1}]})
            self.assertEqual(receipt["activeComponents"],2)
            self.assertEqual(receipt["totalMassAfter"],3)

    def test_one_step_exact_distribution(self):
        actual=r902.sparse_tensor_run_r902({"steps":1,"cell_axis":0,"lane_axis":1,
            "seeds":[{"cell":0,"lane":0,"mass":400}]})
        self.assertEqual(actual["preview"],[
            {"cell":0,"lane":0,"mass":200},
            {"cell":0,"lane":12,"mass":100},
            {"cell":1,"lane":0,"mass":100},
        ])
        self.assertEqual(actual["activeComponents"],3)
        self.assertEqual(actual["activeCells"],2)
        self.assertEqual(actual["totalMassBefore"],400)
        self.assertEqual(actual["totalMassAfter"],400)
        self.assertTrue(actual["conservationExact"])
        self.assertFalse(actual["denseTensorAllocated"])
        self.assertFalse(actual["independentAiModelsTrained"])
        self.assertFalse(actual["gpuComputeProven"])

    def test_repeated_deterministic_and_sparse(self):
        args={"seeds":[{"cell":20735,"lane":20735,"mass":4096}],"steps":4}
        first=r902.sparse_tensor_run_r902(args)
        second=r902.sparse_tensor_run_r902(args)
        self.assertEqual(first["fullStateSha256"],second["fullStateSha256"])
        self.assertEqual(first["totalMassAfter"],4096)
        self.assertLess(first["activeComponents"],r902.MAX_NONZERO)
        self.assertTrue(all(row["totalMass"]==4096 for row in first["audit"]))
        self.assertEqual(first["implicitComponents"],20736*20736)

    def test_mass_aggregation_and_zero_step(self):
        args={"seeds":[{"cell":0,"lane":0,"mass":5},{"cell":0,"lane":0,"mass":7}],"steps":0}
        receipt=r902.sparse_tensor_run_r902(args)
        self.assertEqual(receipt["preview"],[{"cell":0,"lane":0,"mass":12}])
        self.assertEqual(receipt["activeComponents"],1)

    def test_refuse_invalid_and_overdense_requests(self):
        samples=[
            {"steps":9,"seeds":[{"cell":0,"lane":0,"mass":4096}]},
            {"steps":1,"seeds":[{"cell":0,"lane":0,"mass":5}]},
            {"steps":1,"seeds":[{"cell":20736,"lane":0,"mass":4}]},
            {"steps":1,"seeds":[{"cell":0,"lane":20736,"mass":4}]},
            {"steps":1,"cell_axis":4,"seeds":[{"cell":0,"lane":0,"mass":4}]},
            {"steps":True,"seeds":[{"cell":0,"lane":0,"mass":4}]},
            {"steps":1,"seeds":[{"cell":0,"lane":0,"mass":4,"unknown":True}]},
            {"steps":1,"seeds":[{"cell":0,"lane":0,"mass":True}]},
            {"steps":1,"seeds":[{"cell":0,"lane":0,"mass":4}],"operator":"arbitrary"},
            {"steps":1,"seeds":[]},
            {"steps":1,"seeds":[{"cell":0,"lane":0,"mass":4}]*129},
        ]
        for args in samples:
            with self.subTest(args=args),self.assertRaises(ValueError):
                r902.sparse_tensor_run_r902(args)


class ExactCPUFactorizationTests(unittest.TestCase):
    def test_complete_receipts_and_rows_match_all_axes_and_steps(self):
        import random
        rng=random.Random(20736)
        for ca in range(4):
            for la in range(4):
                cb,lb=12**ca,12**la
                for n in range(9):
                    seeds=[]
                    groups=set()
                    while len(seeds)<12:
                        c,l=rng.randrange(20736),rng.randrange(20736)
                        group=(c-(c//cb%12)*cb,l-(l//lb%12)*lb)
                        if group in groups:continue
                        groups.add(group)
                        seeds.append({"cell":c,"lane":l,"mass":4**n*rng.randint(1,99)})
                    args={"steps":n,"cell_axis":ca,"lane_axis":la,"seeds":seeds}
                    with self.subTest(ca=ca,la=la,steps=n):
                        self.assertEqual(r902._compute_sparse_r902(args),
                                         r902._compute_sparse_r902(args,use_factorized=False))

    def test_overlapping_groups_fall_back_and_duplicate_seeds_aggregate(self):
        from unittest.mock import patch
        args={"steps":8,"cell_axis":0,"lane_axis":1,"seeds":[
            {"cell":11,"lane":143,"mass":4**8},
            {"cell":0,"lane":11,"mass":2*4**8},
            {"cell":11,"lane":143,"mass":3*4**8}]}
        with patch.object(r902,"_disjoint_factorized_r902",wraps=r902._disjoint_factorized_r902) as path:
            self.assertEqual(r902._compute_sparse_r902(args),r902._compute_sparse_r902(args,use_factorized=False))
            path.assert_called_once()
        self.assertIsNone(r902._disjoint_factorized_r902({(11,143):4**8,(0,11):4**8},8,0,1,2*4**8))

    def test_shortcut_preserves_capacity_gate_and_wraps(self):
        from unittest.mock import patch
        args={"steps":8,"cell_axis":3,"lane_axis":3,"seeds":[{"cell":20735,"lane":20735,"mass":4**8}]}
        with patch.object(r902,"MAX_NONZERO",44):
            for fast in (True,False):
                with self.assertRaisesRegex(ValueError,"R902_SPARSE_ACTIVE_LIMIT_HELD"):
                    r902._compute_sparse_r902(args,use_factorized=fast)
        with patch.object(r902,"MAX_NONZERO",45):
            self.assertEqual(r902._compute_sparse_r902(args),r902._compute_sparse_r902(args,use_factorized=False))



class MixedGroupFactorizationTests(unittest.TestCase):
    def test_mixed_exact_all_axis_pairs_and_steps(self):
        import random
        rng=random.Random(20736)
        for ca in range(4):
            for la in range(4):
                for n in range(3,9):
                    c,l=rng.randrange(20736),rng.randrange(20736)
                    cb,lb=12**ca,12**la
                    g=(c-(c//cb%12)*cb,l-(l//lb%12)*lb)
                    seeds=[{"cell":c,"lane":l,"mass":4**n},
                           {"cell":r902.shift_axis(c,ca),"lane":r902.shift_axis(l,la,-1),"mass":3*4**n}]
                    seen={g}
                    while len(seeds)<20:
                        u,v=rng.randrange(20736),rng.randrange(20736)
                        group=(u-(u//cb%12)*cb,v-(v//lb%12)*lb)
                        if group in seen:continue
                        seen.add(group)
                        seeds.append({"cell":u,"lane":v,"mass":rng.randint(1,20)*4**n})
                    args={"seeds":seeds,"steps":n,"cell_axis":ca,"lane_axis":la}
                    with self.subTest(ca=ca,la=la,steps=n):
                        self.assertEqual(r902._compute_sparse_r902(args),r902._compute_sparse_r902(args,use_factorized=False))

    def test_mixed_path_and_combined_capacity(self):
        from unittest.mock import patch
        args={"seeds":[{"cell":11,"lane":11,"mass":4**8},
                      {"cell":0,"lane":143,"mass":2*4**8},
                      {"cell":24,"lane":12,"mass":3*4**8}],"steps":8}
        expected=r902._compute_sparse_r902(args,use_factorized=False)
        cap=expected[0]["activeComponents"]
        with patch.object(r902,"_mixed_factorized_r902",wraps=r902._mixed_factorized_r902) as mixed:
            self.assertEqual(r902._compute_sparse_r902(args),expected)
            mixed.assert_called_once()
        with patch.object(r902,"MAX_NONZERO",cap), patch.object(r902,"_sequential_r902",wraps=r902._sequential_r902) as coupled:
            self.assertEqual(r902._compute_sparse_r902(args),expected)
            self.assertEqual(coupled.call_args.kwargs["capacity"],cap-45)
        with patch.object(r902,"MAX_NONZERO",cap-1):
            for fast in (True,False):
                with self.assertRaisesRegex(ValueError,"R902_SPARSE_ACTIVE_LIMIT_HELD"):
                    r902._compute_sparse_r902(args,use_factorized=fast)
        with patch.object(r902,"MAX_NONZERO",cap):
            self.assertEqual(r902._compute_sparse_r902(args),expected)

    def test_fully_coupled_fallback_is_unchanged(self):
        initial={(c,l):4**8 for c in range(12) for l in range(0,144,12) if (c+l)%3==0}
        self.assertIsNone(r902._mixed_factorized_r902(initial,8,0,1,sum(initial.values())))
        args={"seeds":[{"cell":c,"lane":l,"mass":m} for (c,l),m in initial.items()],"steps":8}
        self.assertEqual(r902._compute_sparse_r902(args),r902._compute_sparse_r902(args,use_factorized=False))

if __name__=="__main__":unittest.main()
