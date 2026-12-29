<img src=".claude-plugin/icon.png" alt="MantisBT plugin logo" width="120" align="right">

# MantisBT Plugin for Claude Code

*[Deutsche Version](README.de.md)*

A [Claude Code](https://claude.com/product/claude-code) plugin that integrates the [MantisBT MCP Server](https://github.com/dpesch/mantisbt-mcp-server) into Claude Code, so you can research, create, and manage MantisBT bug tracker issues directly from a Claude Code session.

## What's included

- **MCP server** — runs `@dpesch/mantisbt-mcp-server`, which is included in the plugin as a single file (`server/bundle.mjs`, unchanged from the npm package), connecting to your MantisBT instance's REST API
- **Skills**
  - `/mantisbt:research` — research issues, bugs, and project history (read-only)
  - `/mantisbt:create` — guided creation of a new issue (bug, feature, task)
  - `/mantisbt:sync` — check or refresh the MantisBT metadata cache
  - `/mantisbt:setup` — helps when the MantisBT tools are missing or can't connect, and explains semantic search and the switch to the standalone MCP server for it
- **Agent**
  - `mantis-researcher` — a read-only sub-agent for token-intensive research (bulk lookups, cross-project searches, large result sets), isolated from the main conversation

## Requirements

- A MantisBT instance with the REST API enabled
- A MantisBT API token (**MantisBT → Profile → API Tokens**)
- Node.js 22 or newer on the machine running Claude Code (`npm` is not needed, and starting the MCP server downloads nothing; older Node.js versions are end-of-life and no longer tested by the MCP server)

## Installation

This repository is itself a plugin marketplace (`11com7-plugins`). Add it in Claude Code, then install the plugin from it:

```
/plugin marketplace add dpesch/mantisbt-claude-plugin
/plugin install mantisbt@11com7-plugins
```

The plugin needs two settings (`userConfig`). `/plugin install` in a Claude Code session opens a dialog for them:

| Setting | Description |
|---|---|
| **MantisBT API URL** | Base URL of your MantisBT REST API, e.g. `https://bugs.example.com/api/rest` |
| **API Key** | Your MantisBT API token (stored securely, never shown in plain text) |

If no dialog appeared — for example because you installed the plugin in your shell with `claude plugin install`, which never asks — open it yourself in a session, then restart Claude Code:

```
/plugin configure mantisbt@11com7-plugins
```

The plugin works in Claude Code and Cowork, not in the regular chat on claude.ai: its MCP server runs locally on your machine. That also applies when you install it from the plugin directory on claude.ai — use it in a Claude Code session.

### Plugin installed but no MantisBT tools?

**The `/mantisbt:…` skills show up, but the MantisBT tools are missing:** the URL or the API key is probably not set. Claude Code then leaves out the MCP server without an error message. `claude plugin configure mantisbt@11com7-plugins` in your shell lists which settings are missing; `/plugin configure mantisbt@11com7-plugins` in a session sets them. If you installed the plugin another way, use the name that `claude plugin list` shows.

**The skills are missing too:** the plugin is probably switched off. Versions up to 1.18.2 started switched off after installation. Turn it on in a Claude Code session under `/plugin` → **Installed**, or in your shell:

```
claude plugin enable mantisbt@synced           # installed from the plugin directory on claude.ai
claude plugin enable mantisbt@11com7-plugins   # installed via /plugin marketplace add
```

Then start a new session.

### MantisBT without URL rewriting

If your MantisBT server has no URL rewriting enabled (Apache without `mod_rewrite`, IIS without the URL Rewrite module), its REST API is only reachable through the `index.php` front controller. In that case, enter the URL exactly as it works in your browser:

```
https://bugs.example.com/api/rest/index.php
```

The MCP server detects the `index.php` suffix and routes every request through it — no further configuration needed. Alternatively, set `MANTIS_USE_INDEX_PHP=true` in the environment that launches Claude Code; an explicitly set variable always takes precedence over the URL-based detection.

## Semantic search: use the standalone MCP server

This plugin runs the [MantisBT MCP Server](https://codeberg.org/dpesch/mantisbt-mcp-server) without its optional semantic search. That search understands what a query means rather than matching its words (*"login fails after password reset"* also finds issues about authentication edge cases), runs fully offline with a local embedding model and needs no API key. It also needs the package `@huggingface/transformers`, which brings ONNX Runtime along. That package is not part of the server file included in the plugin. Without semantic search, `/mantisbt:research` searches with `list_issues` filters instead.

If you want semantic search, use the MCP server on its own instead of this plugin. It is the same server, with every tool of this plugin, plus semantic search, an HTTP mode with per-user API keys and a Docker image. The [server README](https://codeberg.org/dpesch/mantisbt-mcp-server#semantic-search-optional) shows the configuration with `@huggingface/transformers` and `MANTIS_SEARCH_ENABLED=true`. Turn this plugin off afterwards (`/plugin` → **Installed**), so that two MantisBT servers don't run side by side. `/mantisbt:setup` walks you through the switch.

## Optional: limit the offered tools

Since v1.15.0 the MCP server can offer fewer tools — this keeps the model's context shorter and can rule out destructive operations. These are environment variables for the process launching Claude Code, not part of the plugin's `userConfig`:

| Variable | Default | Purpose |
|---|---|---|
| `MANTIS_TOOLSETS` | all groups | Comma-separated list of tool groups to offer: `issues`, `notes`, `links`, `files`, `projects`, `versions`, `meta`, `search` |
| `MANTIS_DISABLE_DESTRUCTIVE` | `false` | Set to `true` to hide every delete/remove tool (`delete_issue`, `delete_note`, `delete_file`, `delete_version`, `remove_relationship`, `remove_monitor`, `remove_project_items`) |

`MANTIS_DISABLE_DESTRUCTIVE=true` is safe with every skill in this plugin, since none of them deletes anything. If you set `MANTIS_TOOLSETS`, keep at least `issues,projects,meta` — the skills and the `mantis-researcher` agent rely on them; add `links` for tag lookups. Hidden tools answer with "Tool … not found". See the [MantisBT MCP Server README](https://codeberg.org/dpesch/mantisbt-mcp-server#limit-the-offered-tools) for the full group-to-tool mapping.

## Usage

```
/mantisbt:research what's the status of issue 1234?
/mantisbt:create file a bug: login fails after password reset
/mantisbt:sync --info
/mantisbt:setup
```

You can also just describe what you need in natural language ("find open P1 bugs in project X", "create a feature request for dark mode") — the relevant skill is triggered automatically based on context.

## Versioning

The plugin version (`.claude-plugin/plugin.json`) mirrors the MantisBT MCP server version it includes (`server/build-info.json`) — plugin v1.18.2 ships MCP server v1.18.2. Releases that don't change the server version carry a build-metadata suffix instead (e.g. `1.18.2+ci.1`). See [DEVELOPMENT.md](DEVELOPMENT.md#versioning) for the full rules and the release process.

## Privacy

This plugin has no backend of its own — see [PRIVACY.md](PRIVACY.md) for what data it handles and how.

## License

[MIT](LICENSE) © Dominik Pesch
