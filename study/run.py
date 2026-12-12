"""Exact fixed-input rank-sketch planning; no sampled success rates."""
from fractions import Fraction as F
from functools import cache
import json, math
from pathlib import Path

@cache
def rank_count(q, a, b, j):
    if j < 0 or j > min(a,b): return 0
    num=den=1
    for i in range(j):
        num *= (q**a-q**i)*(q**b-q**i)
        den *= q**j-q**i
    assert num % den == 0
    return num//den

@cache
def miss(q,k,s,R):
    target=min(s,R)
    return sum((F(rank_count(q,k,s,j),q**(k*s))*sum((F(rank_count(q,j,k,l),q**(j*k)) for l in range(min(target,j+1))),F(0)) for j in range(min(k,s)+1)),F(0))

def pack(x): return {'numerator':str(x.numerator),'denominator':str(x.denominator),'decimal':float(x)}

def main():
    rows=[]; candidates=[]
    for q in (2,3,4,5,7):
      for n in (8,16,32):
       for R in (1,2,4,6):
        bit=(q-1).bit_length()
        options=[]
        for k in range(R,R+13):
            errors=[miss(q,k,s,R) for s in range(n+1)]
            worst=max(errors); ranks=[s for s,e in enumerate(errors) if e==worst]
            for L in (1,2,4,8):
                options.append((2*L*k*k*bit,L,k,worst**L))
            candidates.append(dict(q=q,n=n,R=R,k=k,worst_error=pack(worst),worst_input_ranks=ranks,by_rank=[pack(e) for e in errors]))
        for d in (10,100,1000):
            target=F(1,d)
            def best(single):
                eligible=[a for a in options if a[3]<=target and (not single or a[1]==1)]
                if not eligible: return None
                cost,L,k,e=min(eligible)
                return dict(bits=cost,trials=L,width=k,error=pack(e),reused_error=pack(max(miss(q,k,s,R) for s in range(n+1))))
            delta=0
            while q**delta<8*d: delta+=1
            paper_k=R+delta
            rows.append(dict(q=q,n=n,R=R,target=pack(target),single=best(True),independent=best(False),paper=dict(width=paper_k,bits=2*paper_k**2*bit,error=pack(max(miss(q,paper_k,s,R) for s in range(n+1)))),full_bits=2*n*n*bit))
    assert len(rows)==180 and len(candidates)==780
    out=Path('results');out.mkdir(exist_ok=True)
    (out/'planning.json').write_text(json.dumps(rows,indent=2)+'\n')
    (out/'rank-distributions.json').write_text(json.dumps(candidates,indent=2)+'\n')
    summary={'planning_cases':len(rows),'candidate_width_cases':len(candidates),'repetition_lower_bits':sum(r['independent']['bits']<r['single']['bits'] for r in rows),'repetition_equal_bits':sum(r['independent']['bits']==r['single']['bits'] for r in rows),'repetition_higher_bits':sum(r['independent']['bits']>r['single']['bits'] for r in rows),'paper_padding_more_than_full':sum(r['paper']['bits']>r['full_bits'] for r in rows)}
    (out/'summary.json').write_text(json.dumps(summary,indent=2)+'\n');print(json.dumps(summary))
if __name__=='__main__':main()
