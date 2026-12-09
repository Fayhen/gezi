---
name: Bug
about: Something does not work the way the spec or the design says
labels: bug
---

### Problem

<!-- What the person sees, where, and under which conditions (theme, language, width, browser).
Measured evidence: command output, a Playwright measurement, a snippet of the generated HTML. -->

**Reproduce:**
1. <!-- numbered steps, starting from a URL or a known state -->

**Expected:** <!-- what the spec or the design says -->

**Environment:** <!-- browser, OS, width, theme, language; only for UI or PDF issues -->

### Cause

<!-- File and mechanism, if already known. Otherwise delete this section. -->

### Proposal

<!-- Only if the fix is not obvious from the cause. With alternatives, one per bullet, in bold. -->

Out of scope: <!-- delete if there is nothing -->

### Done when

- [ ] <!-- the fixed behavior, verifiable -->
- [ ] <!-- a test that fails on main and passes afterwards (unit or e2e) -->
- [ ] `pnpm lint`, `pnpm test` and `pnpm test:e2e` pass.
