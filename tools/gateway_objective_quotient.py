"""Exact multi-objective affine quotient over GF(2). No CSV or external dependencies."""
from itertools import product

def parity(x):
    return x.bit_count() & 1

def compile_objectives(n, equations, objectives):
    if type(n) is not int or not 1 <= n <= 1_000_000:
        raise ValueError('invalid dimension')
    def checked(pairs):
        for mask, bit in pairs:
            if type(mask) is not int or not 0 <= mask < (1 << n) or type(bit) is not int or bit not in (0, 1):
                raise ValueError('invalid affine row')
            yield mask, bit
    equations = list(checked(equations)); objectives = list(checked(objectives))
    base = {}
    def reduce(mask, bit):
        for pivot in sorted(base, reverse=True):
            if mask >> pivot & 1:
                row, rhs = base[pivot]; mask ^= row; bit ^= rhs
        return mask, bit
    for mask, bit in equations:
        mask, bit = reduce(mask, bit)
        if not mask:
            if bit: return {'status': 'INVALID_STATE'}
        else: base[mask.bit_length()-1] = (mask, bit)
    innovations = {}; coordinates = []; decoder = []
    for mask, bit in objectives:
        mask, bit = reduce(mask, bit); code = 0
        for pivot in sorted(innovations, reverse=True):
            if mask >> pivot & 1:
                row, index = innovations[pivot]; mask ^= row; code ^= 1 << index
        if mask:
            index = len(coordinates); coordinates.append(mask)
            innovations[mask.bit_length()-1] = (mask, index); code ^= 1 << index
        decoder.append((code, bit))
    h = len(coordinates); r = len(base)
    return {'status': 'EXACT_CONDITIONAL', 'n': n, 'rank': r, 'innovation_rank': h,
            'coordinates': coordinates, 'decoder': decoder, 'class_count': 1 << h,
            'fiber_count': 1 << (n-r-h), 'equations': list(base.values())}

def decode(compiled, z):
    if compiled.get('status') != 'EXACT_CONDITIONAL' or type(z) is not int or not 0 <= z < compiled['class_count']:
        raise ValueError('invalid quotient coordinate')
    return tuple(parity(mask & z) ^ bit for mask, bit in compiled['decoder'])

def witness(compiled, z):
    decode(compiled, z)
    rows = compiled['equations'] + [(mask, z >> i & 1) for i, mask in enumerate(compiled['coordinates'])]
    x = 0
    for mask, bit in sorted(rows, key=lambda row: row[0].bit_length()):
        if parity(mask & x) != bit: x ^= 1 << (mask.bit_length()-1)
    return x

def self_test():
    from random import Random
    from collections import Counter
    rng = Random(20736); checked = 0; classes = 0
    for _ in range(600):
        n = rng.randrange(1, 10)
        eq = [(rng.randrange(1 << n), rng.randrange(2)) for _ in range(rng.randrange(10))]
        goals = [(rng.randrange(1 << n), rng.randrange(2)) for _ in range(rng.randrange(12))]
        expected = Counter()
        for x in range(1 << n):
            checked += 1
            if all(parity(m & x) == b for m,b in eq):
                expected[tuple(parity(m & x)^b for m,b in goals)] += 1
        c = compile_objectives(n, eq, goals)
        if not expected:
            assert c['status'] == 'INVALID_STATE'; continue
        actual = Counter()
        for z in range(c['class_count']):
            y = decode(c,z); x = witness(c,z); classes += 1
            assert all(parity(m & x)==b for m,b in eq)
            assert y == tuple(parity(m & x)^b for m,b in goals)
            assert y not in actual
            actual[y] = c['fiber_count']
        assert actual == expected
    n=20736; eq=[(1<<i, i%2) for i in range(48)]
    goals=[((1<<48)|(1<<i), i%2) for i in range(48)]
    goals += [((1<<49)|(1<<48),0), (1<<49,0)]
    c=compile_objectives(n,eq,goals)
    assert c['innovation_rank']==2 and c['fiber_count']==1<<20686
    for z in range(4):
        x=witness(c,z); assert all(parity(m&x)==b for m,b in eq)
        assert decode(c,z)==tuple(parity(m&x)^b for m,b in goals)
    return {'random_models':600,'enumerated_assignments':checked,'verified_quotient_classes':classes,'large_variables':n,'large_objectives':len(goals),'large_innovation_rank':2,'large_fiber_exponent':20686,'disagreements':0}

if __name__ == '__main__':
    import json
    print(json.dumps(self_test(), indent=2))
