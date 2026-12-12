"""Independent counting and concrete extension-field span enumeration."""
from fractions import Fraction as F
from functools import cache
from itertools import product
from pathlib import Path
import json

def unpack(v): return F(int(v['numerator']),int(v['denominator']))
@cache
def counts(q,a,b,j):
    if not 0<=j<=min(a,b):return 0
    # Count column spaces with Gaussian coefficients, then surjections onto them.
    gaussian=F(1)
    for h in range(j):gaussian*=F(q**(a-h)-1,q**(j-h)-1)
    return int(gaussian)*__import__('math').prod(q**b-q**h for h in range(j))
@cache
def dist(q,k,s):
    p=[F(0) for _ in range(min(k,s)+1)]
    for j in range(min(k,s)+1):
      for l in range(j+1):p[l]+=F(counts(q,k,s,j)*counts(q,j,k,l),q**(k*s+j*k))
    assert sum(p)==1
    return tuple(p)

def add(a,b,q):return a^b if q==4 else (a+b)%q
def mul(a,b,q):
    if q!=4:return a*b%q
    z=0
    while b:
        if b&1:z^=a
        b>>=1;a<<=1
        if a&4:a^=7
    return z

def span_rank(rows,q):
    span={tuple(0 for _ in rows[0])};rank=0
    for row in rows:
        nxt={tuple(add(x,mul(c,y,q),q) for x,y in zip(v,row)) for v in span for c in range(q)}
        if len(nxt)>len(span):rank+=1
        span=nxt
    assert len(span)==q**rank
    return rank

def concrete():
    checks=[]
    for q in (2,3,4):
      for k in (1,2):
        matrices=list(product(range(q),repeat=2*k))
        for s in (0,1,2):
            histogram=[0]*(min(k,s)+1)
            for x in matrices:
              for y in matrices:
                # X * diag(I_s,0) * Y, with independent uniform rectangular X,Y.
                xy=[[0 for _ in range(k)] for _ in range(k)]
                for a in range(k):
                  for b in range(k):
                    for h in range(s):xy[a][b]=add(xy[a][b],mul(x[2*a+h],y[k*h+b],q),q)
                histogram[span_rank(xy,q)]+=1
            actual=[F(v,len(matrices)**2) for v in histogram]
            assert tuple(actual)==dist(q,k,s),(q,k,s)
            checks.append(dict(q=q,k=k,input_rank=s,pairs=len(matrices)**2))
    assert mul(2,2,4)==3 and mul(2,3,4)==1
    return checks

def main():
    candidates=json.loads(Path('results/rank-distributions.json').read_text())
    lookup={}
    for row in candidates:
        q,n,R,k=[row[t] for t in ('q','n','R','k')]
        errors=[sum(dist(q,k,s)[:min(s,R)],F(0)) for s in range(n+1)]
        assert errors==[unpack(v) for v in row['by_rank']]
        assert max(errors)==unpack(row['worst_error'])
        assert [s for s,e in enumerate(errors) if e==max(errors)]==row['worst_input_ranks']
        lookup[q,n,R,k]=max(errors)
    rows=json.loads(Path('results/planning.json').read_text())
    for row in rows:
        q,n,R=[row[t] for t in ('q','n','R')];target=unpack(row['target']);bit=(q-1).bit_length()
        opts=[(2*L*k*k*bit,L,k,lookup[q,n,R,k]**L) for k in range(R,R+13) for L in (1,2,4,8)]
        for name,single in (('single',True),('independent',False)):
            expected=min(o for o in opts if o[3]<=target and (not single or o[1]==1))
            v=row[name];assert expected==(v['bits'],v['trials'],v['width'],unpack(v['error']))
            assert unpack(v['reused_error'])==lookup[q,n,R,v['width']]
        assert unpack(row['paper']['error'])<=target
    proof={'planning_rows_checked':len(rows),'candidate_rows_checked':len(candidates),'concrete_enumerations':concrete(),'status':'pass'}
    Path('results/independent-check.json').write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(proof))
if __name__=='__main__':main()
