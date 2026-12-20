---
description: Guide the user through enabling, checking, or troubleshooting the optional local semantic search (embedding-based natural-language search over issues). Use when the user wants to set up, enable, configure, or check semantic search, or asks things like "how do I turn on semantic search", "is semantic search active", or "rebuild the search index".
argument-hint:
  - "Optional: --status (check current state only, no setup guidance)"
---

Semantic search is a feature of the underlying `mantisbt-mcp-server`, not of this plugin — it is off by default and configured entirely through environment variables passed to the MCP server process, not through this plugin's `userConfig`. This skill cannot set those variables itself; it checks the current state and walks the user through the manual steps.

## 1. Check the current state first

Call the MantisBT server's `get_metadata()` tool and look for the `search_index` block in the response.

- **`search_index` present** → semantic search is already enabled. Report the indexed/total issue count (`indexed`, `total`, `percent`) and the last sync time (`last_synced_at`). Skip straight to section 3 (status & rebuild) unless the user asked for setup help specifically.
- **`search_index` missing** → semantic search is disabled. Continue with section 2. If the user says `MANTIS_SEARCH_ENABLED=true` is already set, check whether `MANTIS_TOOLSETS` is set without the `search` group — that keeps the search module from starting at all.

If `--status` was passed, stop here after reporting — don't offer setup guidance unless the user asks.

## 2. Guide activation (only if disabled)

Explain that this requires setting environment variables for the process that launches Claude Code (shell profile, `.env` loaded before launch, or the launcher's environment — not this plugin's settings), then restarting Claude Code so the MCP server relaunches with the new environment:

```bash
export MANTIS_SEARCH_ENABLED=true
```

Ask (or infer from context, e.g. project size mentioned earlier in the conversation) which backend fits, using **AskUserQuestion** if genuinely unclear:

- **`vectra`** (default) — pure JS, no extra install, fine for up to roughly 10,000 issues
- **`sqlite-vec`** — faster for larger instances, requires `npm install sqlite-vec better-sqlite3` in addition to setting `MANTIS_SEARCH_BACKEND=sqlite-vec`

Mention the other optional variables only if the user needs to change a default: `MANTIS_SEARCH_DIR` (index location), `MANTIS_SEARCH_MODEL` (embedding model), `MANTIS_SEARCH_THREADS` (indexing threads, default `1`; `4` is a good value on a machine with 4 or more cores and roughly halves a full rebuild). Cache and index live in a subdirectory per MantisBT instance and API key, also under an explicit `MANTIS_SEARCH_DIR`.

Note that the embedding model (~80 MB) downloads once on first use and everything then runs fully offline — no external API calls, no API key.

After the user confirms they've set the variable(s) and restarted, re-run `get_metadata()` to confirm the `search_index` block now appears, then continue with section 3.

## 3. Status & rebuild

Report what the `search_index` block of `get_metadata()` contains (indexed count vs. total, last sync). Issues are indexed incrementally on every server start, so the index is normally current without any action. An incremental sync over all projects also drops issues that were deleted in MantisBT or are no longer visible to the account; `rebuild_search_index` reports them as `removed`.

If `indexed` is far below `total` right after an MCP server update or an API key change, the index is most likely being rebuilt in the background — the server does that once when the embedding model or token limit changed, and once per new instance/API-key subdirectory. On ~7,700 issues this takes about 6 minutes with the default of 1 thread. Until it finishes, `search_issues` only finds the issues indexed so far. Explain this and suggest checking again later instead of offering a full rebuild. If old index files still sit directly in `MANTIS_CACHE_DIR` or `MANTIS_SEARCH_DIR` (from server versions before 1.18.2), they are no longer read and can be deleted.

Only offer a full rebuild (`rebuild_search_index(full: true)`) if the user asks for one or the status looks clearly stale/inconsistent — confirm with **AskUserQuestion** first, since a full rebuild re-embeds every issue and can take a while on larger instances. A plain `rebuild_search_index()` (incremental) is safe to run without confirmation.

## Notes

- Never suggest editing this plugin's `userConfig` (MantisBT URL/API key) for this — semantic search config is unrelated and lives in the MCP server's own environment.
- If `sqlite-vec` was selected but `rebuild_search_index` or `search_issues` errors on a missing native module, remind the user to run `npm install sqlite-vec better-sqlite3` and restart.
