# Sketch Budget

An exact finite-field budget planner and interactive two-party matrix-sketch desk, based on Sherstov and Storozhenko's *The Communication Complexity of Approximating Matrix Rank*, [arXiv:2410.20094v1](https://arxiv.org/abs/2410.20094v1), Theorem 3.16.

[Open the application](https://harsh23kashyap.github.io/sketch-budget/).

The 180 registered planning cases compare exact worst-case errors and payload costs. Independent repetition lowers cost in 72 cases and ties in 108 against the best single sketch in the registered width grid. Since one trial is allowed, no losses is true by construction. This is a practical finite-grid extension, not a new asymptotic rank algorithm or a reproduction of the communication lower-bound theorem.

`PROTOCOL.md` records the prospective design, `READING.md` the full paper coverage, `FINDINGS.md` the results and limits, and `EVIDENCE_SEAL.json` the scientific-file hashes. The downloaded paper is not redistributed.

Run from this directory with Python 3.11+ and Node 20+:

```sh
python3 study/check_seals.py
python3 study/check.py
node study/check_site.mjs
python3 -m http.server 8000 --directory website
```

To regenerate the exact scientific results, run `python3 study/run.py`. It uses rational arithmetic, not Monte Carlo. The independent checker uses a different counting expression plus direct span enumeration for 18 small finite-field settings. The browser engine is separately checked on 3,379 matrices and linear sketch identities. GF(4) uses x²+x+1, never integer arithmetic modulo four.

Payload accounting uses two parties' Lk² field elements at ceil(log₂ q) bits per element. Shared randomness, metadata, computation and network overhead are excluded. The browser's editable 2×2 desk is a separate illustration and does not change the registered results.

The website has no external runtime dependencies. `website/` is the explicit publication allowlist; local sources and private QA are excluded. `WEBSITE_RELEASE.json` binds the published runtime files. See `QA.md` for observed checks and manual gaps.
