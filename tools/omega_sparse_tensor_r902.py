#!/usr/bin/env python3
"""R902 deterministic implicit 20,736 x 20,736 state operator.

Every 12^4 address can own a distinct sparse state over all 12^4 lanes.
The 429,981,696-component dense tensor is NEVER allocated.  Sparse finite
integer-mass transitions are deterministic, bounded and conservation-checked.
This is a computational state space, NOT 20,736 separately trained AI models.
"""
from __future__ import annotations
import hashlib
import json
import math
import re

AXIS = 12
DIMENSIONS = AXIS**4  # 20,736
TOTAL_POSSIBLE = DIMENSIONS**2  # 429,981,696
MAX_SEEDS = 128
MAX_STEPS = 8
MAX_NONZERO = 100000
MAX_ABS_MASS = 10**15
MAX_OUTPUT = 32


def valid_index(n):
    return type(n) is int and 0 <= n < DIMENSIONS


def shift_axis(index: int, digit: int, delta: int = 1) -> int:
    """Rotate one base-12 digit without carrying into the other 3 axes."""
    if not valid_index(index) or type(digit) is not int or not 0 <= digit < 4 or type(delta) is not int:
        raise ValueError("R902_ADDRESS_OR_AXIS_HELD")
    base = AXIS**digit
    value = (index // base) % AXIS
    return index + (((value + delta) % AXIS) - value) * base


def _disjoint_factorized_r902(initial, steps, cell_axis, lane_axis, initial_sum):
    """Exact CPU shortcut for distinct invariant coordinate groups.

    For steps < 12 each seed reaches unique offsets (i,j), i+j<=steps.
    The two digit rotations commute and stationary transitions have weight 2.
    Positive masses and disjoint invariant groups imply exact intermediate
    support counts; original validated divisibility gives integer mass.
    Return None for cases outside the proved shortcut scope.
    """
    if not 3 <= steps < AXIS:
        return None
    cb,lb=AXIS**cell_axis,AXIS**lane_axis
    groups={(c-(c//cb%AXIS)*cb,l-(l//lb%AXIS)*lb) for c,l in initial}
    if len(groups)!=len(initial):
        return None
    count=(steps+1)*(steps+2)//2
    if len(initial)*count>MAX_NONZERO:
        raise ValueError("R902_SPARSE_ACTIVE_LIMIT_HELD")
    kernel=[(i,j,math.comb(steps,i)*math.comb(steps-i,j)*2**(steps-i-j))
            for i in range(steps+1) for j in range(steps-i+1)]
    denominator=4**steps
    if sum(w for _,_,w in kernel)!=denominator:
        raise ValueError("R902_CONSERVATION_FAILED")
    state={}
    for (cell,lane),mass in initial.items():
        if mass%denominator:
            raise ValueError("R902_NONINTEGRAL_INTERMEDIATE_HELD")
        scale=mass//denominator
        cells=[shift_axis(cell,cell_axis,i) for i in range(steps+1)]
        lanes=[shift_axis(lane,lane_axis,j) for j in range(steps+1)]
        for i,j,w in kernel:
            state[cells[i],lanes[j]]=scale*w
    if len(state)!=len(initial)*count or sum(state.values())!=initial_sum:
        raise ValueError("R902_CONSERVATION_FAILED")
    audit=[{"step":k,"activeComponents":len(initial)*(k+1)*(k+2)//2,
            "totalMass":initial_sum} for k in range(1,steps+1)]
    return state,audit


def _sequential_r902(initial,steps,cell_axis,lane_axis,initial_sum, *, capacity=None):
    """Original stepwise transition, shared by fallback and coupled subsets."""
    capacity=MAX_NONZERO if capacity is None else capacity
    state = initial
    audit = []
    for step in range(steps):
        if len(state) > capacity:
            raise ValueError("R902_SPARSE_ACTIVE_LIMIT_HELD")
        next_state = {}
        for (cell, lane), mass in state.items():
            if mass % 4:
                raise ValueError("R902_NONINTEGRAL_INTERMEDIATE_HELD")
            destinations = (
                ((cell, lane), mass // 2),
                ((shift_axis(cell, cell_axis), lane), mass // 4),
                ((cell, shift_axis(lane, lane_axis)), mass // 4),
            )
            for key, delta in destinations:
                if key not in next_state and len(next_state) >= capacity:
                    raise ValueError("R902_SPARSE_ACTIVE_LIMIT_HELD")
                next_state[key] = next_state.get(key, 0) + delta
        if len(next_state) > capacity:
            raise ValueError("R902_SPARSE_ACTIVE_LIMIT_HELD")
        if sum(next_state.values()) != initial_sum:
            raise ValueError("R902_CONSERVATION_FAILED")
        state = next_state
        audit.append({"step":step + 1,"activeComponents":len(state),"totalMass":initial_sum})

    return state,audit


def _mixed_factorized_r902(initial,steps,cell_axis,lane_axis,initial_sum):
    """Factor independent groups without treating overlapping seeds as independent.

    The unrotated six base-12 digits label disjoint invariant supports.
    Separate singleton groups from coupled groups; the latter use the exact
    original transition. Add support counts because the two sets cannot
    intersect. All masses are positive and stationary support is monotone,
    so checking the combined final count preserves every intermediate cap.
    """
    if not 3 <= steps < AXIS:
        return None
    cb,lb=AXIS**cell_axis,AXIS**lane_axis
    groups={}
    for key,mass in initial.items():
        c,l=key
        group=(c-(c//cb%AXIS)*cb,l-(l//lb%AXIS)*lb)
        groups.setdefault(group,[]).append((key,mass))
    independent={}
    coupled={}
    for members in groups.values():
        (independent if len(members)==1 else coupled).update(members)
    if not independent or not coupled:
        return None
    independent_mass=sum(independent.values())
    coupled_mass=initial_sum-independent_mass
    fast,fast_audit=_disjoint_factorized_r902(independent,steps,cell_axis,lane_axis,independent_mass)
    # Refuse before allocating a combined over-cap dictionary.
    if len(fast)+len(coupled)>MAX_NONZERO:
        raise ValueError("R902_SPARSE_ACTIVE_LIMIT_HELD")
    # Stationary positive support never shrinks; reserve the independent
    # final support up front. Every coupled step fits the remaining budget
    # whenever the combined final state fits, preserving reference refusal.
    slow,slow_audit=_sequential_r902(coupled,steps,cell_axis,lane_axis,coupled_mass,capacity=MAX_NONZERO-len(fast))
    if len(fast)+len(slow)>MAX_NONZERO:
        raise ValueError("R902_SPARSE_ACTIVE_LIMIT_HELD")
    if not fast.keys().isdisjoint(slow):
        raise ValueError("R902_CONSERVATION_FAILED")
    fast.update(slow)
    audit=[{"step":k,"activeComponents":a["activeComponents"]+b["activeComponents"],"totalMass":a["totalMass"]+b["totalMass"]}
           for k,(a,b) in enumerate(zip(fast_audit,slow_audit),1)]
    if sum(fast.values())!=initial_sum or any(a["totalMass"]!=initial_sum for a in audit):
        raise ValueError("R902_CONSERVATION_FAILED")
    return fast,audit


def _compute_sparse_r902(args: dict, *, max_seeds: int = MAX_SEEDS, use_factorized: bool = True):
    if not isinstance(args, dict) or set(args) - {"seeds", "steps", "cell_axis", "lane_axis"}:
        raise ValueError("R902_ARGUMENT_SCHEMA_HELD")
    steps = args.get("steps", 1)
    cell_axis = args.get("cell_axis", 0)
    lane_axis = args.get("lane_axis", 1)
    seeds = args.get("seeds")
    if type(steps) is not int or not 0 <= steps <= MAX_STEPS:
        raise ValueError("R902_STEP_BOUND_HELD")
    if type(cell_axis) is not int or type(lane_axis) is not int or not 0 <= cell_axis < 4 or not 0 <= lane_axis < 4:
        raise ValueError("R902_AXIS_BOUND_HELD")
    if not isinstance(seeds, list) or not 1 <= len(seeds) <= max_seeds:
        raise ValueError("R902_SEEDS_REQUIRED_OR_LIMIT_HELD")
    initial = {}
    modulus = 4**steps
    initial_sum = 0
    for seed in seeds:
        if not isinstance(seed, dict) or set(seed) != {"cell", "lane", "mass"}:
            raise ValueError("R902_SEED_SCHEMA_HELD")
        cell, lane, mass = seed["cell"], seed["lane"], seed["mass"]
        if not valid_index(cell) or not valid_index(lane) or type(mass) is not int:
            raise ValueError("R902_SEED_ADDRESS_OR_MASS_HELD")
        if not 0 < mass <= MAX_ABS_MASS or mass % modulus:
            raise ValueError("R902_INTEGER_CONSERVATION_BOUND_HELD")
        initial_sum += mass
        if initial_sum > MAX_ABS_MASS:
            raise ValueError("R902_TOTAL_MASS_BOUND_HELD")
        key = (cell, lane)
        if key not in initial and len(initial) >= MAX_NONZERO:
            raise ValueError("R902_SPARSE_ACTIVE_LIMIT_HELD")
        initial[key] = initial.get(key, 0) + mass

    shortcut = _disjoint_factorized_r902(initial,steps,cell_axis,lane_axis,initial_sum) if use_factorized else None
    if shortcut is None and use_factorized:
        shortcut=_mixed_factorized_r902(initial,steps,cell_axis,lane_axis,initial_sum)
    if shortcut is not None:
        state,audit=shortcut
    else:
        state,audit=_sequential_r902(initial,steps,cell_axis,lane_axis,initial_sum)

    # A full deterministic digest commits to EVERY non-zero entry, not a
    # preview, and uses a canonical delimiter-safe serialization.
    ordered = sorted((cell,lane,mass) for (cell,lane),mass in state.items() if mass)
    full_digest = hashlib.sha256()
    cell_mass = {}
    for cell,lane,mass in ordered:
        full_digest.update(f"{cell}:{lane}:{mass}\n".encode("ascii"))
        cell_mass[cell] = cell_mass.get(cell,0) + mass
    result = {
        "schema":"OMEGA_IMPLICIT_CELL_LANE_TENSOR_R902",
        "state":"DETERMINISTIC_SPARSE_TENSOR_EXECUTED",
        "cellCount":DIMENSIONS,
        "lanesPerCell":DIMENSIONS,
        "implicitComponents":TOTAL_POSSIBLE,
        "denseTensorAllocated":False,
        "independentAiModelsTrained":False,
        "steps":steps,
        "cellAxis":cell_axis,
        "laneAxis":lane_axis,
        "seedCount":len(seeds),
        "activeComponents":len(ordered),
        "activeCells":len(cell_mass),
        "totalMassBefore":initial_sum,
        "totalMassAfter":sum(m for _,_,m in ordered),
        "conservationExact":True,
        "fullStateSha256":full_digest.hexdigest(),
        "preview":[{"cell":cell,"lane":lane,"mass":mass} for cell,lane,mass in ordered[:MAX_OUTPUT]],
        "previewTruncated":len(ordered)>MAX_OUTPUT,
        "audit":audit,
        "physicalPcAccepted":False,
        "gpuComputeProven":False,
        "empiricalTruthProven":False
    }
    return result, ordered


def sparse_tensor_run_r902(args: dict) -> dict:
    result, _ = _compute_sparse_r902(args)
    return result


def sparse_tensor_rows_r904(args: dict, *, max_seeds: int = MAX_SEEDS):
    """Return exact R902 receipt plus every sorted nonzero component.

    This is an internal export seam. The authenticated Hub alone determines
    destination authority and durable artifact persistence.
    """
    return _compute_sparse_r902(args, max_seeds=max_seeds)


# R1052: independent CPU replay of the cloud's projected exchange, then
# a declared, lossy scalar-to-diagonal integer-mass mapping into R902.
# This does not equate the float projection with the full nested tensor.
def atlas_wire_members_r1059(text):
    """Split a compact object into exact key/value spans without re-encoding floats."""
    if not isinstance(text,str) or not text.startswith("{") or not text.endswith("}"):
        raise ValueError("R1059_WIRE_OBJECT_HELD")
    decoder=json.JSONDecoder()
    pos=1
    members={}
    while pos<len(text)-1:
        start=pos
        key,end=decoder.raw_decode(text,pos)
        if not isinstance(key,str) or key in members or text[end:end+1]!=":":
            raise ValueError("R1059_WIRE_MEMBER_HELD")
        value_start=end+1
        _,pos=decoder.raw_decode(text,value_start)
        members[key]=(text[start:pos],text[value_start:pos])
        if text[pos:pos+1]==",":
            pos+=1
            if pos>=len(text)-1: raise ValueError("R1059_WIRE_MEMBER_HELD")
        elif pos==len(text)-1:
            break
        else:
            raise ValueError("R1059_WIRE_DELIMITER_HELD")
    if pos!=len(text)-1: raise ValueError("R1059_WIRE_TRAILING_HELD")
    return members


def verify_atlas_wire_r1059(text,packet):
    """Verify original emitted field, transfer and output SHA-256 digests.
    This is byte integrity, not a digital signature or authenticated origin.
    """
    def digest(s): return hashlib.sha256(s.encode("utf-8")).hexdigest()
    def envelope(members,keys,digest_key,expected):
        if list(members)!=keys+[digest_key]:
            raise ValueError("R1059_WIRE_ENVELOPE_ORDER_OR_SCHEMA_HELD")
        body="{"+",".join(members[key][0] for key in keys)+"}"
        if digest(body)!=expected:
            raise ValueError("R1059_"+digest_key.upper()+"_MISMATCH_HELD")
    outer=atlas_wire_members_r1059(text)
    envelope(outer,["schema","input","coverageSha256","receiptShas","values","canonicalMutation","authority"],"outputSha256",packet["outputSha256"])
    transfer=atlas_wire_members_r1059(outer["input"][1])
    envelope(transfer,["schema","sweepId","generation","fieldSha256","field","canonicalMutation","authority"],"transferSha256",packet["input"]["transferSha256"])
    if digest(transfer["field"][1])!=packet["input"]["fieldSha256"]:
        raise ValueError("R1059_FIELDSHA256_MISMATCH_HELD")


def replay_atlas_output_r1052(raw: bytes, expected_sha256: str, *, include_rows=False):
    if not isinstance(raw, bytes) or not 0 < len(raw) <= 4194304:
        raise ValueError("R1052_ATLAS_FILE_BOUND_HELD")
    def hex64(x):
        return isinstance(x,str) and re.fullmatch(r"[a-f0-9]{64}",x) is not None
    def atlas_id(x):
        return isinstance(x,str) and re.fullmatch(r"atlas_[a-f0-9-]{36}",x) is not None
    actual_sha=hashlib.sha256(raw).hexdigest()
    if not hex64(expected_sha256) or actual_sha != expected_sha256:
        raise ValueError("R1052_ATLAS_FILE_DIGEST_HELD")
    def strict_object(pairs):
        obj={}
        for key,value in pairs:
            if key in obj: raise ValueError("R1052_DUPLICATE_JSON_KEY_HELD")
            obj[key]=value
        return obj
    def invalid_constant(value):
        raise ValueError("R1052_NONFINITE_JSON_HELD")
    text=raw.decode("utf-8")
    packet=json.loads(text,object_pairs_hook=strict_object,parse_constant=invalid_constant)
    def dense(values):
        return isinstance(values,list) and len(values)==DIMENSIONS and all(type(v) in (int,float) and 0<=v<=1 for v in values)
    if not isinstance(packet,dict) or packet.get("schema")!="OMEGA_ATLAS_OUTPUT_R1051" or packet.get("canonicalMutation") is not False or packet.get("authority")!="COORDINATOR_RETURNED_PROJECTED_FIELD_NUMERIC_REPLAY_NOT_AUTHENTICATED" or not hex64(packet.get("outputSha256")) or not hex64(packet.get("coverageSha256")) or not dense(packet.get("values")):
        raise ValueError("R1052_ATLAS_OUTPUT_SCHEMA_HELD")
    transfer=packet.get("input")
    if not isinstance(transfer,dict) or transfer.get("schema")!="OMEGA_ATLAS_COUPLED_TRANSFER_R1050" or transfer.get("canonicalMutation") is not False or transfer.get("authority")!="COORDINATOR_FIELD_EXCHANGE_ORIGIN_NOT_AUTHENTICATED_OFFLINE" or not atlas_id(transfer.get("sweepId")) or type(transfer.get("generation")) is not int or not 1<=transfer["generation"]<=64 or not hex64(transfer.get("fieldSha256")) or not hex64(transfer.get("transferSha256")):
        raise ValueError("R1052_ATLAS_TRANSFER_SCHEMA_HELD")
    field=transfer.get("field")
    if not isinstance(field,dict) or field.get("schema")!="OMEGA_ATLAS_COUPLED_FIELD_R1043" or field.get("canonicalMutation") is not False or not atlas_id(field.get("parentSweepId")) or field["parentSweepId"]==transfer["sweepId"] or not hex64(field.get("parentCoverageSha256")) or not hex64(field.get("sourceManifestSha256")) or type(field.get("steps")) is not int or field["steps"]!=1 or field.get("weight")!=.0625 or field.get("edges")!=82944 or not dense(field.get("input")) or not dense(field.get("values")):
        raise ValueError("R1052_ATLAS_FIELD_SCHEMA_HELD")
    verify_atlas_wire_r1059(text,packet)
    shas=packet.get("receiptShas")
    if not isinstance(shas,list) or len(shas)!=DIMENSIONS or not all(hex64(s) for s in shas):
        raise ValueError("R1052_ATLAS_RECEIPT_CENSUS_HELD")
    coverage=hashlib.sha256(json.dumps(list(enumerate(shas)),separators=(",",":"),ensure_ascii=True).encode("ascii")).hexdigest()
    if coverage!=packet["coverageSha256"]: raise ValueError("R1052_ATLAS_COVERAGE_HELD")
    original=list(map(float,field["input"]));coupled=list(map(float,field["values"]));returned=list(map(float,packet["values"]))
    # Match the JavaScript order of operations rather than using a different
    # vector reduction or fsum. JSON numbers decode to the same binary64.
    for lane,v in enumerate(original):
        delta=0.0
        for axis in range(4):
            delta+=(original[shift_axis(lane,axis,1)]-v)+(original[shift_axis(lane,axis,-1)]-v)
        if coupled[lane]!=v+.0625*delta:
            raise ValueError("R1052_COUPLED_NUMERIC_REPLAY_HELD")
    def sequential_sum(values):
        result=0.0
        for v in values: result+=v
        return result
    initial,total=sequential_sum(original),sequential_sum(coupled)
    residual=total-initial
    if any(type(field.get(k)) not in (int,float) or field[k]!=v for k,v in (("initial",initial),("total",total),("residual",residual))) or abs(residual)>1e-10*max(1,initial):
        raise ValueError("R1052_COUPLED_CONSERVATION_HELD")
    for lane,v in enumerate(coupled):
        phase=lane%12
        turn=phase//4-1
        peer=shift_axis(lane,3-phase%4,turn)
        expected=v if turn==0 else v+.25*(coupled[peer]-v)/2
        if returned[lane]!=expected:
            raise ValueError("R1052_RETURNED_LANE_NUMERIC_REPLAY_HELD")
    # Diagonal address-to-address mapping is an explicit new computational
    # representation. Quantize with nearest integer, ties upward, 10^6 units.
    # Multiply by four to make one R902 integer transition exactly divisible.
    scale=1000000
    seeds=[]
    max_error=0.0
    for lane,v in enumerate(returned):
        quantized=math.floor(v*scale+.5)
        max_error=max(max_error,abs(v-quantized/scale))
        if quantized: seeds.append({"cell":lane,"lane":lane,"mass":4*quantized})
    if max_error>0.5/scale+1e-15: raise ValueError("R1052_QUANTIZATION_BOUND_HELD")
    if not seeds: raise ValueError("R1052_ZERO_MASS_FIELD_HELD")
    tensor,rows=sparse_tensor_rows_r904({"seeds":seeds,"steps":1,"cell_axis":0,"lane_axis":1},max_seeds=DIMENSIONS)
    proof={"schema":"OMEGA_ATLAS_LOCAL_TENSOR_R1052","state":"INDEPENDENT_CPU_NUMERIC_REPLAY_AND_SPARSE_TRANSITION",
            "sourceFileSha256":actual_sha,"sweepId":transfer["sweepId"],"generation":transfer["generation"],
            "orderedReceiptCoverageSha256":coverage,"reportedSourceManifestSha256":field["sourceManifestSha256"],
            "reportedOutputSha256":packet["outputSha256"],"replayedAddresses":DIMENSIONS,
            "mapping":"DIAGONAL_CELL_EQUALS_LANE_QUANTIZED_INTEGER_MASS","scale":scale,"massMultiplier":4,
            "maximumScalarQuantizationError":max_error,"nonzeroSeeds":len(seeds),"zeroSeeds":DIMENSIONS-len(seeds),
            "tensor":tensor,"canonicalMutation":False,"portableOriginAuthenticated":False,
            "fullJavaScriptEnvelopeDigestReplayed":False,"physicalPcAccepted":False,"gpuComputeProven":False,
            "authority":"LOCAL_CPU_MODEL_COMPUTATION_NOT_CANON_OR_NATIVE_DEVICE_ACCEPTANCE"}
    return (proof,rows) if include_rows else proof

if __name__ == "__main__":
    print(json.dumps(sparse_tensor_run_r902({
        "seeds":[{"cell":0,"lane":0,"mass":4096}],
        "steps":4}),sort_keys=True))
