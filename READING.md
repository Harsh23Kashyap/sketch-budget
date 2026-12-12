# Paper reading record

Sherstov and Storozhenko, *The Communication Complexity of Approximating Matrix Rank*, arXiv:2410.20094v1, 85 pages. Acquired from the author-linked arXiv alternative after the ECCC download failed. PDF SHA256 ca1cbea3ca609d2368efeed6988e72206081d67b77f2b6f27a35f03ed05a305a.

All 5,309 layout-text lines read through EOF, including references and Appendices A and B. Coverage: 1–2380 (earlier recorded chunks); 2381–2580; 2581–2960; 2961–3380; 3381–3820; 3821–4270; 4271–4780; 4781–5309. A truncated attempt at 2381–2760 was reread successfully; it was not counted as coverage.

The paper proves tight randomized/quantum communication lower bounds for finite-field rank, determinant and subspace problems. Its dual approximate-trace-norm machinery, finite-field Fourier analysis, Gaussian binomial counts and asymmetric subspace spectra are proof ingredients, not an executable rank-estimation algorithm. Appendix A derives the nonsingularity Fourier spectrum; Appendix B uses symmetrization for multiparty bounds.

Our implementation target is precisely Theorem 3.16: fresh independent uniform X,Y, each party sends X A_i Y, and the receiver reports min(rank(sum sketches), R). Delta=ceil(log_q(8/epsilon)) is the paper's sufficient padding. Rank can only decrease. The guarantee is for fixed inputs over fresh public randomness. Repeating an identical sketch does not provide independent amplification. This is established probability bookkeeping, not a new theorem. The special equality protocol for rank threshold zero and the tiny-advantage two-bit protocol are distinct; neither is claimed implemented by this study. No lower bound, quantum protocol, streaming theorem, determinant result or subspace protocol is experimentally reproduced here.
