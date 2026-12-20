# mantisbt-claude-plugin

@../DEVELOPMENT.md

## Tech-Stack

Claude-Code-Plugin aus reinem Markdown und JSON, ohne Build-Schritt. Der MCP-Server `@dpesch/mantisbt-mcp-server` ist in `package.json` und `package-lock.json` gepinnt; Claude Code installiert ihn beim Installieren des Plugins, `.mcp.json` startet ihn per `node` aus `node_modules`.

## Mantis

Mantis-Projekt: **11com7-mantisbt-claude-plugin** (ID 66). Tickets mit `/mantis` abrufen, mit `/mantis-ticket-anlegen` anlegen; Commits zu einem Ticket tragen `[NNNN]`.

## Wichtige Befehle

```bash
claude plugin validate .          # Manifest und Struktur prüfen
claude plugin validate . --strict # vor jedem Release
npm ci --ignore-scripts           # MCP-Server lokal installieren (für --plugin-dir)
claude --plugin-dir .             # Plugin lokal testen
```

Nach jedem `Edit`/`Write` an Plugin-Dateien (`.claude-plugin/`, `agents/`, `skills/`, `hooks/`, `.mcp.json`, `package*.json`) prüft `.claude/hooks/check-plugin.mjs`, ob MCP-Tool-Namen ohne Plugin-Präfix (`mcp__mantisbt__…`) in Agents oder Skills stehen und ob `claude plugin validate . --strict` durchläuft. Meldet der Hook etwas, vor dem Weiterarbeiten beheben.
