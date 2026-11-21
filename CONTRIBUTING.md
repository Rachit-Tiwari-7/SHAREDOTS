# Contributing to Sharedots

Thank you for your interest in contributing to **Sharedots** — Universal Distributed Compute Network. This guide covers everything you need to get from zero to a merged pull request.

---

## Table of Contents

1. [Code of Conduct](#1-code-of-conduct)
2. [Reporting Issues](#2-reporting-issues)
3. [Development Environment Setup](#3-development-environment-setup)
4. [Branching Model](#4-branching-model)
5. [Coding Standards](#5-coding-standards)
6. [Commit Message Conventions](#6-commit-message-conventions)
7. [Pull Request Process](#7-pull-request-process)
8. [Testing Requirements](#8-testing-requirements)
9. [Code Review Expectations](#9-code-review-expectations)
10. [Adding a New Execution Engine](#10-adding-a-new-execution-engine)

---

## 1. Code of Conduct

By participating in this project, you agree to maintain a respectful and welcoming environment for all contributors regardless of experience level, background, or identity. Harassment, discriminatory language, and personal attacks are not tolerated.

---

## 2. Reporting Issues

Before opening a new issue, please:

1. Search [existing issues](https://github.com/Rachit-Tiwari-7/SHAREDOTS/issues) to avoid duplicates.
2. Check the [SECURITY.md](SECURITY.md) file if your issue involves a potential vulnerability — **do not open a public issue for security problems**.

### Bug Reports

Include:
- Sharedots version / commit SHA.
- Operating system and version.
- Node.js version (`node -v`), Rust version (`rustc --version`), Python version (`python --version`).
- Minimal reproduction steps.
- Full error output / logs (redacted of any secrets).
- Expected vs. actual behaviour.

### Feature Requests

Include:
- Clear problem statement — what you are trying to accomplish.
- Proposed solution or API sketch.
- Alternatives considered.
- Willingness to implement (helps prioritise).

---

## 3. Development Environment Setup

### Prerequisites

| Tool | Version | Install |
|---|---|---|
| Node.js | ≥ 20.0.0 | https://nodejs.org/ |
| pnpm | ≥ 10.x | `npm install -g pnpm` |
| Rust | stable | https://rustup.rs/ |
| Python | ≥ 3.11 | https://www.python.org/ |
| Git | ≥ 2.40 | https://git-scm.com/ |

### Full Setup

```bash
# Fork, then clone your fork
git clone https://github.com/<your-username>/SHAREDOTS.git
cd SHAREDOTS

# Add the upstream remote
git remote add upstream https://github.com/Rachit-Tiwari-7/SHAREDOTS.git

# Install workspace dependencies
pnpm install

# Install Python dependencies
pip install numpy cloudpickle pytest pytest-xdist

# Build all TypeScript packages
pnpm -r build

# Build the Rust daemon
cargo build --manifest-path Cargo.toml

# Run the full test suite to verify your environment
pnpm test && python -m pytest && cargo test --manifest-path Cargo.toml
```

---

## 4. Branching Model

| Branch | Purpose |
|---|---|
| `main` | Always passing CI; latest stable development |
| `feature/<short-description>` | New features (branch from `main`) |
| `fix/<issue-id>-short-description` | Bug fixes (branch from `main`) |
| `docs/<short-description>` | Documentation-only changes |
| `chore/<short-description>` | Tooling, CI, dependency updates |

**Rules:**
- Never commit directly to `main`.
- Keep feature branches short-lived — open a draft PR early.
- Rebase on `main` before marking a PR ready for review.
- Delete branches after they are merged.

```bash
# Start a new feature
git fetch upstream
git checkout -b feature/wasm-fuel-metering upstream/main

# Keep in sync
git fetch upstream
git rebase upstream/main
```

---

## 5. Coding Standards

### TypeScript

- Strict TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`).
- No `any` without an explanatory comment.
- All public SDK/protocol types must have JSDoc comments.
- Prefer `node:` prefix for built-in imports (`import { readFileSync } from "node:fs"`).
- Use ES modules (`"type": "module"`) — no CommonJS.
- Format with the project's `tsconfig.json` settings; run `pnpm -r typecheck` before pushing.

### Rust

- `cargo clippy --all-targets -- -D warnings` must pass with zero warnings.
- `cargo fmt` must produce no diff.
- Use `anyhow::Result` for error propagation in application code.
- `unsafe` is not permitted without a safety comment and maintainer approval.

### Python

- PEP 8 compliant; type hints for all public function signatures.
- Docstrings in Google style for public API.
- No global mutable state.

### General

- Keep functions small and single-purpose.
- Write for readability first; optimise only with profiling evidence.
- All new public APIs require at least one test.
- Never check in secrets, keys, or tokens.

---

## 6. Commit Message Conventions

Sharedots uses [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <imperative short description>

[optional body — explain WHY, not WHAT]

[optional footer — references, breaking changes]
```

| Type | When to use |
|---|---|
| `feat` | New feature |
| `fix` | Bug fix |
| `docs` | Documentation only |
| `test` | Adding or fixing tests |
| `refactor` | Code change without feature/fix |
| `perf` | Performance improvement |
| `chore` | Build, CI, dependency updates |
| `ci` | CI/CD configuration |

**Scopes:** `coordinator`, `daemon`, `protocol`, `sdk`, `sdk-python`, `cli`, `tui`, `dashboard`, `engines`, `docs`, `ci`.

**Examples:**

```
feat(daemon): add NVIDIA ROCm GPU discovery probe
fix(scheduler): release reservation on task timeout before eviction
docs(sdk-python): add .map() usage example for Monte Carlo
test(coordinator): add concurrent task completion race condition test
```

**Breaking changes:** Add `BREAKING CHANGE:` in the footer and append `!` after the type:

```
feat(protocol)!: change MessagePack worker registration field order

BREAKING CHANGE: WorkerRegister message layout changed; bump wire version.
```

---

## 7. Pull Request Process

1. **Open a draft PR early** — this prevents duplicate effort and gets early feedback.
2. **Fill in the PR template** — describe what changes were made and why.
3. **Link related issues** — use `Closes #<issue>` or `Fixes #<issue>` in the PR body.
4. **Ensure CI passes** — all three CI jobs (TypeScript+Python, Rust, E2E) must be green.
5. **Self-review first** — read your own diff and add inline comments where the intent is non-obvious.
6. **Request review** — tag a maintainer when the PR is ready.
7. **Address review comments** — push fixup commits; do not force-push after review has started (unless requested).
8. **Squash on merge** — maintainers will squash-merge to keep `main` history clean.

### PR Checklist

- [ ] Code follows the style guidelines above.
- [ ] New/changed public APIs have JSDoc or docstring coverage.
- [ ] Tests added for all new behaviour.
- [ ] All existing tests still pass (`pnpm test && python -m pytest && cargo test`).
- [ ] `README.md` and relevant `docs/` files updated if applicable.
- [ ] No secrets or credentials in the diff.
- [ ] `CHANGELOG` or PR description documents user-facing changes.

---

## 8. Testing Requirements

| Test type | Command | Requirement |
|---|---|---|
| TypeScript unit + integration | `pnpm test` | All 89 tests must pass |
| Python SDK | `python -m pytest` | All 24 tests must pass |
| Rust daemon | `cargo test --manifest-path Cargo.toml` | All tests, 0 warnings |
| E2E acceptance | `bash ./scripts/e2e.sh` | 8-step suite must exit 0 |
| Type checking | `pnpm -r typecheck` | No TypeScript errors |
| Rust linting | `cargo clippy --all-targets -- -D warnings` | Zero warnings |

**Test coverage expectations:**
- Every new execution engine must have a unit test verifying `NOT_IMPLEMENTED` or actual execution.
- Every new Coordinator subsystem change must have an integration test.
- Scheduler changes require new scheduler unit tests covering edge cases.

---

## 9. Code Review Expectations

**As an author:**
- Keep PRs focused — one logical change per PR.
- Explain non-obvious decisions in the code, not just the PR description.
- Respond to review comments within 48 hours.
- Be open to redesign feedback — it is not personal.

**As a reviewer:**
- Review within 72 hours of being tagged.
- Be specific — point to the exact line; explain what to change and why.
- Distinguish blocking changes (`Blocking:`) from suggestions (`Nit:`).
- Approve only when you would be comfortable owning the code yourself.
- Approve the PR after all blocking comments are resolved — do not leave authors hanging.

---

## 10. Adding a New Execution Engine

The engine interface is in [`engines/`](engines/). Each engine is a TypeScript package that:

1. Exports an `execute(task: TaskSpec): Promise<TaskResult>` function.
2. Returns `{ ok: false, code: "NOT_IMPLEMENTED" }` with HTTP 501 if not yet built.
3. Has at least one vitest test proving the stub behaviour.
4. Is listed in the Tech Stack table in `README.md` with its status.

To wire a new engine into the daemon:
1. Add the runtime identifier to the `Runtime` Zod enum in `packages/protocol/src/`.
2. Add a match arm in `crates/sharedots-daemon/src/executor/` calling the new engine subprocess.
3. Update `engines/` with the TypeScript adapter.
4. Add an example job spec in `examples/`.
5. Update the Coordinator scheduler's eligibility filter if the engine needs special capability matching.

---

*Questions? Open a [Discussion](https://github.com/Rachit-Tiwari-7/SHAREDOTS/discussions) or ping a maintainer in the issue.*
