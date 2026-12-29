# Changelog

All notable changes to this plugin are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/).

## [1.22.0] - 2026-12-29

Follows the MCP server release v1.22.0. The plugin now includes the server as a single file and starts it directly with `node`: installing the plugin no longer downloads npm packages, and starting the server downloads nothing. **`update_issue` behaves differently since this server version**: it adjusts status and resolution along with a change, as the MantisBT web interface does. For example, assigning an issue that has no handler yet moves it to "assigned", and resolving an issue without a resolution sets "fixed". Values passed in the call always win; `MANTIS_STATUS_AUTOMATION=false` turns this off.

### Added
- `server/`: the MCP server as a bundled file with its build information and third-party licenses, copied unchanged from the npm package
- `setup` skill: checks the connection first and helps when the MantisBT tools are missing because the URL or the API key is not set

### Changed
- Included MantisBT MCP server updated to v1.22.0. Its error messages now name the cause of configuration and connection problems, such as an invalid URL, an unknown host name or a TLS certificate.
- `npm` is no longer required, only Node.js 22 or newer
- Both READMEs (EN/DE): explain when Claude Code asks for the URL and the API key, and how to open that dialog with `/plugin configure`
- Privacy policy: describes the included server and the configuration dialog

### Removed
- `package.json` and `package-lock.json`: the plugin has no dependencies to install any more

### Security
- The MCP server no longer starts through `npx`. `npx` prefers a package of the same name in the `node_modules` of the project Claude Code runs in, so a malicious project could have run its own code instead of the server. It also resolved the server's dependencies at install time instead of using fixed versions. Affected are versions up to 1.18.2 and installations made from the `main` branch between 2026-12-27 and this release; the releases 1.20.0 and 1.21.0 did not use `npx`. Please update.
- From server v1.22.0: error messages no longer reveal credentials (an API key containing a line break, or a user name and password in the MantisBT URL), and `update_issue` no longer adds a note if a change of visibility in the same call was rejected after the issue was moved

## [1.21.0] - 2026-12-20

Follows the MCP server release v1.21.0: `add_note` can attach files (screenshots, logs) directly to the note, `add_relationship` accepts `response: "short"`, the server announces its icon to MCP clients, and tool descriptions no longer mention `search_issues` when semantic search is off — which is the usual case within this plugin.

### Added
- Plugin icon in the header of both READMEs (EN/DE)
- Social preview image for GitHub (`docs/assets/social-preview.png`) and the script that renders it (`scripts/generate-social-preview.mjs`), plus a 1024 px icon for the Codeberg avatar

### Changed
- Pinned MantisBT MCP server to v1.21.0
- Plugin icon re-encoded: same image, 37 KB instead of 79 KB

## [1.20.0] - 2026-12-20

Follows the MCP server releases v1.18.3 to v1.20.0. Since v1.20.0 the server no longer installs `@huggingface/transformers`, so the plugin's dependencies shrink from 163 to 97 packages and install in a few seconds, without ONNX Runtime and `sharp`. **Semantic search is no longer available within the plugin**: the extra package cannot be installed there permanently, since Claude Code recreates the plugin's `node_modules` on every update. If you need semantic search, use the standalone MCP server; `/mantisbt:setup` walks you through the switch. The plugin also starts enabled after installation now.

### Added
- Plugin icon
- Both READMEs (EN/DE): where the plugin runs (Claude Code and Cowork, not the chat on claude.ai) and how to turn it on if it was installed switched off by an earlier version

### Changed
- Pinned MantisBT MCP server to v1.20.0
- The MCP server now starts with `node` from the plugin's own `node_modules`, installed from `package.json` and `package-lock.json`, instead of through `npx`
- `setup` skill: checks whether semantic search works and guides the switch to the standalone MCP server instead of enabling the search in the plugin
- `research` skill and `mantis-researcher` agent: pass issue IDs as `issue_id`/`issue_ids` (the older `id`/`ids` are deprecated in server v1.20.0) and expect `search_issues` to be unavailable
- Both READMEs (EN/DE): the semantic search section points to the standalone MCP server; `delete_file` and `remove_project_items` (server v1.19.0) added to the tools hidden by `MANTIS_DISABLE_DESTRUCTIVE`

### Fixed
- The plugin no longer starts switched off after installation (`defaultEnabled: false` removed). Installed from the plugin directory, it showed neither skills nor tools until it was enabled by hand. An installation that was switched off on purpose stays off.
- `mantis-researcher` agent: its tool allowlist named `mcp__mantisbt__*`, so with only the plugin installed the agent had no MantisBT tools at all; it now uses the plugin prefix `mcp__plugin_mantisbt_mantisbt__*`

## [1.18.2] - 2026-11-11

Follows the MCP server releases v1.16.0 to v1.18.2: hybrid semantic search (semantic plus keyword ranking, chunking of long descriptions, identifiers ranked first), an optional `response: "short"` for `create_issue` and `update_issue`, fixes for obsolete/inherited project versions and `subprojects`, and several security fixes. Cache and search index now live in a subdirectory per MantisBT instance and API key, so **the search index is rebuilt once after the update**. No tool was removed or changed incompatibly.

### Changed
- Pinned MantisBT MCP server to v1.18.2
- `create` skill: calls `create_issue` with `response: "short"`, which returns the ID and `view_url` without the whole issue (the server default switches to `"short"` in v2.0.0)
- `setup` skill: explains the one-time background rebuild of the search index after a server update or API key change, mentions issues reported as `removed`, and recommends `MANTIS_SEARCH_THREADS=4` on machines with 4 or more cores
- `sync` skill: reports the `removed` count of `rebuild_search_index`
- Both READMEs (EN/DE): `MANTIS_SEARCH_DIR` default now `{MANTIS_CACHE_DIR}/<instance>/search`, with a note on the per-instance subdirectory and the thread recommendation

## [1.15.0] - 2026-11-01

Follows the MCP server release v1.15.0, which consolidates the tool surface: new tools `get_project`, `get_issue_schema`, and `get_version`, batch fetching via `get_issue` with `ids`, `list_issues` with `group_by`, `get_metadata` with `detail`/`refresh`/`search_index`, and monitor handling and note editing in `update_issue`. About 20 older tools are deprecated and will be removed in server v2.0.0, so the plugin's skills and agent now use their replacements.

### Added
- Both READMEs (EN/DE) document the new MCP server variables `MANTIS_TOOLSETS` and `MANTIS_DISABLE_DESTRUCTIVE`, including the minimum groups the plugin's skills and agent need (`issues,projects,meta`)

### Changed
- Pinned MantisBT MCP server to v1.15.0
- `mantis-researcher` agent: tool allowlist switched to the replacement tools (`get_project`, `get_issue_schema`, `get_version` added; the deprecated `get_issues`, `list_notes`, `list_issue_files`, `get_project_categories`, `get_project_users`, `get_project_versions`, `find_project_member`, `get_metadata_full`, `get_issue_fields`, `get_issue_enums`, `get_search_index_status` removed); instructions cover `group_by` counts and `"truncated": true` results
- `research` skill: batch fetching, notes, and attachments via `get_issue` (`ids`, `select: "notes"` / `"attachments"`), project metadata via `get_project`, counting questions via `list_issues` with `group_by`
- `create` skill: categories and versions in a single `get_project` call, enum values via `get_issue_schema`
- `setup` skill: detects semantic search via the `search_index` block of `get_metadata` instead of `get_search_index_status`, and points at `MANTIS_TOOLSETS` when the `search` group is missing
- `sync` skill: refresh via `get_metadata(refresh: true)`, full dump via `get_metadata(detail: "full")`, index status from `get_metadata`

### Fixed
- Both READMEs (EN/DE) claimed the plugin version was independent of the pinned MCP server version; it mirrors the pin (with a `+ci.N` suffix for releases that don't change it), as described in DEVELOPMENT.md

## [1.14.1] - 2026-10-24

Follows the MCP server release v1.14.1, a bugfix release for the optional semantic search: the startup sync now only re-embeds changed issues instead of the whole index, concurrent server processes no longer overwrite each other's index (lock file `sync.lock`), and the embedding model is unloaded after 10 minutes idle (previously about 0.9 GB RAM per client session).

### Changed
- Pinned MantisBT MCP server to v1.14.1

## [1.14.0] - 2026-09-27

Follows the MCP server releases v1.13.0 and v1.14.0. v1.13.0 adds tools to create, update, release, and delete project versions; v1.14.0 raises the minimum Node.js version to 22 and updates dependencies (including all `npm audit` advisories).

### Changed
- Pinned MantisBT MCP server to v1.14.0
- Requirements in both READMEs (EN/DE) now state Node.js 22 or newer, matching the MCP server's new `engines` minimum — npm only warns on older versions, so the requirement is spelled out explicitly
- The new version write tools are intentionally not added to the read-only `mantis-researcher` agent

## [1.12.0+ci.2] - 2026-08-28

No change to the pinned MCP server, so this ships as a build-metadata release rather than a new base version. See [DEVELOPMENT.md](DEVELOPMENT.md#versioning) for what the `+ci.N` suffix means.

### Fixed
- CI now validates the plugin manifest again: once `marketplace.json` exists, `claude plugin validate .` only checks the *marketplace* manifest, so `plugin.json` silently dropped out of the pipeline. It is now validated explicitly as a second command

## [1.12.0+ci.1] - 2026-08-28

No change to the pinned MCP server, so this ships as a build-metadata release rather than a new base version. See [DEVELOPMENT.md](DEVELOPMENT.md#versioning) for what the `+ci.N` suffix means.

### Added
- `.claude-plugin/marketplace.json` — the repository is now a plugin marketplace (`11com7-plugins`) in its own right, so it can be added via `/plugin marketplace add` and synced from the organization settings. Without that manifest, neither path recognises the repo as a marketplace

### Changed
- Installation instructions in both READMEs replaced the previous placeholder with the actual `marketplace add` / `install mantisbt@11com7-plugins` commands

## [1.12.0] - 2026-08-28

Follows the MCP server release v1.12.0, which adds support for MantisBT installations without URL rewriting.

### Added
- README section (EN/DE) on connecting to a MantisBT installation whose REST API is only reachable through the `index.php` front controller — entering the full `…/api/rest/index.php` URL is enough, the MCP server detects the suffix and routes accordingly

### Changed
- Pinned MantisBT MCP server to v1.12.0
- `base_url` userConfig description now mentions the `index.php` front-controller URL variant, so the hint is visible in the plugin's setup dialog

## [1.11.0+ci.2] - 2026-07-05

No change to the pinned MCP server, so this ships as a build-metadata release rather than a new base version. See [DEVELOPMENT.md](DEVELOPMENT.md#versioning) for what the `+ci.N` suffix means.

### Added
- `PRIVACY.md` describing the plugin's data handling (needed for the Anthropic plugin directory submission)
- Privacy section linking `PRIVACY.md` from both READMEs

### Changed
- Renamed the plugin's `displayName` from "MantisBT" to "MantisBT Integration" to avoid implying it *is* MantisBT itself
- Simplified the `/release` skill's versioning logic: the plugin's base version now always mirrors the pinned MCP server version, with no separate Patch/Minor/Major decision for the plugin itself — any release that doesn't also bump the MCP pin is a `+ci.N` release, without exception

## [1.11.0+ci.1] - 2026-07-05

Infra-only release — no change to the shipped plugin content. See [DEVELOPMENT.md](DEVELOPMENT.md#infra-only-releases-cin) for what this suffix means.

### Changed
- CI reduced to a single `validate-and-release` job, triggered only by `v*` tag pushes or PRs (plain pushes to `main` no longer run CI)
- Added `.github/workflows/release.yml` so tagged releases also produce a GitHub release on the new push-mirror
- Introduced the `+ci.N` build-metadata scheme for infra-only releases (this one), including a regex escaping fix in both release workflows for versions containing `+`

## [1.11.0] - 2026-07-05

### Added
- `sync` skill for checking and refreshing the MantisBT metadata cache
- `setup` skill: guided setup, status check, and troubleshooting for the optional semantic search
- Explicit read-only tool allowlist on the `mantis-researcher` agent
- README section documenting the optional local semantic search (env vars, defaults)

### Changed
- `research` and `create` skills updated for MCP server v1.11.0: MCP resources (`mantis://...`), `select` field projection, batch `get_issues`, guided confirmation before creating an issue, `custom_fields` support
- Pinned MantisBT MCP server to v1.11.0

## [1.10.3] - 2026-07-04

### Added
- Initial plugin structure: MCP server configuration, `research` and `create` skills, `mantis-researcher` agent
