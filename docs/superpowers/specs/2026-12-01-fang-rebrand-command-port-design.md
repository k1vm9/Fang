# Fang Rebrand + Zao 2.3.5 Command Port Design

## Intent / Why

Rebrand the existing Vortex Messenger bot and its web dashboard to **Fang**, give the panel a clean off-white/pearl-white and red visual identity, and replace Vortex's command set with the stronger Zao 2.3.5 command set. The user explicitly chose: port all 24 Zao2.3.5\SCRIPTS\ZAO-CMDS commands, replace ortex with engine, replace similar/overlapping commands with Zao equivalents, and use a hybrid approach (native Vortex contract + compatibility adapter).

## Goals

- Rebrand bot/runtime/dashboard from Vortex to Fang across config, package metadata, UI, logs, and docs.
- Restyle dashboard to off-white/pearl-white base with red accents while preserving layout and functionality.
- Port all 24 ZAO-CMDS into Vortex/Fang runtime, adapted to work reliably.
- Replace cmds/vortex.js with an engine command backed by real runtime support.
- Replace overlapping Vortex commands with adapted Zao equivalents where Zao has the better version.
- Add a compatibility layer so Zao command shapes (execute(handler,message,args), config+run, config+onStart, handleReply) can be normalized/executed.
- Keep existing Vortex-only valuable commands (avatar, delete, for, groups, kick, reload, uptime, admin) but rebrand them to Fang unless a Zao equivalent supersedes them.

## Non-goals / Anti-goals

- No full rewrite of Vortex into Zao's architecture. Fang keeps Vortex's simpler runtime/dashboard structure.
- No promise of 100% fidelity for Zao commands that depend on unavailable Zao-only infrastructure (Zao webpanel, global Zao singletons, ZAO-ENGINE modules not present, external services/DB schemas). These get best-effort adaptation and explicit fallback/stub behavior.
- No visual redesign of layout/IA; theme/branding changes only.
- No silent deletion of user data/config formats except where required by renaming; preserve backward compatibility where cheap (e.g. accept old config keys if present).

## Constraints

- Vortex command contract today: module.exports = { name, aliases, description, adminOnly?, execute(api,event), handleReply? } loaded by utils/commandLoader.js, dispatched by utils/botRuntime.js.
- Zao commands have mixed formats and dependencies: handler-style APIs, global.bot/global.client, equire('../../ZAO-ENGINE/...'), reply handlers, engine state. See dependency scan: heavy deps in cp.js, kekage.js, 
icknames.js, 
m.js, cookie.js, groupimg.js, engine.js, lock.js, ddlock.js, dminadd.js, server.js, estart.js, lags.js, ????_???.js, ???.js.
- Dashboard is static HTML/CSS/JS served by Express; no build step.
- Workspace is E:\Fang\Vortex-V2-XII-main (1)\Vortex-V2-XII-main; Zao source is E:\Fang\Zao2.3.5.

## Approaches Considered

1. **Native port (selected base)** - adapt each command to Vortex contract, add targeted runtime hooks. Clean and testable.
2. **Compatibility adapter (selected addition)** - add loader/runtime shim for Zao command shapes and handler API. Reduces port friction for mixed formats.
3. **Direct copy+patch (rejected)** - too fragile.

**Chosen: 1+2 hybrid.** Normalize Zao modules in commandLoader into a common internal shape; provide a handler shim in botRuntime for handler-style commands; implement missing runtime capabilities (engine, reply handlers) natively in Vortex runtime.

## Design

### 1. Branding / Rename

- config.json: otName: "Fang".
- package.json: name/description updated to Fang.
- README.md, .env.example, index.html, dashboard titles/labels/footers/login: VORTEX -> Fang.
- dashboard/public/js/app.js, login.js: storage keys/messages branded Fang (keep backward read for old ortex-csrf key if trivial).
- dashboard/server.js: session cookie name can move to ang.sid (accept old? optional; simple rename is fine).
- utils/config.js defaults: BOT_NAME default Fang, default dashboard password remains env-driven; remove hardcoded Vortex branding in messages.
- Runtime logs/strings: replace VORTEX_* log events where they are branding-only; keep semantic event names stable only if needed internally. Prefer FANG_*/neutral names.
- Command files: update user-facing strings/emojis from Vortex to Fang where appropriate.
- Tests/workflows: update names/fixtures that assert Vortex branding.

### 2. Panel Theme (off-white/pearl white + red)

Update dashboard/public/css/style.css CSS variables and component styles:
- Background: pearl/off-white (#f7f4f1/#fbfaf8 style), subtle warm gradient.
- Panels/cards: white/pearl (#ffffff, #fffaf8) with light borders.
- Text: dark charcoal (#1f1a1a, muted #6f6464).
- Primary accent: red (#c62828/#d43b3b), hover/deeper red; secondary neutral light gray.
- Status colors: keep green for good, red for errors, amber for warning; remove violet/cyan brand dominance.
- Buttons, nav active state, brand mark, hero orb, pulses, badges, focus rings, messenger accents adjusted to red/pearl palette.
- Ensure contrast/readability and preserve responsive behavior.

### 3. Command Compatibility Layer

**commandLoader.js** normalizes modules:
- Accept 
ame or config.name.
- Accept execute(api,event) (native), execute(handler,message,args) (Zao handler style), un({api,event,...}) (Zao run style), onStart({api,event,message,...}).
- Normalize aliases/description/adminOnly/cooldown/category/enabled/usage from either top-level or config.
- Wrap non-native handlers into internal execute(api, event); attach handleReply if present.
- Preserve duplicate detection and file validation.

**botRuntime.js** provides:
- handler shim for Zao-style execute: sendMessage, sendCompatMessage, settings/config, commands map, eplyHandlers registry, prefix, getEngineState/startEngine/stopEngine (engine support), ot/api access, safe utility helpers used by ported commands.
- Reply handler dispatch: after auth check, before prefix command parsing, check registered reply handlers; support command-level handleReply and registered handler objects with TTL/author/thread matching.
- Event normalization: include ody, 	hreadID, messageID, senderID, rgs, mentions, messageReply, 	ype, isGroup best-effort.
- global.client/global.bot minimal compatibility only where safe/necessary for ported commands; prefer explicit shim.

### 4. Engine Runtime

Replace simple epeatingJobs with engine-aware scheduler:
- Support startEngine(threadID, message, config), stopEngine(threadID), getEngineState(threadID), formatting helpers.
- Config: fixed/random interval, min/max bounds (Zao semantics), finale message, enabled/paused/consecutive/send count state.
- Behavior: send on interval, pause/resume rules as feasible; stop on off; inactivity/finale behavior adapted to Vortex event model where possible.
- cmds/engine.js ported from Zao engine.js to native/compat form, branded Fang, uses runtime engine API.

### 5. Command Port Map

**Port/adapt all 24 ZAO-CMDS:**
8ball.js, addlock.js, adminadd.js, akekage.js, cookie.js, cp.js, engine.js, flags.js, groupimg.js, help.js, info.js, lock.js, nicknames.js, nm.js, note.js, out.js, ping.js, restart.js, server.js, song.js, truth.js, uid.js, صامت.js, صواب_خطأ.js, قفل.js.

**Replace/supersede Vortex overlaps:**
- ortex.js -> removed, replaced by engine.js.
- help.js, ping.js, info.js, uid.js, 
m.js -> Zao-adapted versions.
- dmin.js/admin-related: keep Vortex dmin.js if still useful; also port Zao admin commands (dminadd.js, cp.js parts?) as feasible. Avoid duplicate/conflicting names.
- lock.js/ddlock.js/قفل.js overlap: port Zao versions; reconcile names/aliases carefully.

**Keep Vortex-only (rebranded):** vatar.js, delete.js, or.js, groups.js, kick.js, eload.js, uptime.js unless directly superseded.

**Zao-only dependency handling:**
- Commands requiring unavailable ZAO-ENGINE modules: inline minimal needed logic or stub with clear unavailable message.
- Commands requiring global.bot internals not present: map to Vortex runtime equivalents where possible.
- Heavily coupled commands (cp.js, cookie.js, kekage.js, 
icknames.js, groupimg.js, server.js, estart.js) - best-effort port; if a feature cannot be safely reproduced, command should degrade gracefully and report limitation.

### 6. Files / Areas Expected to Change

- package.json, config.json, README.md, .env.example, index.html, BUILD-STATUS.md
- index.js, utils/config.js, utils/botRuntime.js, utils/commandLoader.js, utils/logger.js (if needed)
- dashboard/server.js, dashboard/public/index.html, dashboard/public/login.html, dashboard/public/css/style.css, dashboard/public/js/app.js, dashboard/public/js/login.js
- cmds/* - remove/replace/add ported commands
- tests/workflows containing Vortex branding or affected behavior

## Risks / Mitigations

- **Zao command incompatibility** - mitigate with compat shim + per-command smoke checks; stub unavailable infra clearly.
- **Runtime regressions** - keep existing Vortex runtime behavior for dashboard/messenger/auth; add targeted tests where cheap.
- **Engine complexity** - implement minimal faithful subset first (fixed/random send, off, status, finale) and ensure no orphan timers.
- **Branding misses** - grep for ortex|VORTEX|Vortex after changes.

## Verification

- 
ode scripts/check.js / existing test suite pass or failures explained.
- Command loader loads all ported commands with no duplicate/schema errors.
- Dashboard renders Fang branding and pearl/red theme.
- Grep confirms no unintended Vortex branding remains in active source (except historical docs if any kept intentionally).
- Manual sanity: engine command starts/stops; help lists commands; overlapping commands respond.

## Out of Scope / Follow-up

- Full parity with Zao webpanel/CP features not present in Vortex dashboard.
- Deep refactor of Vortex architecture.
