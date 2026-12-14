<!--
  AGENTS.md — the same praxis constitution, for agents that read AGENTS.md
  (Codex, etc.). The block between the praxis:shared markers is a VERBATIM
  mirror of the one in CLAUDE.md — the pre-commit gate (Gate E) blocks the
  commit if the two drift. Edit the shared rules in either file, then copy the
  block into the other and stage both.
-->

<!-- praxis:shared:begin -->
# {{PROJECT_NAME}}

## System map
<!-- The lay of the land: services/apps/repos, ports, and one-line roles. -->
| Component | Port | Role |
|---|---|---|
| {{app}} | {{port}} | {{role}} |

## Change size — pick the workflow FIRST (do not skip)
A four-doc set for a typo makes people bypass the whole system, so it dies. Size
the change first, then follow the matching workflow:

**Big change** — any ONE of: a new source file, ≥100 lines of code changed, a new
API/endpoint, infra change, a new dependency, or a rule change. → full flow below.

**Small change** — none of the above (typo, copy tweak, tiny bugfix). → skip
spec/scope/deferred: just make the change, bump the deploy trigger if code
changed, add **one `CHANGELOG` line** and tick `backlog.md`. Done.

### Big-change work order
1. **Check the backlog first** — read `docs/requirements/backlog.md` before starting new planning; mark handled items ✅ + version.
2. Write **`docs/spec/plan-vX.Y.Z.md`** (spec) — clone the latest, edit as a diff. Every new feature spec states 3 lines: **placement / credential storage / existing pattern it follows**.
3. Write **`docs/scope/scope-vX.Y.Z.md`** — MVP scope at file/function granularity.
4. Update **`docs/deferred/backlog-vX.Y.Z.md`** — move non-MVP items here.
5. Implement.
6. **Bump the deploy trigger file (`{{VERSION_FILE}}`) in every affected area** — the agent does this WITHOUT being told; CI won't fire otherwise.
7. Write **`docs/done/done-vX.Y.Z-{timestamp}.md`** + one CHANGELOG line + mark the backlog item ✅.

## Delegated responsibilities (agent does these unprompted)
<!-- The steps humans forget. Name them so the agent owns them. -->
- Bump `{{VERSION_FILE}}` whenever you touch deploy-affecting code.
- `{{VERSION_FILE}}` is exactly one non-empty line — no blank second line (`printf '%s' "<ver>" > {{VERSION_FILE}}`).

## Do NOT
<!-- Each rule earns its place by having caused a real incident. Add the "why".
     The first four are universal starters — keep or replace with your own. -->
- Do not push if the build/checks fail — chain `check && commit && push`. (why: a broken build shipped once.)
- Do not edit code with `sed`/blind replace — use exact-match edits only. (why: a stray match corrupted a file.)
- Do not offer a "quick fix" that skips diagnosis — go diagnose → plan → implement. (why: shortcuts mask the cause and it resurfaces.)
- Do not micro-bump-spam deploys — batch related changes into one version bump. (why: deploy churn and keepalive thrash.)
- {{add your own hard-won rules}}

## Publication scope

At adoption, ask personal or project-shared, independently of harness type.
If the user delegates with "apply appropriately" or equivalent, default to
personal; preserve an explicit existing choice. `harness/config/sharing` records
personal/shared. Personal keeps `harness/` and `docs/requirements`, `spec`, `scope`,
`deferred`, `done`, `adr` local. User guides and public changelogs may be committed.
Use `scripts/configure-sharing.sh`; never force-add private files or interpret a
generic push request as approval to publish them. Review the actual contents
before a shared transition. No automatic untracking or history rewriting.
The commit gate checks this scope; personal records are not part of the
code-plus-docs publication cycle. Shared scope still excludes runtime state.

## Task harness

`harness/` is installed by default, initially with no type selected. Before
adoption, ask the user to choose development or infrastructure via `praxis-init`
and persist it in `harness/config/profile.json`; honor an existing explicit choice.
The development work order/change-size rules above apply only to development.
For infrastructure, follow `harness/profiles/infrastructure/README.md`: configure
one task registry and its workflow, inspect existing tasks before creating work,
and reconcile scope, ownership, completion evidence and handoff records. The CLI
checks records against a fresh snapshot; it does not execute server commands or
write to a registry. Preserve existing operational rules and authorization;
do not substitute the development flow or equate a plan with applied changes.
Use `praxis-task` to route requests by type. Development requires real checks and
revalidation after code changes. CI stays off for both unless explicitly requested.

## Architectural decisions

For a durable architectural choice or an explicit ADR request, follow
`.claude/commands/praxis-adr.md` (Codex: `$praxis-adr`). Draft the context,
decision, alternatives and consequences, present them to the user and record
explicit approval of that exact content before accepting. Do not infer approval
from silence or fabricate evidence. This applies to both harness types. ADR
acceptance does not itself authorize execution or publication. Preserve accepted
history and create a linked new ADR for a changed decision. `docs/adr/` is local
under personal scope; `adr check` tests records, not authentic user consent.

## Automated gate
The mechanically-checkable rules above are enforced at commit time by
`.githooks/pre-commit` → `scripts/check-conventions.sh`. Enable once per clone:
`bash scripts/install-hooks.sh`. Bypass (emergency): `git commit --no-verify`.
When a retro produces a new checkable rule, add a gate to that script.
<!-- OPTIONAL — keep this section in both entrypoints only with the multi-session module. -->
## Multi-session rule

Give each writing worker an isolated Git worktree, explicit paths, and checks.
Workers report changed paths, check results, and any shared changes needed.
The main session owns shared rules, plans, changelog, shared version files,
integration and publication. Stage explicit paths. Use Claude Code's `worker`
or Codex's `praxis_worker` when the corresponding project agent is available.
<!-- /multi-session module -->

<!-- praxis:shared:end -->

## Commit attribution
AI-agent commits should be identifiable as such on GitHub. End every commit
message with this trailer (Claude Code adds its own equivalent automatically —
GitHub renders the trailer as a co-author on the commit):

```
Co-Authored-By: Codex <noreply@openai.com>
```

Delete this section if your team's policy is to not mark AI involvement.

## Memory (agent-neutral, read on demand)
Durable cross-session facts live in `.claude/memory/` — one fact per file,
indexed in `.claude/memory/MEMORY.md`. The directory is plain markdown, not
Claude-specific: when a task touches a topic, read the index and open the
matching files. Save new durable facts there (and index them) instead of
re-learning them every session.

Everything there is committed and reviewed like code, so keep personal notes out
of it: use a `user-*.md` / `*.local.md` file (both git-ignored) or your own agent
memory outside the repo. This repo never links or moves anything under your
personal agent directory; if an older ic-praxis version did, undo it with
`bash scripts/unlink-claude-memory.sh`.

## What auto-loads here and what doesn't
The commit gate (`.githooks/pre-commit` → `scripts/check-conventions.sh`) is a
git hook — it fires no matter which agent (or human) makes the commit.
Codex discovers the native adapters in `.agents/skills/`; each adapter routes to
the matching canonical procedure under `.claude/commands/` or
`.claude/skills/`, so the workflow has one maintained source. The opt-in
multi-session module provides a Codex worker in `.codex/agents/` and an advisory
hook in `.codex/hooks.json`. Review new hooks with `/hooks`.
