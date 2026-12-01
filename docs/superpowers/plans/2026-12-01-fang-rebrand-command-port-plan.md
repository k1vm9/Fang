# Fang Rebrand + Zao 2.3.5 Command Port Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebrand Vortex to Fang with an off-white/pearl-white and red dashboard, and port all 24 ZAO 2.3.5 commands into Fang's runtime using a native+compat hybrid.

**Architecture:** Keep Vortex's existing Node/Express + FCA runtime/dashboard structure. Add a normalization/compat layer in `commandLoader` and `botRuntime` so Zao command formats can run, implement an engine scheduler in runtime, port/adapt commands into `cmds/`, and rebrand UI/config/strings. Prefer graceful degradation for Zao-only infra.

**Tech Stack:** Node.js (>=20 <25), CommonJS, `node --test`, Express dashboard static HTML/CSS/JS, `@dongdev/fca-unofficial`.

**Spec:** `docs/superpowers/specs/2026-12-01-fang-rebrand-command-port-design.md`

## Global Constraints

- Command module contract after normalization: `name` string, `execute(api,event)` function, optional `aliases`, `description`, `adminOnly`, `category`, `usage`, `cooldown`, `enabled`, `handleReply`.
- All user-facing bot branding in active source becomes **Fang** (not Vortex), except intentional historical/archive references if explicitly kept.
- Panel theme: off-white/pearl-white base with red accents; preserve existing dashboard layout/functionality.
- Port all 24 ZAO-CMDS: `8ball.js, addlock.js, adminadd.js, akekage.js, cookie.js, cp.js, engine.js, flags.js, groupimg.js, help.js, info.js, lock.js, nicknames.js, nm.js, note.js, out.js, ping.js, restart.js, server.js, song.js, truth.js, uid.js, صامت.js, صواب_خطأ.js, قفل.js`.
- `vortex` command is removed/replaced by `engine`.
- Zao-only dependencies (`global.bot`, ZAO-ENGINE modules, webpanel/CP internals) must not crash command loading; adapt or return clear fallback.
- No secrets/appstate exposed by APIs/logs.

## Review Focus

- **Zao module format variance** - commands exported as `config+run`, `config+onStart`, or handler-style `execute(handler,message,args)` must load and execute without schema errors.
- **Reply-handler lifecycle** - reply handlers registered by commands (help/cp-style) should match only intended thread/author/message and expire/cleanup to avoid stale cross-chat handling.
- **Engine timer cleanup** - engine start/stop/disconnect/shutdown must clear intervals/timeouts; no orphaned sends after stop or disconnect.
- **Branding residue** - active source/dashboard/tests should not leak `VORTEX`/`vortex` in user-facing/runtime branding.
- **Missing Zao infra** - commands depending on unavailable Zao modules/globals should fail gracefully with actionable message, not throw uncaught exceptions.

---

## File Structure

- **Modify:** `package.json`, `config.json`, `README.md`, `.env.example`, `index.html`, `BUILD-STATUS.md` - Fang metadata/defaults/docs.
- **Modify:** `dashboard/server.js`, `dashboard/public/index.html`, `dashboard/public/login.html`, `dashboard/public/css/style.css`, `dashboard/public/js/app.js`, `dashboard/public/js/login.js` - Fang panel branding/theme.
- **Modify:** `utils/commandLoader.js` - normalize Zao/native command formats.
- **Modify:** `utils/botRuntime.js` - handler shim, reply registry, engine scheduler, compat globals/helpers.
- **Modify/Create:** `cmds/*.js` - ported/adapted commands; remove `vortex.js`; keep/rebrand Vortex-only commands.
- **Modify/Create tests:** `tests/*.test.js`, `utils/*.test.js`, `cmds/*.test.js` as needed - cover loader compat, engine/runtime behavior, branding/command presence smoke.

### Task 1: Rebrand Config, Metadata, and Docs

**Files:**
- Modify: `package.json`, `config.json`, `README.md`, `.env.example`, `index.html`, `BUILD-STATUS.md`
- Modify: `utils/config.js`
- Test: `tests/core.test.js` (only if branding assumptions exist)

- [ ] **Step 1: Write/update failing tests or checks for Fang defaults**

Add or adjust assertions where tests expect VORTEX defaults (config/botName). If no direct test exists, add a small config default test in `tests/core.test.js` or new `tests/branding.test.js` asserting `loadConfig` default botName is `Fang` when env/config absent.

- [ ] **Step 2: Run targeted test to verify it fails**

Run: `node --test tests/branding.test.js` (or targeted test file)
Expected: FAIL before rebrand.

- [ ] **Step 3: Implement Fang metadata/default rebrand**

Update names/descriptions/defaults: package name/description, config `botName`, README/env/index/build-status text, `utils/config.js` default `BOT_NAME||...||'Fang'`, dashboard password text only if explicitly branded; preserve env behavior.

- [ ] **Step 4: Run targeted test to verify it passes**

Run: `node --test tests/branding.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add package.json config.json README.md .env.example index.html BUILD-STATUS.md utils/config.js tests/branding.test.js
git commit -m "chore: rebrand core metadata to Fang"
```

### Task 2: Rebrand Dashboard to Off-White/Pearl + Red

**Files:**
- Modify: `dashboard/public/css/style.css`
- Modify: `dashboard/public/index.html`
- Modify: `dashboard/public/login.html`
- Modify: `dashboard/public/js/app.js`
- Modify: `dashboard/public/js/login.js`
- Modify: `dashboard/server.js`

- [ ] **Step 1: Write failing UI branding smoke test (optional/lightweight)**

Add a simple test/script check that dashboard files contain `Fang` and no `VORTEX` brand mark/title in active UI files; or assert CSS contains red/pearl variables. Keep it simple/static.

- [ ] **Step 2: Run it to verify failure**

Run: `node --test tests/dashboard-branding.test.js`
Expected: FAIL.

- [ ] **Step 3: Implement theme + branding**

Set CSS vars to pearl/off-white background, white panels, dark text, red primary accent. Update brand mark `V`->`F`, titles, headings, footer, nav labels, login copy, JS storage key (`fang-csrf`, optionally read old key), session cookie name `fang.sid`, notice strings, command source template.

- [ ] **Step 4: Run test to verify pass**

Run: `node --test tests/dashboard-branding.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add dashboard/public/css/style.css dashboard/public/index.html dashboard/public/login.html dashboard/public/js/app.js dashboard/public/js/login.js dashboard/server.js tests/dashboard-branding.test.js
git commit -m "feat: restyle dashboard for Fang pearl-red theme"
```

### Task 3: Command Loader Compatibility Layer

**Files:**
- Modify: `utils/commandLoader.js`
- Test: `tests/core.test.js` or `utils/commandLoader.test.js`

- [ ] **Step 1: Write failing tests for Zao formats**

Add tests covering: `config+run` module, `config+onStart` module, handler-style `execute(handler,message,args)` module, `handleReply` preserved, alias/category/adminOnly normalization. Use temp dirs like existing loader tests.

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test tests/core.test.js`
Expected: FAIL on new compat cases.

- [ ] **Step 3: Implement normalization/wrappers**

In `loadCommands`, normalize exported shape. Build internal command with `execute(api,event)`. For handler-style, runtime will pass a handler via `event.__handler` or loader wrapper will call with shim supplied at execution time; prefer loader returning metadata and runtime providing adapter. Ensure duplicate detection uses normalized name/aliases; ignore test files; preserve `.file`.

- [ ] **Step 4: Run tests to verify pass**

Run: `node --test tests/core.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add utils/commandLoader.js tests/core.test.js
git commit -m "feat: add Zao command compatibility normalization"
```

### Task 4: Runtime Handler Shim, Reply Registry, and Engine Scheduler

**Files:**
- Modify: `utils/botRuntime.js`
- Test: `tests/core.test.js`, `test/*.test.js`, or new `tests/runtime-engine.test.js`

- [ ] **Step 1: Write failing tests for engine/reply compat behavior**

Cover: engine start/stop state, fixed interval validation, random range validation, reply handler dispatch before prefix commands, handler shim exposes `sendMessage/settings/commands/replyHandlers`.

- [ ] **Step 2: Run tests to verify failure**

Run: `node --test tests/runtime-engine.test.js`
Expected: FAIL.

- [ ] **Step 3: Implement runtime support**

Add engine state map with `startEngine`, `stopEngine`, `getEngineState`, `_formatStatusDelay/_humanDelayFormat` equivalents. Clear timers on stop/disconnect/shutdown. Add replyHandlers array/registry with TTL cleanup and dispatch to `command.handleReply` and registered handlers. Build handler shim object per event for Zao-style commands: `sendMessage`, `sendCompatMessage`, `settings`, `commands`, `replyHandlers`, `prefix`, engine methods, `api`, `bot`. Normalize event for compat (`body`, `messageReply`, `mentions`, `isGroup`). Add minimal safe `global.client/global.bot` bridges only if needed.

- [ ] **Step 4: Run tests to verify pass**

Run: `node --test tests/runtime-engine.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add utils/botRuntime.js tests/runtime-engine.test.js
git commit -m "feat: add Fang runtime engine and Zao compat shim"
```

### Task 5: Port Simple Zao Commands (Low Dependency)

**Files:**
- Create/Modify: `cmds/8ball.js`, `cmds/note.js`, `cmds/out.js`, `cmds/ping.js`, `cmds/song.js`, `cmds/truth.js`, `cmds/uid.js`, `cmds/info.js`, `cmds/flags.js`, `cmds/صامت.js`, `cmds/صواب_خطأ.js`
- Modify: overlapping existing Vortex cmds as needed
- Test: `tests/command-load.test.js` or loader smoke test

- [ ] **Step 1: Write failing load/smoke test for ported simple commands**

Test that command loader can load these files from a fixture dir or that real `cmds/` contains expected names after port; assert execute function exists.

- [ ] **Step 2: Run test to verify failure**

Run: `node --test tests/command-load.test.js`
Expected: FAIL before files ported.

- [ ] **Step 3: Port/adapt commands**

For each command, convert to Fang-compatible module (native or normalized through compat). Replace Zao branding with Fang where user-facing. For `global.bot/global.client` uses (ping/flags/truth/صواب_خطأ have small refs), map to runtime/shim equivalents or degrade gracefully.

- [ ] **Step 4: Run test to verify pass**

Run: `node --test tests/command-load.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add cmds/8ball.js cmds/note.js cmds/out.js cmds/ping.js cmds/song.js cmds/truth.js cmds/uid.js cmds/info.js cmds/flags.js "cmds/صامت.js" "cmds/صواب_خطأ.js" tests/command-load.test.js
git commit -m "feat: port simple Zao commands to Fang"
```

### Task 6: Port Engine and Medium/Heavy Zao Commands

**Files:**
- Create/Modify: `cmds/engine.js`, `cmds/help.js`, `cmds/nm.js`, `cmds/lock.js`, `cmds/addlock.js`, `cmds/adminadd.js`, `cmds/groupimg.js`, `cmds/nicknames.js`, `cmds/restart.js`, `cmds/server.js`, `cmds/cp.js`, `cmds/cookie.js`, `cmds/akekage.js`, `cmds/قفل.js`
- Remove: `cmds/vortex.js`
- Modify: `utils/botRuntime.js` if command-specific hooks needed
- Test: loader smoke + targeted engine/help tests

- [ ] **Step 1: Write failing tests for engine/help/overlap expectations**

Assert `engine` command loads, `vortex` absent, `help` loads and handles category listing shape minimally, reply handler support present.

- [ ] **Step 2: Run tests to verify failure**

Run: `node --test tests/command-load.test.js tests/runtime-engine.test.js`
Expected: FAIL.

- [ ] **Step 3: Port/adapt commands with best-effort infra mapping**

- `engine.js`: port Zao engine command onto runtime engine API; keep fixed/random/finale/status/off behavior.
- `help.js`: port with reply navigation; adapt to Fang branding and runtime command map.
- `nm.js/addlock.js/lock.js/groupimg.js/nicknames.js`: adapt handler-style logic; where ZAO-ENGINE modules are required, inline minimal equivalent or guard with clear message.
- `cp.js/cookie.js/akekage.js/server.js/restart.js/adminadd.js`: best-effort port; preserve safe behavior, disable/guard unavailable Zao-only subsystems with explicit user-facing fallback.
- `قفل.js`: port and reconcile with lock/addlock naming/aliases.
- Remove `vortex.js`.

- [ ] **Step 4: Run tests to verify pass**

Run: `node --test tests/command-load.test.js tests/runtime-engine.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add cmds utils/botRuntime.js tests/command-load.test.js tests/runtime-engine.test.js
git rm cmds/vortex.js
git commit -m "feat: port Zao engine and heavy commands to Fang"
```

### Task 7: Keep/Rebrand Vortex-Only Commands and Cleanup

**Files:**
- Modify: `cmds/admin.js`, `cmds/avatar.js`, `cmds/delete.js`, `cmds/for.js`, `cmds/groups.js`, `cmds/kick.js`, `cmds/reload.js`, `cmds/uptime.js`
- Modify: any remaining active source with Vortex branding
- Test: branding/grep smoke test

- [ ] **Step 1: Write failing branding residue test**

Test/scan asserts no `VORTEX`/`vortex-bot`/`vortex.sid`/Vortex UI brand strings in active source paths (exclude node_modules, .git, docs/specs/plans may be allowed if historical; prefer clean). 

- [ ] **Step 2: Run test to verify failure**

Run: `node --test tests/branding.test.js`
Expected: FAIL if residues remain.

- [ ] **Step 3: Rebrand remaining commands and source**

Update command responses, log event names where branding-only, dashboard strings, and any leftover Vortex references. Ensure Vortex-only commands still follow Fang contract.

- [ ] **Step 4: Run test to verify pass**

Run: `node --test tests/branding.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add cmds dashboard utils tests package.json config.json README.md .env.example index.html
git commit -m "chore: finish Fang rebrand cleanup"
```

### Task 8: Full Verification

**Files:**
- Test: existing and new tests

- [ ] **Step 1: Run command load smoke script**

Run: `node -e "require('./utils/commandLoader').loadCommands('./cmds', console)"` (from project root) or small node script.
Expected: 0 fatal errors; all expected commands present.

- [ ] **Step 2: Run project tests/checks**

Run: `npm test`
Run: `npm run check` (if environment supports)
Expected: PASS, or document environment-specific failures.

- [ ] **Step 3: Run branding residue grep**

Run: `rg -n "VORTEX|vortex-bot|vortex\.sid|Vortex" --glob '!node_modules' --glob '!.git'`
Expected: only intentional historical references, ideally none in active source.

- [ ] **Step 4: Fix any failures, rerun**

Make minimal fixes, rerun failing commands.

- [ ] **Step 5: Commit verification fixes**

```bash
git add -A
git commit -m "test: verify Fang rebrand and command port"
```

## Notes for Implementer

- Zao command sources are in `E:\Fang\Zao2.3.5\SCRIPTS\ZAO-CMDS`; read each before porting. Preserve behavior where feasible, but adapt to Fang runtime.
- For heavy ZAO-ENGINE dependencies, search `E:\Fang\Zao2.3.5\ZAO-ENGINE` for required helper behavior before stubbing.
- Keep changes inside `Vortex-V2-XII-main (1)\Vortex-V2-XII-main` unless reading Zao sources.
- Do not expose appstate/secrets in logs or dashboard responses.
