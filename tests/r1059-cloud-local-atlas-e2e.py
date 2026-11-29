#!/usr/bin/env python3
"""Actual R1051 JavaScript coordinator bytes -> R881 jobs -> retained CSV/SVG.
Run by r123-organism-swarm-invariants.mjs. No network, CUDA claim or new daemon.
"""
import hashlib
import importlib.util
import json
from pathlib import Path
import sys
import tempfile

source=Path(__file__).resolve().parents[1]/"tools"/"omega_local_hub_r881.py"
spec=importlib.util.spec_from_file_location("r1059_hub",source)
module=importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

def main():
    raw=sys.stdin.buffer.read(4194305)
    assert 0<len(raw)<=4194304
    packet=json.loads(raw)
    digest=hashlib.sha256(raw).hexdigest()
    with tempfile.TemporaryDirectory() as tmp:
        root=Path(tmp)
        (root/"atlas.json").write_bytes(raw)
        hub=module.Hub(root,root/".omega"/"jobs.sqlite")
        def job(op,args):
            q=hub.enqueue(op,args)
            result=hub.run_one()
            assert result["id"]==q["id"]
            assert result["state"]=="COMPLETED",result.get("error")
            return result
        first=job("SPHERE_ATLAS_OUTPUT_REPLAY",{"source":"atlas.json","expected_sha256":digest})
        proof=first["result"]
        assert proof["replayedAddresses"]==20736
        assert proof["orderedReceiptCoverageSha256"]==packet["coverageSha256"]
        assert proof["sourceFileSha256"]==digest
        assert proof["tensor"]["conservationExact"] is True
        export=job("SPHERE_ATLAS_TENSOR_EXPORT",{"source_job_id":first["id"],"destination":"atlas.csv"})
        assert export["result"]["tensor"]==proof["tensor"]
        # New process object: SQLite, original source and artifact bytes are
        # the authority, rather than a retained JS/Python in-memory result.
        hub=module.Hub(root,root/".omega"/"jobs.sqlite")
        csv,sha=hub.verified_csv_artifact(export["id"])
        assert sha==hashlib.sha256(csv).hexdigest()
        assert len(csv.splitlines())-1==proof["tensor"]["activeComponents"]
        render=job("SPHERE_TENSOR_RENDER",{"export_job_id":export["id"],"destination":"atlas.svg"})
        svg,svg_sha=hub.verified_svg_artifact(render["id"])
        assert hashlib.sha256(svg).hexdigest()==svg_sha
        projection=render["result"]["projection"]
        assert projection["sourceFullStateSha256"]==proof["tensor"]["fullStateSha256"]
        assert projection["totalMass"]==proof["tensor"]["totalMassAfter"]
        assert len(projection["projectionGrid"])==20736
        # Continue the exact cross-engine acceptance into the existing
        # history and lineage authority, rather than starting a separate
        # test daemon or manufacturing a replacement source packet.
        lineage=hub.audit_sparse_lineage_r912(export["id"])
        assert lineage["entries"][-1]["atlasOrigin"]["sourceReceiptSha256"]==first["result_sha256"]
        page=hub.job_summary_page_r1067()
        assert page["detailRequired"] is True
        assert {row["id"] for row in page["jobs"]}=={first["id"],export["id"],render["id"]}
        assert all("args" not in row and "result" not in row for row in page["jobs"])
        assert hub.get(render["id"])["result_sha256"]==render["result_sha256"]
        # The original JS envelope is still required to reopen the SVG and
        # CSV. A changed source must not be replaced by a display preview.
        (root/"atlas.json").write_bytes(raw+b" ")
        for job_id,verify in ((export["id"],hub.verified_csv_artifact),(render["id"],hub.verified_svg_artifact)):
            try:
                verify(job_id)
            except ValueError as exc:
                assert "R1052_ATLAS_FILE_DIGEST_HELD" in str(exc),str(exc)
            else:
                raise AssertionError("changed original atlas bytes incorrectly admitted")
        (root/"atlas.json").write_bytes(raw)
        assert hub.verified_csv_artifact(export["id"])==(csv,sha)
        assert hub.verified_svg_artifact(render["id"])==(svg,svg_sha)
        print("CONSOLIDATION CLOUD LOCAL HISTORY PASS: full original field, durable history, retained lineage, source drift refusal and exact restoration")
        assert not proof["gpuComputeProven"]
        assert not proof["portableOriginAuthenticated"]
        print("R1059 CLOUD LOCAL EXACT RETURN PASS: actual coordinator wire digests, 20736 numerical returns, "+str(proof["tensor"]["activeComponents"])+" retained sparse components, SQLite reopen, verified CSV and SVG")
if __name__=="__main__":main()
