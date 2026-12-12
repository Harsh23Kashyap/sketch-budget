# Sketch Budget — prospective protocol

Question: For the paper's two-sided finite-field rank sketch, how much communication buys a specified worst-case error, and when does independent repetition beat a single wider sketch on this finite search grid?

Source: Sherstov and Storozhenko, arXiv:2410.20094v1, Theorem 3.16 and Lemma 2.21. Application extension: exact finite-field budget planning and a repeat-versus-reuse comparison. This is not a new rank algorithm, theorem proof or measured network speedup.

Freeze the protocol, runner and independent checker in Git before computing main outputs. Exact arithmetic throughout; no parameter tuning after outcomes.

Fields q in {2,3,4,5,7}; square original sizes n in {8,16,32}; cap R in {1,2,4,6}; target errors 1/10,1/100,1/1000: 180 planning cases. Candidate sketch widths k=R,...,R+12; independent trial counts L in {1,2,4,8}. Max of the L truncated estimates is the repeated estimate. For each candidate compute the exact output-rank distribution for EVERY fixed input rank s=0,...,n using the number of rank-j k-by-s matrices, followed by the conditional rank distribution of a j-by-k uniform matrix. Field invariance makes the distribution independent of matrix orientation. Exact worst-case miss probability is max over s of P[rank(XAY)<min(s,R)]. Independent repeats raise each input-rank failure probability to L; reusing the same X,Y leaves it unchanged.

Each field element uses ceil(log2 q) fixed-width bits. Count two parties' L*k*k elements; public randomness, headers and computation excluded and stated. Compare (1) least-cost eligible single sketch; (2) least-cost eligible independent repeated sketch in the grid; (3) paper's sufficient padded single sketch; (4) deterministic full-matrix transfer. Tie break cost, L then k. Full transfer is a conventional exact control, not necessarily communication-optimal. Do not select an empirical best seed.

Primary report: wins/ties/losses in bit cost for repeated versus best single sketch across ALL 180 cases. These are finite exact calculations, no population confidence interval. Also report cases where the padded sufficient bound costs more than full transfer. Any narrower-grid advantage is an engineering budget comparison, not improved asymptotic complexity. Retain negative/tied outcomes.

Independent check before reporting: alternate Gaussian-binomial rank-count calculation, all planning decisions and errors; direct GF(2),GF(3),GF(4) matrix enumeration for n=2,k=1 and2, input ranks0,1,2; GF(4) uses x^2+x+1, NOT arithmetic mod4. Independent span-based rank, not runner Gaussian elimination. Verify two-party linear sketch addition with actual field matrices. No synthetic success rate is described as an observed sample. Main result is exact enumeration/counting, not Monte Carlo.

App: show budget frontier, exact worst-case error, trial independence, concrete finite-field matrix and its actual sketches. Editable manual matrices are exploration and do not change the registered finite grid. All factual numbers sourced from saved exact outputs; distinguish algebraic calculation from independent brute-force enumeration. No production security guarantee.
