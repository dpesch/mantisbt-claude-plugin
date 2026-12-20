# mantisbt-claude-plugin

@../DEVELOPMENT.md

## Tech-Stack

Claude-Code-Plugin aus reinem Markdown und JSON, ohne Build-Schritt. Der MCP-Server `@dpesch/mantisbt-mcp-server` wird per `npx` mit fester Version aus `.mcp.json` gestartet.

## Mantis

Mantis-Projekt: **11com7-mantisbt-claude-plugin** (ID 66). Tickets mit `/mantis` abrufen, mit `/mantis-ticket-anlegen` anlegen; Commits zu einem Ticket tragen `[NNNN]`.

## Wichtige Befehle

```bash
claude plugin validate .          # Manifest und Struktur prüfen
claude plugin validate . --strict # vor jedem Release
claude --plugin-dir .             # Plugin lokal testen
```
