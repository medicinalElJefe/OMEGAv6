"""Affine quotient followed by bounded exact nonlinear filtering of objective classes."""
from gateway_objective_quotient import compile_objectives, decode, witness

def resolve(n, equations, factors, objectives, *, max_classes=65536, max_evaluations=2000000):
    if type(max_classes) is not int or not 1 <= max_classes <= 1048576:
        raise ValueError('invalid class budget')
    if type(max_evaluations) is not int or not 1 <= max_evaluations <= 10000000:
        raise ValueError('invalid evaluation budget')
    forms=[]; specs=[]
    for observations, table in factors:
        observations=list(observations); table=tuple(table)
        if len(observations)>16 or len(table)!=1<<len(observations) or any(type(v) is not int or v not in (0,1) for v in table):
            raise ValueError('invalid nonlinear Boolean factor')
        start=len(forms); forms.extend(observations); specs.append((start,len(forms),table))
    start=len(forms); forms.extend(objectives)
    c=compile_objectives(n,equations,forms)
    if c['status']=='INVALID_STATE': return c
    size=c['class_count']; evaluations=size*(len(forms)+len(specs)+1)
    if size>max_classes or evaluations>max_evaluations:
        return {'status':'STAY_BUDGET','innovation_rank':c['innovation_rank'],'class_count':size,'evaluation_bound':evaluations}
    groups={}
    for z in range(size):
        values=decode(c,z)
        ok=True
        for lo,hi,table in specs:
            idx=0
            for b in values[lo:hi]: idx=2*idx+b
            if not table[idx]: ok=False; break
        if not ok: continue
        y=values[start:]
        if y not in groups: groups[y]=[0,z]
        groups[y][0]+=c['fiber_count']
    records=[{'output':list(y),'count':count,'witness':witness(c,z)} for y,(count,z) in sorted(groups.items())]
    return {'status': 'INVALID_STATE' if not records else 'CERTIFIED_CONDITIONAL' if len(records)==1 else 'STAY_AMBIGUOUS',
            'innovation_rank':c['innovation_rank'],'class_count':size,'groups':records,'total':sum(x['count'] for x in records)}

def self_test():
    from random import Random
    from collections import Counter
    from gateway_objective_quotient import parity
    rng=Random(1211); assignments=0; checks=0
    def evaluate(x,forms):return tuple(parity(m&x)^b for m,b in forms)
    def allowed(x,fs):
        return all(t[sum(b<<(len(o)-i-1) for i,b in enumerate(evaluate(x,o)))] for o,t in fs)
    for _ in range(400):
        n=rng.randrange(1,9)
        def forms(k):return [(rng.randrange(1<<n),rng.randrange(2)) for _ in range(k)]
        eq=forms(rng.randrange(5)); goals=forms(rng.randrange(6)); fs=[]
        for _ in range(rng.randrange(5)):
            o=forms(rng.randrange(4)); fs.append((o,[rng.randrange(2) for _ in range(1<<len(o))]))
        expected=Counter()
        for x in range(1<<n):
            assignments+=1
            if all(parity(m&x)==b for m,b in eq) and allowed(x,fs):expected[evaluate(x,goals)]+=1
        got=resolve(n,eq,fs,goals)
        actual={tuple(r['output']):r['count'] for r in got.get('groups',[])}
        assert actual==expected
        for r in got.get('groups',[]):
            x=r['witness']; checks+=1
            assert all(parity(m&x)==b for m,b in eq) and allowed(x,fs) and evaluate(x,goals)==tuple(r['output'])
    n=20736; a,b,c=1<<48,1<<49,1<<50
    eq=[(1<<i,i%2) for i in range(48)]
    goals=[(a|(1<<i),i%2) for i in range(48)]+[(b,0),(c,0)]
    fs=[([(a,0),(b,0),(c,0)], [int(k in (0,1,2,7)) for k in range(8)])]
    got=resolve(n,eq,fs,goals)
    assert got['innovation_rank']==3 and len(got['groups'])==4 and got['total']==1<<20687
    assert resolve(n,eq,fs,goals,max_classes=4)['status']=='STAY_BUDGET'
    return {'random_models':400,'enumerated_assignments':assignments,'witness_checks':checks,'large_variables':n,'large_objectives':50,'large_quotient_rank':3,'large_feasible_patterns':4,'large_total_exponent':20687,'budget_rejection':True,'disagreements':0}

if __name__=='__main__':
    import json
    print(json.dumps(self_test(),indent=2))
