# Docs

Documentation lives under `docs/`, organized by concern. Everything here is
maintainer-facing unless the purpose column says otherwise. This file is the
index/navigation entry point.

## Index

| Path | Purpose | Audience |
| --- | --- | --- |
| `architecture.md` | Source layout, module layering, rewind/checkpoint pipelines, open directions | maintainers |
| `boundaries.md` | Design boundaries: what the plugin owns, what it leaves to other tools, and why | users / maintainers |
| `contracts/engine-v1.md` | The v1 engine contract: health/preview/commit, stable codes, action and command takeover, invariants | users / maintainers |
| `contracts/integration.md` | Developer guide for driving the engine from another plugin: minimal integration, recipes, failures, takeover, packaging | developers |
| `format.md` | Durable on-disk format spec (`meta.json`, checkpoint manifests, version files, validation, GC) | maintainers |
| `security-model.md` | Security model: trust boundary, containment, crash safety, non-goals | maintainers |
| `harness-reference.md` | DeepSeek Harness interface reference (subsystems + key source) | maintainers |
| `snapshot-auto-cleanup.md` | Global snapshot auto-cleanup policy | users / maintainers |
| `compat/audit.md` | Compatibility audit: invariants, open upstream gaps, probe matrix | maintainers |
| `compat/tracking-boundary.md` | Which files a rewind restores: the file-checkpoint tracking boundary | users / maintainers |
| `compat/diagnostics.md` | Opt-in browser diagnostics and build identification | users / maintainers |
| `release/release.md` | Release workflow & DSH peer-version alignment | maintainers |

Repo-root docs outside `docs/`: `SECURITY.md` (vulnerability-reporting policy),
`CONTRIBUTING.md`, and `CHANGELOG.md` (per-release notes, kept out of the npm
tarball).
