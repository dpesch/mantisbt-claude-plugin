# Changelog

All notable changes to this plugin are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/).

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
