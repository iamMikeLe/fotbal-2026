---
description: Run the quality gate - every check the project has, in order - stopping at the first failure.
---

# /check

Run each check in this order. Stop at the first non-zero exit and report it.

1. `npm run lint` - on failure print `FAILED: lint` and the violations, then stop.
2. `npm run build` (type check, then Vite build) - on failure print `FAILED: build` and the errors, then stop.

There is no format or test tooling yet; add its step here when it lands.

If all pass, print `QUALITY GATE: CLEAN` followed by each check's name with a ✓.
