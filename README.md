# ic-praxis

> **English** · [한국어](README.ko.md)

**Praxis for AI coding agents.** Reflection becomes action — every retro turns into a pre-commit gate, so the same mistake can't ship twice and your project keeps teaching itself.

Most "AI rules" setups are a `CLAUDE.md` full of good intentions that go stale in a month. `ic-praxis` is the missing half: the rules you *write down* get *mechanically enforced* at commit time. When something breaks, you add a gate — and it stays fixed.

> The name: *praxis* is reflection turned into action — you learn a lesson, then you enforce it. This automates that loop for a project's conventions, so the team (and its agents) grow into solving problems once, not repeatedly.

---

## Why ic-praxis exists

It was extracted from running a real platform: a single hub repo coordinating one web frontend and ~17 backend services, each with its own deploy pipeline. At that scale, the same class of mistake kept recurring:

- **Silent non-deploys.** A code change shipped, but the file CI watches to trigger a build wasn't bumped — so the pipeline never fired and the fix never reached production. Nobody noticed until it broke again.
- **Rules that evaporate.** A lesson learned the hard way ("always do X") lived in a `CLAUDE.md` or in someone's head, and was forgotten three weeks later — reproducing the exact same incident.

Writing rules down wasn't enough. **Documents don't stop a bad commit; they only describe what a good one looks like.** The fix was one move: take every rule a machine *can* check, and enforce it at commit time. Forget the version bump? The commit is blocked, with the reason printed. Paste a secret? Blocked.

That is praxis — each incident becomes a rule the project enforces on itself, so it never re-learns the same lesson. This repo packages that loop so any project can adopt it in one command.

---

## What you get

A five-axis scaffold, dropped into any repo:

| Axis | File(s) | What it does |
|---|---|---|
| **1. Constitution** | `CLAUDE.md` + `AGENTS.md` | Rules the agent reads every session: work order, delegated responsibilities, hard "Do NOT"s (each with its *why*). One shared rule block, mirrored in both files and **drift-gated** — Claude Code and Codex read the same law. |
| **2. Four-stage docs** | `docs/` | Change freezes into a spec → scope → backlog → done trail before it becomes code. |
| **3. The praxis gate** ⭐ | `scripts/check-conventions.sh` + `.githooks/pre-commit` + `.github/workflows/praxis-gate.yml` | Blocks commits that violate mechanically-checkable rules: deploy-trigger not bumped, malformed version file, secret/taboo patterns. **Local checks by default** after enabling the hook. The CI workflow is installed only with `--ci`; it repeats the checks on the hosting service after a push or pull request. |
| **4. Shared memory** | `.claude/memory/` | Team knowledge, one fact per file, indexed in `MEMORY.md` and **read on demand** — git-versioned, so lessons survive context resets and travel by PR. Personal notes stay out (`user-*.md` / `*.local.md` are git-ignored). Ships a few universal starter rules. |
| **5. Verify skill** | `.claude/skills/verify-app/` + `.agents/skills/verify-app/` | Reusable end-to-end checks instead of throwaway scripts (the procedure is the skill; the runnable helpers live in `scripts/`). Claude Code and Codex each get a native entrypoint to one canonical procedure. |

The heart is axis 3 feeding axis 1: **a retro that produces a checkable rule becomes a gate that can't be forgotten.**

Those five are the **core** — always applied. Shape-specific concerns (monorepo,
multiple parallel sessions, k8s deploy) are [opt-in modules](#selective-application--modules)
you turn on only where they fit, so a simple repo stays simple.

### Which agents does it work with?

Praxis owns the rules; agents only provide entrypoints. The enforcement layer
(git hook) is agent-neutral by construction — it fires no matter *what* staged
the commit. The constitution ships as two native entrypoints sharing one
marker-delimited rule block, and **Gate E blocks any commit where the two
drift** — so switching between Claude Code and Codex never splits the rules.

| Layer | Claude Code | Codex (`AGENTS.md` readers) |
|---|---|---|
| Constitution | `CLAUDE.md` — native | `AGENTS.md` — native, **drift-gated** against `CLAUDE.md` |
| Commit gate + `docs/` flow | portable (agent-independent) | portable |
| Memory `.claude/memory/` | auto-loaded each session | read-on-demand — `AGENTS.md` routes to the `MEMORY.md` index |
| Skills | `.claude/skills/` — native | `.agents/skills/` — native thin adapters to the same canonical procedures |
| Hooks / subagents (opt-in multi-session module) | `.claude/settings.json` and `.claude/agents/worker.md` | `.codex/hooks.json` and `.codex/agents/praxis_worker.toml` |

Only using one agent? Delete the entrypoint you don't use — the gate only
checks sync when both files exist.

AI commits stay identifiable: `AGENTS.md` ships a `Co-Authored-By` trailer rule
so Codex commits are marked as AI-assisted on GitHub, like Claude Code's
automatic trailer. Team policy differs? `/praxis-init` asks and removes it.

---

## Architecture

The five axes split into three jobs — *write* rules, *enforce* them, *retain* the lessons — and feed each other in a loop:

```mermaid
flowchart TB
    subgraph WRITE["✍️ Write the rules"]
        A1["① Constitution<br/>CLAUDE.md + AGENTS.md<br/>(one shared block, drift-gated)"]
        A2["② docs/<br/>four-stage flow"]
    end
    subgraph ENFORCE["🔒 Enforce at commit time"]
        A3["③ pre-commit gate<br/>check-conventions.sh<br/>(fires for ANY agent — or human)"]
    end
    subgraph RETAIN["🧠 Retain the lessons"]
        A4["④ shared memory<br/>.claude/memory/ (plain markdown)"]
        A5["⑤ verify-app skill"]
    end

    CC(["🤖 Claude Code"]) -. "reads CLAUDE.md" .-> A1
    CX(["🤖 Codex"]) -. "reads AGENTS.md" .-> A1
    A1 -- "checkable rules<br/>become gates" --> A3
    A2 -- "checkable rules<br/>become gates" --> A3
    A3 == "a blocked commit<br/>teaches a new rule" ==> A1
    A4 -. "informs future work" .-> A1
    A5 -. "proves changes<br/>actually work" .-> A3
```

The bold arrow is the point: enforcement flows **back** into the written rules. A commit that gets blocked isn't friction — it's the system teaching you the rule you were about to break.

### What happens at commit time

```mermaid
flowchart LR
    C["git commit"] --> H[".githooks/pre-commit"]
    H --> S["check-conventions.sh"]
    S --> G1{"deploy code changed<br/>but version not bumped?"}
    S --> G2{"version file<br/>malformed?"}
    S --> G3{"secret / taboo<br/>pattern present?"}
    S --> G4{"CLAUDE.md ↔ AGENTS.md<br/>rules drifted?"}
    G1 -- yes --> X["🚫 commit blocked<br/>+ reason printed"]
    G2 -- yes --> X
    G3 -- yes --> X
    G4 -- yes --> X
    G1 & G2 & G3 & G4 -- all clear --> OK["✅ commit proceeds"]
    X -. "fix, or --no-verify<br/>to bypass" .-> C
```

---

## Install

> **Best adopted *with* an AI agent, not just run.** The installer only copies
> generic files; the value comes from adapting them to *your* repo — tuning the
> gate to real deploy paths, and turning on only the [modules](#selective-application--modules)
> your project shape needs (monorepo? multiple parallel sessions? k8s deploy?).
> That's a judgment conversation, and `/praxis-init` is built to have it with you.
> Running the raw installer and walking away gives you a generic scaffold that
> only half-fits — which is exactly the "rules that go stale" problem this tool
> exists to solve. **Let an agent adopt it with you.**

> The installer itself only **copies the scaffold files into your repo**. It
> downloads itself to a temp dir and cleans up — ic-praxis' own
> repo/`.git`/`templates/` are never left in your project. Existing files are
> never overwritten (use `--force` to replace).

**A. Adopt with an AI agent (recommended)**

Point your agent (Claude Code or Codex) at this repo and say:

> "Scaffold ic-praxis into this project using the curl one-liner from
> https://github.com/icurfer/ic-praxis (do not clone it into the project), then run /praxis-init."

Then, inside Claude Code:

```
/praxis-init  <one line describing your project>
```

Using Codex? The scaffold installs a native repo skill:

```
$praxis-init  <one line describing your project>
```

The thin `.agents/skills/praxis-init/` adapter follows the same canonical
procedure as Claude Code, so both `CLAUDE.md` and `AGENTS.md` get filled from
one shared rule block and the gate keeps them in sync.

`/praxis-init` inspects your repo, fills every `{{placeholder}}` in `CLAUDE.md`
and the gate, **detects your project shape and confirms with you which modules to
turn on**, tunes the gate to your real deploy paths — and **proves it works by
making a deliberately-bad commit and showing it blocked.**

> ⚠️ **Don't `git clone` ic-praxis *inside* your project and run it there** — that
> leaves an `ic-praxis/` folder (with its own `.git`) in your repo. If you want a
> local copy, clone it **outside** your project and run
> `/path/to/ic-praxis/install.sh /path/to/your/project`.

**CI is off by default.** Installation does not create the praxis CI workflow,
including when using `--force`. Local commit checks work without CI. To enable
CI later, ask your agent to enable praxis CI, or re-run the installer with
`--ci` without `--force`. Existing workflows are preserved; reinstalling does
not turn off CI that was already configured.

**B. Raw installer (scripted / CI use)**

```bash
curl -fsSL https://raw.githubusercontent.com/icurfer/ic-praxis/main/install.sh | bash
# no curl? →  wget -qO- https://raw.githubusercontent.com/icurfer/ic-praxis/main/install.sh | bash
#
# flags: --multi-session (hub + parallel sessions)  --no-version (per-area repos)
#        --no-docs (already have a doc system)       --force (overwrite)
#        --ci (opt in to CI checks; off by default)
# passing flags through a pipe needs `bash -s --`:
#   curl -fsSL .../install.sh | bash -s -- --multi-session
```

**Works on Linux, macOS, and Windows (Git Bash).** The scripts run on stock
macOS bash 3.2 (no `declare -A`/`mapfile`) and a shipped `.gitattributes` pins
`*.sh`/hooks/`version` to LF so a CRLF checkout can't break the gate. On
Windows, run everything from **Git Bash**.

The installer writes **only inside the target repo** — never into your personal
`~/.claude/`. If the repo already has a `.gitignore` or `.gitattributes`, it
appends the missing lines instead of skipping the file, so the personal-file
guards (`settings.local.json`, `user-*.md`, `*.local.md`) always land.

Then activate the gate:

```bash
bash scripts/install-hooks.sh        # activate the commit gate (per clone)
```

Even after the raw installer, still run `/praxis-init` — the scaffold stays
generic until an agent tunes it to this project.

Removing it again: [`docs/uninstall.md`](docs/uninstall.md).

---

## The retro loop (why this is different)

```mermaid
flowchart LR
    I["💥 Incident<br/>something breaks"] --> W["Write the rule<br/>in the constitution / docs"]
    W --> Q{"Mechanically<br/>checkable?"}
    Q -- yes --> G["Add a gate in<br/>check-conventions.sh"]
    Q -- no --> R["Stays a written rule<br/>(agent-enforced)"]
    G --> P["🔒 Blocked at commit time<br/>— can't slip back"]
    P -. "next incident<br/>becomes one more rule" .-> I
```

Rules that depend on human memory break again. This moves as many as possible into the gate, one incident at a time.

---

## Where does a new rule go? (routing)

A retro produces a rule — but the *layer* you put it in decides whether it helps or
just taxes every session. ic-praxis routes each new convention to its right home:

```mermaid
flowchart TD
    N["New convention / lesson"] --> Q1{"Checkable at<br/>commit time?"}
    Q1 -- yes --> GATE["🔒 git pre-commit gate<br/>scripts/check-conventions.sh"]
    Q1 -- no --> Q2{"Should fire during the agent's<br/>tool use? block / modify / react"}
    Q2 -- yes --> HOOK["🪝 agent hook<br/>Claude Code and Codex<br/>opt-in pre-push reminders"]
    Q2 -- no --> Q3{"Repeatable multi-step<br/>procedure?"}
    Q3 -- yes --> SKILL["🧩 skill<br/>.claude/skills/ + .agents/skills/"]
    Q3 -- no --> Q4{"Durable fact to recall<br/>when relevant?"}
    Q4 -- yes --> MEM["🧠 memory<br/>.claude/memory/"]
    Q4 -- no --> RULE["📜 always-on rule<br/>constitution shared block<br/>(CLAUDE.md + AGENTS.md)"]
```

Pick the **semantic layer first** (gate / hook / skill / memory / always-on);
the agent-native file it lands in is just that layer's adapter.

| Home | Fires when | Put here |
|---|---|---|
| **git gate** `check-conventions.sh` | every `git commit` — any agent, any human | mechanically checkable musts (version bump, secrets, file format, constitution drift) |
| **agent hook** — `.claude/settings.json` or `.codex/hooks.json` | a matching tool call, mid-work | block / auto-fix / react to an agent action (format-on-write, block a path) |
| **skill** — `.claude/skills/` for Claude Code, `.agents/skills/` thin adapters for Codex | a matching task, on demand | repeatable procedures (init, review, verify) with one canonical workflow |
| **memory** `.claude/memory/` *(auto-loaded in Claude Code; `AGENTS.md` routes Codex to the index)* | recalled by relevance | durable project facts & feedback |
| **constitution rule** — the `praxis:shared` block in `CLAUDE.md` + `AGENTS.md` | every session, always loaded | judgment conventions the agent must always keep |

Rule of thumb: **the more mechanical and the more often it must fire, the harder the
layer** (gate → hook → skill → memory → always-on rule). Putting a narrow rule in an
always-loaded layer silently taxes every unrelated session. `/praxis-init` places each
rule for you on setup; `/praxis-review` re-checks placement as the project grows.

---

## Customizing the gate

Open `scripts/check-conventions.sh` — the config block at the top:

- `AREA_CODE_RE` / `AREA_VFILE` — parallel arrays: for each deployable unit, the
  code paths whose change *must* be deployed → the deploy-trigger file that must
  be bumped with them. One area for a single-deploy repo; one per unit for a monorepo.
- `FORBIDDEN_PATTERNS` + the `key: value` secret gate — secrets, debug leftovers,
  banned APIs. Quoted values (`foo = "..."`, YAML/Helm `foo: "..."`) are checked in
  every file; **bare values** (`foo: hunter2...`, `FOO=...`) are checked in
  config-style files (`.env`/`.yaml`/`.ini`/… — widen `BARE_VALUE_FILES_RE` if
  needed). The placeholder allowlist (`CHANGE_ME`, `{{...}}`, …) is applied to the
  **extracted value only**, so a comment elsewhere on the line can't exempt a real
  secret. The key list covers `password`/`token`/`api_key`/`secretKey` **and**
  `jwtSecret` / `clientSecret` — add your own key names here when a project keeps
  them under a different word.
- `SECRET_ALLOWLIST` *(optional)* — for a value that is plaintext **by policy**
  (a demo admin password, a fixture token), one narrow exception per entry:
  `'FILE_PATH_RE|LINE_RE'`. Write the real value into the line regex, so rotating
  or changing it makes the gate fire again until someone re-approves. This is the
  alternative to `--no-verify` or switching the gate off; literal AWS keys and
  private keys (`FORBIDDEN_PATTERNS`) can never be allowlisted.
- `DEPLOY_MANIFESTS` *(optional)* — keep a version bump in sync with the image tag
  in a Helm/k8s/compose manifest, so you can't ship a bump that deploys the old image.

Add a new gate whenever a retro gives you a checkable rule. That's the whole discipline.

## Selective application — modules

ic-praxis started as one repo's shape; not every project is that shape. The core
(constitution + gate + docs + memory + verify) always applies. Everything
shape-specific is an **opt-in module** — `/praxis-init` detects your repo and
confirms each with you, or set it explicitly with an installer flag:

| Module | Turn on when | What it adds | Enable |
|---|---|---|---|
| **monorepo** | >1 deployable unit | per-area `AREA_CODE_RE`/`AREA_VFILE`, no root `version` | `/praxis-init` detects · `--no-version` |
| **multi-session** | a project run with parallel sessions | Scoped workers and pre-push reminders for Claude Code and Codex | `install.sh --multi-session` · `/praxis-init` asks |
| **deploy-manifest** | k8s / Helm / compose | `DEPLOY_MANIFESTS` sync gate (version ↔ image tag) | `/praxis-init` detects |

The **multi-session** module exists because the five axes discipline a *single*
session well, but independent sessions sharing one working tree overwrite each
other's hub edits silently (git sees no conflict). The module's answer: one main
session coordinates workers and owns shared files, integration and publication.
Give each writing worker an isolated Git worktree and explicit paths.

In Codex, ask for the project agent `praxis_worker` and pass its worktree and
paths. The optional pre-push reminder requires Node.js 18+ on the PATH and hook
review (`/hooks`) in a trusted project. Reinstalling preserves existing files.
If `.codex/hooks.json` already exists, review and merge the new hook explicitly.
[Codex subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents) · [Codex hooks](https://learn.chatgpt.com/docs/hooks#review-and-trust-hooks)

## Shared repo? Two things to decide

A solo repo and a team repo want different defaults here. ic-praxis assumes the
**shared** case: everything it installs lives inside the repo, and your personal
`~/.claude/` is never touched. Two boundaries are worth deciding out loud.

**1. `.claude/memory/` is team knowledge, not your notebook.** It is committed and
reviewed like code, and it is read **on demand** — the constitution tells the
agent to open `MEMORY.md` when a task touches a topic. Personal notes go in
`.claude/memory/user-*.md` or `*.local.md`, both git-ignored by the shipped
`.gitignore`. (Up to v0.5.3 a `setup-claude-memory.sh` script symlinked the repo
into your personal memory path to get auto-loading; on a shared repo that leaked
personal notes into the team's working tree, and the encoded path depended on
which directory you opened the session in. It was removed in v0.6.0 —
`scripts/unlink-claude-memory.sh` undoes it and restores your backup.)

**2. A committed `.claude/` reaches every teammate.** A repo-level `.claude/`
outranks each person's `~/.claude/`: `settings.json` keys committed here win over
their personal ones, hooks declared here fire in their sessions too, and a
command or skill with the same name shadows theirs. That is fine for rules the
team agreed on — but it means committing `.claude/settings.json` (which the
**multi-session** module does) changes everyone's environment. Decide it as a
team; `/praxis-init` asks before enabling that module.

## Running alongside another ruleset

ic-praxis governs the **process** — what a change must carry before it can commit.
Plenty of popular rulesets govern the **code** (minimalism ladders, style guides,
review heuristics). The two are orthogonal and compose well; the only real
collision is over the constitution files. Three ways to keep them apart, best first:

1. **Install it as a plugin.** Most rulesets ship a plugin for Claude Code / Codex.
   A plugin lives in the agent's own layer and never touches your repo, so there is
   nothing to collide with. File-copy instructions are usually just the fallback for
   agents that have no plugin system — don't reach for them first.
2. **Put it in the global constitution.** Agents that read `AGENTS.md` also read a
   global one (`~/.codex/AGENTS.md` for Codex). A code-level ruleset you want in
   *every* project belongs there anyway, and your project's `AGENTS.md` stays yours.
3. **Append it below the marker.** If it must live in this repo, add it as its own
   section **after `<!-- praxis:shared:end -->`**. That area is free — the shipped
   `AGENTS.md` already uses it for its own sections. Append, never overwrite.

**What you must not do is replace `CLAUDE.md` or `AGENTS.md` wholesale** with
another project's file — that silently deletes your constitution. Gate E catches
it: if one entrypoint carries the `praxis:shared` block and the other doesn't, or
the two blocks drift, the commit is blocked with the reason printed.

## What the gate does *not* do

The gate stops **discipline lapses** (a forgotten version bump, a pasted secret, a
malformed file), not **logic bugs**. Measured on one real 316-commit adoption, the
gates would have caught the version-bump misses and the secret leaks — and zero of
the 57 `fix:` commits. Set expectations accordingly: the value is removing the
recurring "cleanup" commits and blocking silent non-deploys, not catching your bugs.

## Starter rules — keep what fits, delete the rest

`.claude/memory/` ships a few **universal** working rules, each marked
`(STARTER RULE — keep it or delete it.)`:

- `feedback_diagnose_before_assume` — reproduce with a real probe before guessing
- `feedback_no_quick_fix` — diagnose → plan → implement; no shortcut that skips diagnosis
- `feedback_verify_before_done` — exercise the change end-to-end before calling it done
- `feedback_push_is_one_cycle` — code + docs/worklog ship together; batch deploys

They're **starters, not law.** Keep the ones that fit your team, delete the rest,
and prune the matching lines in `.claude/memory/MEMORY.md`. The real value comes
from the rules *your* incidents teach you — add those as you go. (`/praxis-init`
will help you curate this on first setup.)

## Grows with you — and stays curated

This system is designed to **grow**: every incident adds a rule, a gate, a memory.
That compounding is the point — but growth without curation becomes noise (stale
rules, dead gates, an index that drifts). So two forces run in balance — **grow**
(reflection → a new rule) and **curate** (prune what no longer earns its place):

```mermaid
flowchart TB
    A["Adopt<br/>tiny scaffold — a few scripts + starter rules"] --> B{"Incident or lesson?"}
    B -- "every time" --> C["Reflect → encode a rule<br/>+ a gate if checkable"]
    C --> D["📈 GROW<br/>rules · gates · memory accrue"]
    D --> E["Enforced on every commit<br/>— the team stops repeating it"]
    E --> B
    D -. "periodically" .-> F["🧹 CURATE — /praxis-review<br/>prune stale rules & dead gates"]
    F --> G["Stays lean & high-signal<br/>only what your incidents earned survives"]
    G -. feeds .-> D
```

The two commands behind the **curate** half:

```bash
bash scripts/praxis-review.sh   # structural sprawl: orphan/dangling memory, growth stats
```
```
/praxis-review                  # + judgment: prune stale rules & dead gates (proposes, you confirm)
```

The result is a system that **starts tiny, grows only what your incidents earn, and
curates itself** — the opposite of shipping someone else's mega-framework on day one.

## Personal or project-shared installation

Adoption asks how you want to use the scaffold: **personal** or **project-shared**.
If you tell the AI to “apply it appropriately” or use its judgment, the default is
**personal**, announced without an unnecessary extra question. An explicit
existing choice takes precedence. This is separate from the harness type choice.

| Scope | Harness and development records | Public user guides / changelogs |
|---|---|---|
| Personal (default) | Local only: `harness/`, `docs/requirements/`, `spec/`, `scope/`, `deferred/`, `done/`, `adr/` | May be committed |
| Project-shared (explicit opt-in) | Reviewed tools and documents may be committed | May be committed |

```bash
bash install.sh /path/to/project          # personal by default; preserve existing scope
bash install.sh --shared /path/to/project # explicit shared selection
# In an installed project, after reviewing the change with the user:
bash scripts/configure-sharing.sh personal
bash scripts/configure-sharing.sh shared
```

Personal exclusions use `.git/info/exclude` without adding team-wide exclusions
to `.gitignore`. Non-Git targets and worktrees with external Git metadata use a
managed `.gitignore` fallback instead; re-run the helper after `git init` to migrate
it. Other ignore rules are preserved. The scope lives in `harness/config/sharing`.

A local commit check blocks staged personal paths and runtime records, including
force-adds; shared files need the shared declaration staged too. Existing tracked
files are reported, not automatically untracked or erased from history. Ordinary
“push” requests do not approve publishing private records. Review actual contents
before shared selection; for a few public results, export a curated summary.
The hook is bypassable and does not prove human approval. Existing custom hooks
must integrate `scripts/check-sharing.sh`. CI remains off by default.

Agent rules, shared memories and other scripts retain their existing publication
policies; this is scoped exclusion, not a private copy of the entire repository.
In ic-praxis itself, `templates/` stays versioned as the distributable product.

## User-approved architectural decisions (ADR)

An ADR records **what was decided and why**. Ask “propose an ADR for this design”
or invoke `$praxis-adr` (Codex) / `/praxis-adr` (Claude Code). The agent explains
options, a recommendation and consequences, then asks whether to adopt the
concrete proposal. Routine edits need no ADR. This works for both harness types,
even before type selection, without an external task service.

```bash
node harness/bin/praxis.mjs adr propose storage-choice --title "Storage choice"
# Fill Context, Decision, Alternatives, Consequences in docs/adr/storage-choice.md
node harness/bin/praxis.mjs adr check storage-choice
# Present that content to the user; retain the reported SHA256.
# Only after explicit acceptance, write sanitized approval evidence, then:
node harness/bin/praxis.mjs adr accept storage-choice --by "User" --evidence docs/adr/evidence/storage-choice.md --reviewed-hash <sha256>
node harness/bin/praxis.mjs adr check storage-choice
node harness/bin/praxis.mjs adr list
```

The first proposal creates `docs/adr/`: Markdown for the decision, JSON for status
and approval metadata, and an `evidence/` directory when approval is recorded.
A draft stays **proposed** until explicit acceptance; a passing draft check is
only a completeness check. Acceptance binds the reviewed document and evidence
to SHA256 hashes. Later edits invalidate the record checks. Preserve accepted
history; record a changed decision as a new ADR referencing the earlier one.
The CLI records approval assertions, not authenticated human identity or semantic
consent. The agent must obtain real approval; silence is not acceptance.

`docs/adr/` including evidence stays local in personal mode and is guarded against
force-added commits. Publication requires the existing explicit shared workflow.
ADR acceptance does not itself authorize implementation, deployment or server
operations. CI remains off. See the [canonical ADR procedure](templates/.claude/commands/praxis-adr.md).

## Harness type selection

When you ask an agent to apply the harness, `/praxis-init` (Codex: `$praxis-init`)
first asks **development or infrastructure**. An explicit choice already provided
is honored. Fresh installs create `harness/config/profile.json` with no selection;
task commands cannot silently start in development mode.

| Type | Current behavior | Guide |
|---|---|---|
| `development` | Existing task/check/validate/status workflow; checks in `config/project.json` | `harness/profiles/development/README.md` |
| `infrastructure` | Registry-linked records, evidence checks and reconciliation; settings in `config/infrastructure.json`; no server execution | `harness/profiles/infrastructure/README.md` |

The infrastructure draft preserves existing operations rules and uses a user-chosen
task registry. It detects missing task records, duplicate links, owner/status drift
and unsupported completion claims against a fresh, complete registry snapshot.
Plans, investigations and applied changes have different evidence requirements.
It performs no live queries, remote task writes or server commands. See the
[design and next-session scope](docs/architecture/infrastructure-harness.md) and
[installed operations guide](templates/harness/profiles/infrastructure/README.md).
Both types keep CI off. Scripted selection after install:

```bash
node harness/bin/praxis.mjs profile select development
# Or: node harness/bin/praxis.mjs profile select infrastructure
node harness/bin/praxis.mjs profile status
```

Ordinary reinstalls preserve the choice, checks and local records. Existing
pre-profile installations select their type once after upgrade. Changing a selected
type requires a reviewed migration; do not use `--force` as a type switch.
The raw installer copies files and leaves selection to the agent/CLI, so piped
installation does not require interactive terminal input.

For infrastructure, configure the registry workflow and refresh its sanitized
snapshot first, then use `task list`, `task init <id> --registry-id <existing-id>
--kind investigation|plan|change`, `task validate <id>` and `task reconcile`.
Records and evidence belong in `harness/operations/`; runtime snapshots stay in
`.state/`. Personal/shared publication remains a separate choice. Older configs
need reviewed code/procedure updates and new registry fields merged manually;
normal reinstall preserves existing files and does not activate the new runner.
A passing check means record consistency, not live health or authorization.

## Built-in task harness

Every install now includes `harness/`: a local CLI for task creation, prerequisite
checks, project validation and status. **CI stays off by default.** The harness
requires Node.js 18+ and Git, with no npm dependencies; existing Bash commit gates
remain usable without Node.

You can ask your agent **“start this task”**, **“validate my changes”**, or
**“show task status”**. Claude Code uses `/praxis-task`; Codex uses `$praxis-task`.
After selecting development during `/praxis-init`, the agent configures real test/build commands in
`harness/config/project.json`. An empty check list never passes validation.

```bash
node harness/bin/praxis.mjs profile select development
node harness/bin/praxis.mjs task init fix-login --title "Fix login" --size small
node harness/bin/praxis.mjs task check fix-login
node harness/bin/praxis.mjs task validate fix-login
node harness/bin/praxis.mjs task status fix-login
```

Big changes (the default size) require nonempty plan documents via `--plan`.
Validation reuses the staged commit gate and runs configured checks. It records
results locally in ignored `harness/.state/`; changes to HEAD, the index or
tracked/nonignored files invalidate a prior pass. Plan quality, ignored build
outputs and external state still require judgment. Commands do not automatically
stage, commit, push, deploy or enable CI. See the [harness guide](templates/harness/README.md)
for configuration, limitations and tests.

## License

Apache-2.0


### Harness hardening (0.8.1)

Validation status exits nonzero for stale, failed or missing evidence. Staged
semantic versions must increase relative to HEAD. First-push CI uses a valid
empty baseline commit. On POSIX, timeout and interruption stop the started
process group; Windows stops the direct process. CI remains opt-in.


### Distribution boundaries and execution inputs (0.8.2)

Audit shipped templates with `node scripts/check-portability.mjs templates`.
An optional external JSON policy (`{"deny":["private-literal"]}`) can add
consumer-specific exclusions without storing them in the scaffold. The root
commit gate audits the staged templates. Pattern checks support human review;
they do not prove that every domain-specific assumption has been removed.
Use `bash scripts/check-index-clean.sh <pathspec>...` before execution-based
commit checks. It rejects unstaged or untracked inputs without changing files.
Ignored dependencies are outside this check; install them from lockfiles.
