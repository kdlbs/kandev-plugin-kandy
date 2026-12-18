# Kandy

A tiny creature that **grows as your agents work**. It lives in the session
top bar and feeds on agent runs, turns, and conversation — evolving forever
as real work happens in your kandev instance. The kandy grows through
endless procedurally generated forms, scenes, and stage names. It starts as
an egg. It never stops.

- **Top bar**: a small creature portrait next to the session controls,
  updating live as work lands (no page reload needed).
- **Kandy at work** reacts to what the agents are doing. Plan edits and
  to-do updates favour blueprints and checklists. File changes and reviews
  bring out the magnifier, background work can bring up radar, and multiple
  agents can send Kandy into a typing sprint. A question mark means Kandev
  is waiting for permission or clarification. The desk and its drink or
  plant stay put for the shift. Tools, colours and timing vary as work unfolds.
  Reduced motion skips the setup.
- **Hover or click/tap**: the kandy card — its current scene, the creature
  with idle animations, its stage name, an XP bar, and a mood badge
  (Happy, Bored, Gloomy, ...).
- **Photo Booth**: click/tap the kandy, then use the camera icon at the
  card's top-right to frame its current appearance, habitat and time of day,
  stage name, level, mood, and bond as a polished portrait. Copy the crisp
  PNG directly to your clipboard. Rendering and copying happen entirely in
  your browser — nothing is uploaded, and no surrounding task or app UI
  enters the image. On plain-HTTP deployments, Kandy uses the browser's
  native image-copy path when available.
- **Token Grotto**: ask Kandy to show its grotto and it walks off the card,
  then walks back in along the water into an underground hub. Each agent CLI/adapter has a chamber;
  each model used through that adapter has a pile of stones on the chamber floor.
  Larger piles mean more observed tokens. Hover, focus, or tap a pile for its
  exact lifetime count. A chamber floor holds ten piles: the biggest and the
  most recently used models get a spot, and anything left over is merged into
  one pile that opens into a list.
- **Moods**: it celebrates when XP lands and gets bored, sad, and eventually
  gloomy (rain cloud included) when nothing ships for days.
- **Care**: click or tap to offer a cookie. After hatching, Kandy takes
  two bites, scatters crumbs and chews. Right-click or press and hold on
  touch to tip the bucket. Kandy flinches, drips and shakes the water off.
  Kandy pauses work at the desk or sits up in bed for a snack. Reduced
  motion shows a still reaction. Care affects trust and mood. Only work
  earns XP.
- **Shared bond** shows how much Kandy trusts everyone on the instance.
  Hover over or select the hearts for a short tip. Kandy starts at three hearts. From that
  starting point, ten treats earn the fourth heart and twenty more earn
  the fifth. One treat counts every five minutes across all players.
  After twelve hours without a counted treat, trust fades toward three
  hearts. Water lowers trust, stops Kandy accepting treats for a minute
  and pauses trust gains from treats for three hours. A hurt Kandy also
  recovers toward neutral with time. A cracked heart can refill, though
  the crack remains.
  The card shows the treats left until the next heart and any remaining
  wait in minutes. Older servers that only report the trust tier show the
  general milestones instead.
- **Day and night**: scenes follow your local clock, and every kandy has its
  own bedtime — at night it sleeps in the top bar, and waking it is on your
  conscience. Sleeping Kandy gets a bed with leaves, shells, snowy peaks or
  sun carvings to match its habitat. Each night brings a new quilt colour
  and a seeded stitch pattern. The bedding stays put through midnight, even
  if you reload.
- **Seasons**: the scene follows the calendar too — snow drifts in winter,
  petals in spring, fireflies on summer nights, falling leaves in autumn.
- **It talks**: a speech bubble occasionally appears while the card is open —
  dry, deadpan, and shaped by how it's been treated. A beloved kandy is warm;
  a wary one is passive-aggressive; a fearful one is quiet and a little
  heartbreaking. It greets you when you open its card, notices when you've
  been gone a while, has opinions about 2am deploys, and occasionally talks
  in its sleep.
- **The cycle**: **level 100** is the top of the arc, and your kandy rests
  there — fully grown, in its final form, for a whole level's worth of work.
  What happens when it finally outgrows even that is the one thing this
  README will not tell you. It takes about two and a half years to find out,
  and nothing is lost when you do.
- **How XP works**: it's a secret. The recipe lives server-side and the UI is
  never told the breakdown — your kandy simply reacts to how much real work
  flows through the instance.

## Screenshots

The first week — an egg hatches and starts to grow:

![Your first week](https://raw.githubusercontent.com/kdlbs/kandev-plugin-kandy/a228250c2914897a58182fe4e502dc39a6303559/first-week-light.png)

At night, it sleeps:

![Fast asleep](https://raw.githubusercontent.com/kdlbs/kandev-plugin-kandy/a228250c2914897a58182fe4e502dc39a6303559/night-light.png)

What it grows into — the species your install rolls, the places it lives,
what it looks like months from now, and what waits at the end of the arc —
is yours to find out. Ship and see.

## Install

Build a package (`make package-host` for your platform, `make package` for
all platforms) and install the tarball via **Settings > Plugins > Install**
or `POST /api/plugins/install`.

The manifest requires Kandev 0.99.0 or newer, the SDK-wide minimum recorded
in the published Go SDK v0.1.0 `sdk-release.json`. It declares instance state,
encrypted host secrets, and event subscriptions. Kandy has no setup form and
does not ask for provider credentials. The host `Action` is optional at
runtime: newer hosts use it for the top-bar control, while older supported
hosts keep the native-button fallback. The published SDK changes source imports without changing the wire protocol.
Previously built Kandy releases retain their own declared host minimum; this
source migration raises the minimum for newly built packages to 0.99.0.

The package includes binaries for Linux amd64/arm64, macOS amd64/arm64, and
Windows amd64. `make package-host` builds only for the current machine;
`make package` builds every declared platform.

## How it works and what it reads

Kandy is a visual, instance-wide companion. It does not call an agent, read a
conversation, or analyze work. Kandev sends it three activity notifications
for private XP bookkeeping:

- a message was added;
- an agent turn completed; or
- an agent run completed.

For those three notifications, Kandy still uses only the event type. The XP
recipe and activity counters remain private and unchanged.

Kandev also sends the typed per-session
`session_prompt_usage.updated.*` event. Kandy reads only this aggregate usage
metadata:

- source timestamp, transiently for canonical duplicate suppression;
- task/session/lifecycle agent IDs, transiently and only to construct a
  duplicate-suppression key;
- agent type (the CLI/adapter slug, such as `claude-acp` or `codex-acp`);
- observed model name; and
- input, output, cache-read, cache-write, thought, and total token integers,
  plus the whole-record `estimated` flag.

Kandy prefers a positive observed `total_tokens` (which some adapters or
Kandev may infer). When total is missing or zero, it uses positive input plus
output only; Kandy itself never adds cache or thought tokens on top of a
reported total. Fallback, estimated, malformed, missing, or otherwise unusable
usage marks the grotto partial without storing the rejected payload. Missing
agent/model names enter explicit Mystery buckets. Chambers identify the agent
CLI/adapter, not necessarily the model provider, configured profile, person,
or agent run. Kandev v0.83.0 exposes no authoritative provider field on this
typed event, so provider breakdown is unavailable. Aliases and renamed models
remain separate piles.

**Chambers are not directly comparable across agents.** Whether the upstream
`total_tokens` folds in cache read/write tokens is decided by each agent
adapter before Kandev ever publishes the event, and it is not uniform: some
adapters report a `total` that already includes cache tokens, others report
cache-excluded totals or omit cache fields entirely, and at least one adapter
has no per-turn usage frame at all and emits an `estimated` cumulative
occupancy-delta approximation instead. Kandy has no adapter-agnostic signal to
normalize this, so it stores and displays whatever total each event reports
verbatim, and the grotto UI calls this out rather than implying the totals
share a unit.

The task/session/lifecycle IDs, source timestamps, and usage categories are never persisted,
logged, or returned to the browser. Only a SHA-256 digest of the typed,
normalized aggregate body survives for practical duplicate suppression;
delivery EventID and OccurredAt are excluded, so transport retries with the
same body hash identically. Kandy never reads or stores
message text, prompts, responses, reasoning, tool calls, files, credentials,
or provider-reported cost. The top-bar UI listens for session updates to animate work and
decide when to refetch Kandy's own webhook. One Kandy and one grotto are shared by
the whole Kandev instance, rather than being tied to a person, task, agent, or
session.

The plugin stores two instance-scoped aggregate ledgers in Kandev Host state.
The existing creature ledger keeps XP/activity counts, timestamps, appearance
seed, and care temperament. The separate `kandy-token-grotto` ledger keeps the
Kandy lineage, observation boundary, exact decimal-string lifetime total, one
counter per distinct agent type/model pair, a monotonic per-model recency
ordinal used only for floor presentation, a partial-data flag, and the most
recent 512 duplicate-suppression keys. The ordinal contains no source time and
does not represent per-turn history. Repeated usage updates existing counters;
no per-turn history is stored. Storage therefore grows with genuinely distinct
adapter/model pairs, not event count; distinct aggregates have no artificial
cap because each chamber is part of Kandy's history.

Both ledgers use domain-separated HMAC-SHA256 signatures backed by one key in
kandev's encrypted secrets vault. Grotto corruption restarts only token history;
it cannot counterfeit or rebirth Kandy. The browser UI uses the local clock
only for day/night and sleep, and calls only Kandy's Kandev-hosted webhooks; it
has no external service or analytics integration.

Kandy does not use, request, or spend LLM tokens. It observes aggregate usage
reported by existing agent work and adds no model calls. Token count is not
price, billing history, quota, or cost; Kandy ignores monetary fields and
never estimates a price.

Work scenes follow the events that reach this browser. The animation keeps
session, task, turn and review IDs, activity flags and timers in memory.
It never inspects prompts, plan text, file names, diffs or tool arguments.
The paperwork and screens are illustrations. During a turn with no more
specific signal, Kandy picks a weighted mix of activities every 6–20 seconds.
Requests for input interrupt immediately. Bedtime still takes priority.
Reloading mid-run can miss a start. A missed stop expires after 15 minutes
without another signal.

## Token-Grotto boundary and lifecycle

“Tokens in this grotto” means valid usage events Kandy caught after grotto
observation began. The boundary starts when the first valid event is observed;
rejected usage can mark the history partial but cannot start that boundary.
There is no supported usage reader or cursor for backfill
or reconciliation in Kandev v0.83.0, so the first iteration is deliberately
best effort. Events can be missed while the plugin is disabled, restarting,
overloaded, or when an agent reports no usable usage. Missing or unusable usage
marks the history partial. Delivery retries with the same normalized body are
suppressed within the most recent 512 keys, including across plugin restarts;
changed delivery IDs do not turn an identical body into a second observation.
A replay older than that rolling window can count again.
The grotto says “observed” and never claims complete billing or lifetime history
before its displayed start date.

Host state participates in Kandev database backup/restore and survives plugin
restart and upgrade. Disabling preserves captured history but misses events.
There is no dedicated grotto export/reset UI in this iteration. A new Kandy
lineage starts an empty grotto; rollback ignores the separate state; re-upgrade
resumes it when lineage still matches. Uninstall removes the Kandy and ends
its grotto history.

## Development

Kandy pins the public Go module `github.com/kdlbs/kandev/pluginsdk v0.1.0`.
Its SDK version is independent of Kandy's plugin version. No sibling Kandev
checkout or Go replacement is needed to compile or test the plugin:

```sh
git clone https://github.com/kdlbs/kandev-plugin-kandy.git
cd kandev-plugin-kandy
GOWORK=off go mod download
go mod tidy
git diff --exit-code -- go.mod go.sum
make sdk-check
make check-format
make vet
make test
make build
```

Use Go 1.26.0 or newer and Node 24. `make test` runs Go tests, UI interaction
tests, and positive and negative package and release verifier checks.

### Frontend

Kandy uses native ES modules and Kandev's React and JSX helpers. The handwritten
`ui/bundle.js` entry registers the plugin. There is no npm install, frontend
build, or typecheck step.

- Start with `ui/src/plugin.js` for lifecycle and WebSocket registration.
- `components/widget.js` coordinates the top bar, hover card and dialog.
  Each feature's `use*.js` hook owns its state, effects and cleanup.
- `activities/` covers work, sleep and care. `behavior/` covers movement,
  speech and the local clock.
- `creature/` draws Kandy and `scenes/` draws the habitat. The Grotto and
  Photo Booth have their own `grotto/` and `photo/` directories.
- Keep runtime JavaScript in `ui/src/` and tests in `ui/tests/`. Run
  `node --test ui/bundle.test.js` for the whole UI or run an individual
  suite such as `node --test ui/tests/work.js`.

Use `make package-host` or `make package` when installing changes. Kandev
serves the entry at `/bundle?v=VERSION` and resolves `/ui/` from the package
root. During packaging, `scripts/stage-ui.sh` copies the modules unchanged
into `ui/vVERSION/` and adjusts the entry import to `./ui/ui/vVERSION/plugin.js`.
This gives every module a fresh URL on upgrade, including in an open tab.

`make sdk-check` runs the installed-dependency compatibility checker from
`github.com/kdlbs/kandev/pluginsdk/cmd/kandev-sdk-check@v0.1.0`. It checks the
selected Go SDK's release record against the manifest. Keep exact pins and
upgrade deliberately: install the selected public version, regenerate `go.sum`,
read its `sdk-release.json`, update the SDK-wide host floor if required, then
rerun compatibility, tests, packaging, and minimum-host smoke. Preserve a
manifest API version supported by that SDK; Kandy continues to use API 1.

### Packaging tooling

`plugin-pack` remains backend-owned tooling. Packaging needs an explicit
Kandev source checkout at `.kandev-tooling-ref`; it is independent of the
plugin's public SDK dependency. Compilation independence does not imply
checkout-free packaging. Obtain the pinned tool outside the plugin checkout:

The tooling checkout must be clean: staged, unstaged, and untracked changes
are rejected. Use a separate checkout for local Kandev development.

```sh
KANDEV_TOOLING="$(mktemp -d)/kandev-tooling"
git clone --filter=blob:none --sparse https://github.com/kdlbs/kandev.git "$KANDEV_TOOLING"
git -C "$KANDEV_TOOLING" sparse-checkout set apps/backend pluginsdk
git -C "$KANDEV_TOOLING" checkout --detach "$(cat .kandev-tooling-ref)"
export KANDEV_TOOLING
make package-host
CGO_ENABLED=0 make package
```

The root `pluginsdk/` directory is needed by the backend tool's local module
replacement; it is not substituted into Kandy's module graph. The package targets
check the tooling revision and run the SDK checker before building. They verify
archive inventory and every generated checksum. `make smoke-package` also opens
the packaged UI in a disposable Chrome fixture and covers Action and legacy
fallbacks at desktop and phone sizes. Set `CHROME_BIN` when needed.

### Minimum-host integration

`scripts/smoke-real-host.mjs` installs the package through Settings in a disposable
host and exercises the real top bar and phone control, hover/focus, keyboard and
touch activation, reduced motion, disable/re-enable, artwork bounds, and overflow.
Before applying presentation mocks, it calls all three actual webhooks, checks
undeclared/disabled route rejection, restarts the plugin to verify Host state
and vault-key recovery, and starts a local mock agent with `/with-usage` to
verify activity and token-usage event delivery. Later browser measurements use
fake presentation responses for predictable UI assertions. No external agent
provider is contacted.

Use the released full Kandev **v0.99.0** bundle as the runtime. Its exact source
commit is `f0e2e774cfe2df8a0d15e4c21dea7b48580e38fb`; source supplies only the
locked Playwright dependency and test-only mock agent. Prepare an isolated runtime,
source checkout, and artifact directory (use absolute paths):

```sh
SMOKE_ROOT="$(mktemp -d)"
SOURCE_ROOT="$SMOKE_ROOT/source"
mkdir -p "$SMOKE_ROOT/download" "$SMOKE_ROOT/runtime" "$SMOKE_ROOT/tmp"
curl -fL https://github.com/kdlbs/kandev/releases/download/v0.99.0/kandev-linux-x64-full.tar.gz \
  -o "$SMOKE_ROOT/download/kandev-linux-x64-full.tar.gz"
curl -fL https://github.com/kdlbs/kandev/releases/download/v0.99.0/kandev-linux-x64-full.tar.gz.sha256 \
  -o "$SMOKE_ROOT/download/kandev-linux-x64-full.tar.gz.sha256"
(cd "$SMOKE_ROOT/download" && sha256sum -c kandev-linux-x64-full.tar.gz.sha256)
tar -xzf "$SMOKE_ROOT/download/kandev-linux-x64-full.tar.gz" -C "$SMOKE_ROOT/runtime"
RUNTIME_ROOT="$SMOKE_ROOT/runtime/kandev"
git clone --filter=blob:none https://github.com/kdlbs/kandev.git "$SOURCE_ROOT"
git -C "$SOURCE_ROOT" checkout --detach f0e2e774cfe2df8a0d15e4c21dea7b48580e38fb
(cd "$SOURCE_ROOT/apps" && corepack enable && pnpm install --frozen-lockfile --filter @kandev/web...)
(cd "$SOURCE_ROOT/apps/backend" && GOWORK=off go build -o "$RUNTIME_ROOT/bin/mock-agent" ./cmd/mock-agent)
(cd "$SOURCE_ROOT/apps/web" && pnpm exec playwright install chromium)
export KANDEV_TOOLING="$SOURCE_ROOT"
make package-host
KANDEV_SMOKE_RUNTIME_BIN="$RUNTIME_ROOT/bin/kandev" \
KANDEV_SMOKE_HOST_REVISION=f0e2e774cfe2df8a0d15e4c21dea7b48580e38fb \
KANDEV_SMOKE_HOST_TAG=v0.99.0 KANDEV_SMOKE_EXPECT_VERSION=v0.99.0 \
KANDEV_SMOKE_PLAYWRIGHT_PACKAGE_JSON="$SOURCE_ROOT/apps/web/package.json" \
TMPDIR="$SMOKE_ROOT/tmp" node scripts/smoke-real-host.mjs \
  "$RUNTIME_ROOT" "$(make -s package-file)" action 18431 "$SMOKE_ROOT/artifacts"
```

Choose an available port. The host uses isolated home/database directories and
deletes them when the run ends. Artifacts retain host/version and executable
hashes, package digest, measurements, logs, and screenshots. See
[`docs/sdk-migration-validation.md`](docs/sdk-migration-validation.md) for the
migration's exact commands, results, and coverage limits.

## Automation and releases

Pull requests to `master` run separate verification and packaging workflows.
Verification installs only public Go dependencies, checks SDK compatibility,
module tidiness and formatting, and runs `go vet` and tests. Packaging and
release workflows additionally use the separately pinned backend tooling
checkout, including root `pluginsdk/`, to build and verify host-only and
all-platform packages. Package verification checks the manifest identity and version,
declared binaries, exact file inventory, and every SHA-256 checksum.

The `release` workflow runs from `master`. It validates the candidate, runs
backend and UI checks, and verifies the package before it pushes release
metadata or a tag. A pushed `v*` tag passes through the same checks before the
workflow publishes a GitHub Release with the package and `checksums.txt`.
Prerelease versions remain valid in both the manifest/Makefile match and tag
validation.

## Troubleshooting

- If SDK resolution fails, run `GOWORK=off go mod download` and `make sdk-check`.
  The plugin needs public `github.com/kdlbs/kandev/pluginsdk v0.1.0`.
- If packaging cannot find its tooling, set `KANDEV_TOOLING` to the checkout
  pinned in `.kandev-tooling-ref`, with `apps/backend` and root `pluginsdk/`.
- If packaging reports a missing runtime executable, check that the build
  platform is declared in `manifest.yaml`, then run `make clean` and retry.
- `make smoke-package` requires Chrome or Chromium. Set `CHROME_BIN` if the
  browser executable is not named `google-chrome`.

## State

Two aggregate JSON ledgers in kandev Host state (scope `instance`) participate
in kandev backups, survive plugin upgrades, and are removed on uninstall.
Uninstalling the plugin is, in the kindest possible terms, the end of that
kandy's story and its Token Grotto.

## License

This repository has no license file or declared GitHub license. The manifest's
author field gives attribution; it does not grant reuse rights.
