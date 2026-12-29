# DEVELOPMENT.md – mantisbt-claude-plugin

## What is this project?

A **Claude Code plugin** that integrates the [MantisBT MCP Server](https://github.com/dpesch/mantisbt-mcp-server) into Claude Code. It bundles:

- The MCP server `@dpesch/mantisbt-mcp-server` as a single bundled file (`server/bundle.mjs`) and the configuration that launches it with `node`
- Four user-invokable skills: `/mantisbt:research`, `/mantisbt:create`, `/mantisbt:sync`, `/mantisbt:setup`
- A read-only sub-agent: `mantis-researcher`

The MantisBT URL and API key are plugin settings (`userConfig`); no manual `settings.json` editing required. Claude Code asks for them only on `/plugin install` in a session or when the plugin is enabled in the **Installed** tab of `/plugin`. `claude plugin install` in a shell never asks, and with `--plugin-dir` no dialog appeared in our test. While a value is missing, Claude Code leaves out the MCP server without a message. `/plugin configure mantisbt@11com7-plugins` (with `--plugin-dir`: `mantisbt@inline`) opens the dialog at any time.

---

## Tech stack

- Pure **Markdown + JSON** plus the bundled MCP server — no build step and no dependencies to install
- Plugin manifest: `.claude-plugin/plugin.json`
- MCP server: `server/` holds `bundle.mjs`, `build-info.json` and `THIRD-PARTY-LICENSES.txt`, copied unchanged from `dist/` of the published npm package. `server/build-info.json` is the only place that names the server version; the server reads its own version from there, so it must stay next to the bundle. Never edit these files by hand — the `/release` skill replaces them. `.gitattributes` turns off line-ending conversion for `server/`, so the files stay byte-identical to the npm package.
- Why a bundle and not `npx` or `node_modules` (#9104): `npx` runs in the user's working directory and prefers a package of the same name in that project's `node_modules`, so a foreign project could slip in its own code; it also ignores the plugin's lockfile. The plugin directory refuses a path into `node_modules`. The bundle is started by its absolute path and contains all required dependencies. The directory checks it like any other file; above 256 KiB it is held for a reviewer. See the [pre-submission checklist](https://claude.com/docs/plugins/pre-submission-checklist.md).
- Keep `package.json` and `package-lock.json` out of the plugin root: Claude Code would install the packages of a lockfile there when a user installs the plugin.
- Skills: `skills/<name>/SKILL.md`
- Agents: `agents/<name>.md`

---

## Key commands

```bash
claude plugin validate .          # Validate plugin manifest and structure
claude plugin validate . --strict # Treat warnings as errors (use before release)
claude --plugin-dir .             # Test plugin locally in the current directory
```

No install step is needed, and starting the server downloads nothing. The plugin's MCP server only starts once `base_url` and `api_key` have values — for a quick smoke test without touching your settings:

```bash
claude --plugin-dir . --settings '{"pluginConfigs":{"mantisbt@inline":{"options":{"base_url":"https://example.invalid/api/rest","api_key":"dummy"}}}}'
```

With dummy values, `get_version` still reports the MCP server version; calls that reach MantisBT fail with `MantisBT could not be reached: the host name could not be resolved (ENOTFOUND)`. Plugin tools are named `mcp__plugin_mantisbt_mantisbt__<tool>` and the agent `mantisbt:mantis-researcher` — reference tools by that full name in an agent's `tools` list.

**Don't approve `.mcp.json` as a project MCP server in this repo.** When a session starts here, Claude Code offers the repo's `.mcp.json` as a project server. Declining is right: that file is the *plugin's* server config, and outside a plugin context `${CLAUDE_PLUGIN_ROOT}` is not substituted, so `node` doesn't find the bundle and the server fails to connect. Worse, a project server named `mantisbt` takes precedence over a user-scope server of the same name, so it silently replaces a globally configured MantisBT server for the whole session. You can tell by `claude mcp list` showing `mantisbt` with a literal `${CLAUDE_PLUGIN_ROOT}` in its command. To fix it, put `"disabledMcpjsonServers": ["mantisbt"]` into `.claude/settings.local.json` (remove it from `enabledMcpjsonServers` if listed there) and restart the session. Test the plugin's server only through `--plugin-dir` as shown above.

---

## Versioning

The plugin's base SemVer version **always mirrors the bundled MantisBT MCP server version** in `server/build-info.json` (called the "MCP pin" below) — there is no independent Patch/Minor/Major decision for the plugin itself. The only thing that determines the version is: *does this release change the MCP pin?*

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
6. Submitting the plugin listing is a **one-time manual step**, already done for this plugin in the [developer portal](https://claude.ai/directory/manage) (same URL for all plans; on a Team plan only an Owner can submit). The directory reads the GitHub mirror from step 4 and checks new commits on the tracked branch on a schedule, so future releases don't need a new submission.
7. After each release, check the result in the [developer portal](https://claude.ai/directory/manage) → **Submissions** → **mantisbt** → **Versions**, which lists every scanned commit. **Check for new commits** starts a check right away. A version that passes goes live by itself unless auto-publish is off or it is held for a reviewer. If the listing tracks a tag instead of a branch, change the tag there. See [Submit a plugin](https://claude.com/docs/plugins/submit.md).

Note: a git tag only triggers the GitHub workflow if the workflow file already existed in the repo *before* that tag was created (tags are immutable snapshots) — this bit `v1.11.0` and `v1.11.0+ci.1` the first time the mirror was set up (both tags arrived on GitHub in the same initial sync that introduced the workflow file, so GitHub never fired it for them retroactively; both releases were backfilled once via `gh release create`). Any tag created after the workflow file already existed on GitHub triggers it normally.

---

## Relationship to mantisbt-mcp-server

This plugin **ships** the MCP server as the bundled file from its npm package. The source code lives in the server's own repository, where the bundle is built and published (the npm package carries a provenance attestation naming commit and workflow). Changes to the server belong there, not into `server/`. If the MCP server adds or renames tools, update the skill descriptions here to reflect the new capabilities.
