# DEVELOPMENT.md – mantisbt-claude-plugin

## What is this project?

A **Claude Code plugin** that integrates the [MantisBT MCP Server](https://github.com/dpesch/mantisbt-mcp-server) into Claude Code. It bundles:

- An MCP server configuration that launches `@dpesch/mantisbt-mcp-server` through `npx` at a pinned version
- Four user-invokable skills: `/mantisbt:research`, `/mantisbt:create`, `/mantisbt:sync`, `/mantisbt:setup`
- A read-only sub-agent: `mantis-researcher`

The plugin prompts users for their MantisBT URL and API key at enable time (`userConfig`). No manual `settings.json` editing required.

---

## Tech stack

- Pure **Markdown + JSON** — no build step; the only dependency is the MCP server itself
- Plugin manifest: `.claude-plugin/plugin.json`
- MCP server pin: the exact version of `@dpesch/mantisbt-mcp-server`, in three places that must match: `.mcp.json` (what actually starts), `package.json` and `package-lock.json` (what the plugin directory checks). The directory accepts a server from npm only as `npx -y <package>@<version>` without further `npx` options, and recommends the lockfile next to it; a path into `node_modules` is refused (#9104). See the [pre-submission checklist](https://claude.com/docs/plugins/pre-submission-checklist.md#pin-the-packages-a-plugin-installs).
- The lockfile does not decide which dependency versions run. Claude Code installs it into the plugin's cached copy (`--ignore-scripts`, 60-second limit), but starts the server in the user's working directory, where `npx` resolves the package into its own cache. Only the server version itself is pinned there; its dependencies follow the ranges in the server's `package.json`.
- Skills: `skills/<name>/SKILL.md`
- Agents: `agents/<name>.md`

---

## Key commands

```bash
claude plugin validate .          # Validate plugin manifest and structure
claude plugin validate . --strict # Treat warnings as errors (use before release)
claude --plugin-dir .             # Test plugin locally in the current directory
```

No install step is needed: `npx` downloads the MCP server on the first start (a few seconds) and takes it from its cache afterwards. The plugin's MCP server only starts once `base_url` and `api_key` have values — for a quick smoke test without touching your settings:

```bash
claude --plugin-dir . --settings '{"pluginConfigs":{"mantisbt@inline":{"options":{"base_url":"https://example.invalid/api/rest","api_key":"dummy"}}}}'
```

With dummy values, `get_version` still reports the MCP server version; calls that reach MantisBT fail with `fetch failed`. Plugin tools are named `mcp__plugin_mantisbt_mantisbt__<tool>` and the agent `mantisbt:mantis-researcher` — reference tools by that full name in an agent's `tools` list.

**Don't approve `.mcp.json` as a project MCP server in this repo.** When a session starts here, Claude Code offers the repo's `.mcp.json` as a project server. Declining is right: that file is the *plugin's* server config, and outside a plugin context `${user_config.base_url}` and `${user_config.api_key}` are not substituted, so every MantisBT call fails with `Invalid URL`. Worse, a project server named `mantisbt` takes precedence over a user-scope server of the same name, so it silently replaces a globally configured MantisBT server for the whole session. You can tell by `get_version` (or `get_mcp_version`) reporting the plugin's pinned version instead of the one you expect. To fix it, put `"disabledMcpjsonServers": ["mantisbt"]` into `.claude/settings.local.json` (remove it from `enabledMcpjsonServers` if listed there) and restart the session. Test the plugin's server only through `--plugin-dir` as shown above.

---

## Versioning

The plugin's base SemVer version **always mirrors the pinned MantisBT MCP server version** in `package.json` — there is no independent Patch/Minor/Major decision for the plugin itself. The only thing that determines the version is: *does this release change the MCP pin?*

- **The MCP pin changes to `X.Y.Z`** → the release is the plain tag `vX.Y.Z`. This holds regardless of what else shipped in the same release — new skills, doc fixes, even a breaking change to the plugin itself. There's no separate Major/Minor path; the MCP version *is* the plugin version.
- **The MCP pin does not change** → *any* other change (new/removed/renamed skill or agent, `userConfig` change, doc/CI housekeeping, cosmetic wording, anything) is a **build-metadata release**: `<current-pin>+ci.<N>`, e.g. `1.11.0+ci.3`. `<N>` increments per such release since the last time the MCP pin changed, and resets to `1` the next time the pin changes.

A `+ci.N` release does reach existing installations: although SemVer ignores build metadata for version precedence, `claude plugin update` installed `1.21.0+ci.1` over `1.21.0` (tested with a Git marketplace, #9104). How the plugin directory treats such a version has not been tested. `claude plugin validate --strict` accepts this format.

The git tag is `v<version>` (`+` is a valid character in git tag names). The `CHANGELOG.md` heading must match the tag exactly, minus the leading `v` (e.g. `## [1.11.0+ci.3]`) — both CI workflows extract release notes by matching that heading literally, with `.`/`+` escaped for the `awk` regex (see `.gitea/workflows/ci.yml` / `.github/workflows/release.yml`).

The `/release` skill (`.claude/skills/release/SKILL.md`) automates this — it asks whether the MCP pin should be updated as part of the release and derives the version from that single decision.

---

## Publishing workflow

Use the local `/release` skill (`.claude/skills/release/SKILL.md`) to prepare a release — it validates the manifest, derives the version from the MCP-pin decision (see Versioning above), updates `CHANGELOG.md`, commits, and creates an annotated `vX.Y.Z[+ci.N]` tag. It never pushes without explicit confirmation.

1. Run the `/release` skill and confirm the proposed version
2. Confirm pushing `main` + the tag to Codeberg (`origin`) when asked
3. CI (`.gitea/workflows/ci.yml`) runs a single `validate-and-release` job on `codeberg-tiny`: on pull requests it only validates the manifest; on a `v*` tag push it validates and then creates a Codeberg release automatically (requires the `CODEBERG_RELEASE_TOKEN` repository secret to be configured in Codeberg's repo settings, and the repo's **Releases** unit to be enabled — Settings → Units). Plain pushes to `main` no longer trigger CI — the `/release` skill's local `claude plugin validate . --strict` pre-flight check already covers that.
4. Codeberg push-mirrors `main` and tags to `github.com/dpesch/mantisbt-claude-plugin` automatically (configured under Codeberg repo Settings → Mirror Settings → Push Mirror, syncs on push; the GitHub-side classic PAT used for this needs the `public_repo` scope **and** `workflow` scope, since `.github/workflows/release.yml` is itself part of what gets pushed)
5. Once the tag lands on the GitHub mirror, `.github/workflows/release.yml` triggers there independently and creates the matching GitHub release from the same `CHANGELOG.md` section — no extra secret needed, it uses the built-in `GITHUB_TOKEN`
6. Submitting the plugin listing is a **one-time manual step**, already done for this plugin — the exact URL depends on account type: Team/Enterprise accounts use `claude.ai/admin-settings/directory/submissions/plugins/new` (needs Organization Owner or delegated directory-management access), while individual Console-only authors use `platform.claude.com/plugins/submit`. Either way it relies on the GitHub mirror from step 4, so future releases are picked up automatically without re-submitting.

Note: a git tag only triggers the GitHub workflow if the workflow file already existed in the repo *before* that tag was created (tags are immutable snapshots) — this bit `v1.11.0` and `v1.11.0+ci.1` the first time the mirror was set up (both tags arrived on GitHub in the same initial sync that introduced the workflow file, so GitHub never fired it for them retroactively; both releases were backfilled once via `gh release create`). Any tag created after the workflow file already existed on GitHub triggers it normally.

---

## Relationship to mantisbt-mcp-server

This plugin **consumes** the MCP server as an npm package — it does not contain its source code. If the MCP server adds or renames tools, update the skill descriptions here to reflect the new capabilities.
