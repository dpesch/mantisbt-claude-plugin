---
description: Fix a missing or failing MantisBT connection of this plugin (MantisBT tools not available, URL or API key not set), and explain the optional local semantic search (embedding-based natural-language search over issues), check its status, and guide the switch to the standalone MantisBT MCP server, which offers it. Use when the MantisBT tools are missing, when the user wants to set up or change the MantisBT URL or API key, or wants to set up, enable, configure, or check semantic search, or asks things like "how do I turn on semantic search", "is semantic search active", or "rebuild the search index".
argument-hint:
  - "Optional: --status (check current state only, no setup guidance)"
---

## 0. Check the connection first

Check whether this plugin's MantisBT tools are available (`mcp__plugin_mantisbt_mantisbt__…`, possibly as deferred tools). If the user also runs a separate MantisBT server, its tools don't count here.

- **Tools missing** → most likely the MantisBT URL or the API key is not set; Claude Code then leaves out the MCP server without an error message.
  1. Find the plugin's full name with `claude plugin list` (e.g. `mantisbt@11com7-plugins`). A plugin loaded with `--plugin-dir` is not listed there; its name is `mantisbt@inline`.
  2. Except for `mantisbt@inline`, run `claude plugin configure <full name>`. It lists which options are set or not set and prints no values.
  3. If options are missing, ask the user to type `/plugin configure <full name>`, enter both values in the dialog and restart Claude Code. The URL is the REST API base, e.g. `https://bugs.example.com/api/rest`; the API key comes from MantisBT under **Profile → API Tokens**. This skill can't open the dialog itself.
  4. If both options are set, have the user check `node --version` (22 or newer) and the server's status under `/mcp`.
- **Tools available** → call `get_version()`. If it reports an error for MantisBT, pass on its message; a wrong URL or API key is corrected with the same `/plugin configure` command.

Never ask the user to paste the API key into the conversation or into a shell command. If the user only wanted the connection fixed, stop here.

Semantic search is a feature of the underlying `mantisbt-mcp-server`. It understands what a query means instead of matching its words, runs fully offline with a local embedding model (about 80 MB, downloaded once) and needs no API key. Since server version 1.20.0 it needs the extra package `@huggingface/transformers` (with ONNX Runtime), which **this plugin does not include**: it ships the server as a single file without that package. Within the plugin, semantic search is therefore not available — `/mantisbt:research` works without it.

## 1. Check the current state first

Call the MantisBT server's `get_metadata()` tool and look for the `search_index` block in the response.

- **`search_index` missing** → semantic search is off, as expected for this plugin. Continue with section 2.
- **`search_index` present** → `MANTIS_SEARCH_ENABLED=true` is set in the environment that launches Claude Code. Call `search_issues(query: "test", top_n: 1)`:
  - It returns results → semantic search works (the package is resolvable from the plugin's server). Continue with section 3.
  - It fails because the search index is empty or `@huggingface/transformers` is not installed → call `rebuild_search_index()`. If that names the missing package, explain the plugin's limit from above and continue with section 2. Mention that `MANTIS_SEARCH_ENABLED` can be removed again if the user stays with the plugin. If it doesn't, the package was found and the index is being built: continue with section 3.

If `--status` was passed, stop here after reporting — don't offer the switch unless the user asks.

## 2. Switch to the standalone MCP server

Recommend the standalone server for anyone who wants semantic search. Point out what it offers beyond this plugin: the same tools, plus semantic search, an HTTP mode with per-user MantisBT API keys and a Docker image. Its README is at https://codeberg.org/dpesch/mantisbt-mcp-server.

Walk the user through these steps; this skill cannot run them itself:

1. Add the server as an MCP server of Claude Code, launched through `npx` with the extra package and semantic search turned on. The [configuration in the server README](https://codeberg.org/dpesch/mantisbt-mcp-server#semantic-search-optional) is the reference:
   ```json
   {
     "mcpServers": {
       "mantisbt": {
         "command": "npx",
         "args": ["-y", "-p", "@dpesch/mantisbt-mcp-server", "-p", "@huggingface/transformers", "mantisbt-mcp-server"],
         "env": {
           "MANTIS_BASE_URL": "https://your-mantis.example.com/api/rest",
           "MANTIS_API_KEY": "your-api-token",
           "MANTIS_SEARCH_ENABLED": "true"
         }
       }
     }
   }
   ```
   Use the same URL and API key as in this plugin's settings. Never ask the user to paste the API key into the conversation; they enter it in the configuration file themselves.
2. Turn this plugin off under `/plugin` → **Installed**, so that two MantisBT servers don't run side by side.
3. Restart Claude Code. On the first start the server downloads the embedding model and indexes all issues in the background; on about 7,700 issues that takes about 6 minutes with the default of 1 thread (`MANTIS_SEARCH_THREADS=4` roughly halves it on a machine with 4 or more cores).

Mention the other search variables only if the user needs to change a default: `MANTIS_SEARCH_BACKEND` (`vectra`, pure JS, the default; or `sqlite-vec`, faster beyond about 10,000 issues, which needs `sqlite-vec` and `better-sqlite3` as further `-p` packages), `MANTIS_SEARCH_DIR` (index location) and `MANTIS_SEARCH_MODEL` (embedding model).

## 3. Status & rebuild (only if search works)

Report what the `search_index` block of `get_metadata()` contains (`indexed` of `total`, `percent`, `last_synced_at`). Issues are indexed incrementally on every server start, so the index is normally current without any action. An incremental sync over all projects also drops issues that were deleted in MantisBT or are no longer visible to the account; `rebuild_search_index` reports them as `removed`.

If `indexed` is far below `total` right after a server update or an API key change, the index is most likely being rebuilt in the background. Explain this and suggest checking again later instead of offering a full rebuild.

Only offer a full rebuild (`rebuild_search_index(full: true)`) if the user asks for one or the status looks clearly stale or inconsistent — confirm with **AskUserQuestion** first, since it re-embeds every issue. A plain `rebuild_search_index()` (incremental) is safe to run without confirmation.

## Notes

- Never suggest editing this plugin's `userConfig` (MantisBT URL/API key) for semantic search — the search is configured in the MCP server's own environment.
- Never suggest installing `@huggingface/transformers` into the plugin's folder — Claude Code replaces that folder on every plugin update.
