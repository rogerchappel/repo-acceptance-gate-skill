# Tasks

## V1

- [x] Detect core repository evidence files.
- [x] Detect package scripts and validation shell scripts.
- [x] Evaluate local policy requirements.
- [x] Emit Markdown and JSON acceptance packets.
- [x] Recommend `ship`, `incubate`, or `block` from deterministic evidence.
- [x] Add fixture-backed tests for complete, docs-only, sparse, and policy-failing repos.

## Later

- [ ] Add language-specific detectors beyond Node packages.
  - [ ] Python metadata (bounded first slice): detect a root `pyproject.toml` and `requirements.txt` as independent presence signals; do not execute Python, resolve/install dependencies, or infer test/build quality from names alone. Defer setup.cfg/setup.py and nested-project discovery until separately scoped.
  - [ ] Rust metadata (bounded first slice): detect a root `Cargo.toml` as a project manifest; do not invoke Cargo, resolve dependencies, or treat `Cargo.lock` alone as a project.
  - [ ] Keep Node package/script evidence and existing acceptance recommendations unchanged when adding these signals.
  - [ ] Add isolated fixtures for Python and Rust metadata, including an empty directory and a lockfile-only Rust directory; assert JSON/Markdown evidence and ensure no host tools or network access are needed.
  - [ ] Acceptance: fixture-backed tests prove each supported root signal independently, absent signals remain false, lockfile-only Rust is not classified as a manifest, and all existing Node fixture outputs remain unchanged. Document the exact supported filenames and limitations before implementation.
- [ ] Export GitHub PR body snippets.
- [ ] Add SARIF-style machine output.
