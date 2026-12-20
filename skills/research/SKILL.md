---
description: Research MantisBT issues, bugs, and project history. Use this skill when the user asks about issues, bug reports, tickets, or needs context from the MantisBT bug tracker — for example "what's the status of issue 1234", "find open P1 bugs in project X", or "summarize recent activity on this ticket".
---

Use the MantisBT MCP tools to research the requested information:

- `get_issue` — fetch a single issue by `id`, or several by `ids` (1–50) in one batch call instead of looping single calls
- `get_issue` with `select: "notes"` — read comments and notes on an issue
- `get_issue` with `select: "attachments"` — list attachments (each with a `download_url`)
- `list_issues` — list issues with filters (project, status, priority, assignee, dates, etc.); with `group_by` (`"status"`, `"handler"`, `"priority"`, `"category"`) it returns counts per group instead of issues
- `search_issues` — full-text or semantic search across issues
- `get_project` with `include: ["versions", "categories", "users"]` — project metadata in one call; `member_query` finds project members
- `get_current_user` — confirm authentication

## Prefer MCP resources over tool calls where available

Some data is exposed as MCP resources and can be read without a tool call: `mantis://me` (your profile), `mantis://projects` (cached project list), `mantis://projects/{id}` (a single project), `mantis://enums` (valid severity/priority/status/resolution/reproducibility values). Use these first if the server exposes them; fall back to the equivalent tool (`get_current_user`, `list_projects`, `get_issue_schema`) otherwise.

## Reduce response size with field projection

`get_issue`, `list_issues`, and `search_issues` accept a `select` parameter — a comma-separated list of fields to return (e.g. `"id,summary,status,priority,handler"`). Use it whenever you don't need the full issue payload; this matters most for large tickets with long histories. Discover valid field names with `get_issue_schema`. `select` also applies to a batch call with `issue_ids`. Pass issue IDs as `issue_id` (one issue) or `issue_ids` (several) — the older names `id` and `ids` are deprecated and go away in server version 2.0.0.

## Semantic search vs. a complete listing

`search_issues` returns the top-N most relevant matches — it is a relevance ranking, not a full scan, and needs a search index. Within this plugin, semantic search is usually off (see `/mantisbt:setup`), so expect `search_issues` to fail. Keep two things in mind:

- Never treat `search_issues` results as a total count or frequency statistic — they are examples, not a census. For "how many" or "most common" questions, use `list_issues` with `group_by`; for "all issues matching X", use `list_issues` with filters and pagination (increase `page` while the result count equals `page_size`). If a response says `"truncated": true`, the server's scan limit ended the search early — say so instead of presenting the result as complete.
- If `search_issues` fails because the index is empty or unavailable, fall back transparently to `list_issues` with a `select` projection and filter the results yourself — don't ask the user to configure anything.

## Links

Issue and note responses include a `view_url` field with the ready-to-use link — use it directly instead of constructing a URL from a base path and ID.

## Delegate large research to the `mantis-researcher` agent

For token-intensive work — fetching more than a handful of issues by ID, cross-project searches, full paginated listings, or `get_metadata(detail: "full")` — spawn the `mantis-researcher` agent instead of doing it inline. It keeps large API responses out of the main conversation and returns a structured summary.

Do not create, update, or delete any data unless the user explicitly asks. This skill is read-only by default.
