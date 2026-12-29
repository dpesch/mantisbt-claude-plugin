# mantisbt-claude-plugin

@../DEVELOPMENT.md

## Tech-Stack

Claude-Code-Plugin aus Markdown und JSON, ohne Build-Schritt. Der MCP-Server `@dpesch/mantisbt-mcp-server` liegt als gebündelte Datei in `server/` und startet per `node` aus `.mcp.json`. Seine Version steht in `server/build-info.json`. Die Dateien in `server/` stammen unverändert aus dem npm-Paket: nie von Hand bearbeiten, nur über den `/release`-Skill austauschen.

## Mantis

Mantis-Projekt: **11com7-mantisbt-claude-plugin** (ID 66). Tickets mit `/mantis` abrufen, mit `/mantis-ticket-anlegen` anlegen; Commits zu einem Ticket tragen `[NNNN]`.

## Wichtige Befehle

```bash
claude plugin validate .          # Manifest und Struktur prüfen
claude plugin validate . --strict # vor jedem Release
claude --plugin-dir .             # Plugin lokal testen
```

Nach jedem `Edit`/`Write` an Plugin-Dateien (`.claude-plugin/`, `agents/`, `skills/`, `hooks/`, `server/`, `.mcp.json`) prüft `.claude/hooks/check-plugin.mjs`, ob MCP-Tool-Namen ohne Plugin-Präfix (`mcp__mantisbt__…`) in Agents oder Skills stehen und ob `claude plugin validate . --strict` durchläuft. Meldet der Hook etwas, vor dem Weiterarbeiten beheben.
