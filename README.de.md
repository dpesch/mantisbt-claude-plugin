<img src=".claude-plugin/icon.png" alt="Logo des MantisBT-Plugins" width="120" align="right">

# MantisBT-Plugin für Claude Code

*[English version](README.md)*

Ein [Claude Code](https://claude.com/product/claude-code)-Plugin, das den [MantisBT-MCP-Server](https://github.com/dpesch/mantisbt-mcp-server) in Claude Code integriert – damit lassen sich MantisBT-Tickets direkt aus einer Claude-Code-Sitzung recherchieren, anlegen und verwalten.

## Inhalt

- **MCP-Server** – startet `@dpesch/mantisbt-mcp-server`, der als einzelne Datei im Plugin enthalten ist (`server/bundle.mjs`, unverändert aus dem npm-Paket), und verbindet sich mit der REST-API deiner MantisBT-Instanz
- **Skills**
  - `/mantisbt:research` – Recherche zu Issues, Bugs und Projekt-Historie (nur lesend)
  - `/mantisbt:create` – geführtes Anlegen eines neuen Tickets (Bug, Feature, Task)
  - `/mantisbt:sync` – Status des MantisBT-Metadaten-Caches prüfen oder aktualisieren
  - `/mantisbt:setup` – hilft, wenn die MantisBT-Tools fehlen oder keine Verbindung bekommen, und erklärt die semantische Suche samt Wechsel zum eigenständigen MCP-Server
- **Agent**
  - `mantis-researcher` – ein read-only Sub-Agent für token-intensive Recherchen (Bulk-Abfragen, projektübergreifende Suchen, große Ergebnismengen), isoliert vom Hauptkontext

## Voraussetzungen

- Eine MantisBT-Instanz mit aktivierter REST-API
- Ein MantisBT-API-Token (**MantisBT → Profile → API Tokens**)
- Node.js 22 oder neuer auf dem Rechner, auf dem Claude Code läuft (`npm` ist nicht nötig, und der Start des MCP-Servers lädt nichts herunter; ältere Node.js-Versionen sind End-of-Life und werden vom MCP-Server nicht mehr getestet)

## Installation

Dieses Repository ist selbst ein Plugin-Marketplace (`11com7-plugins`). In Claude Code hinzufügen und das Plugin daraus installieren:

```
/plugin marketplace add dpesch/mantisbt-claude-plugin
/plugin install mantisbt@11com7-plugins
```

Das Plugin braucht zwei Einstellungen (`userConfig`). `/plugin install` öffnet dafür in einer Claude-Code-Sitzung einen Dialog:

| Einstellung | Beschreibung |
|---|---|
| **MantisBT API URL** | Basis-URL deiner MantisBT-REST-API, z.B. `https://bugs.example.com/api/rest` |
| **API Key** | Dein MantisBT-API-Token (wird sicher gespeichert, nie im Klartext angezeigt) |

Ist kein Dialog erschienen – etwa weil du das Plugin in der Shell mit `claude plugin install` installiert hast, das nie nachfragt –, öffne ihn in einer Sitzung selbst und starte Claude Code danach neu:

```
/plugin configure mantisbt@11com7-plugins
```

Das Plugin läuft in Claude Code und Cowork, nicht im normalen Chat auf claude.ai: Sein MCP-Server läuft lokal auf deinem Rechner. Das gilt auch, wenn du es auf claude.ai aus dem Plugin-Verzeichnis installierst – nutze es dann in einer Claude-Code-Sitzung.

### Plugin installiert, aber keine MantisBT-Tools?

**Die `/mantisbt:…`-Skills erscheinen, aber die MantisBT-Tools fehlen:** Wahrscheinlich ist die URL oder der API-Key nicht gesetzt. Claude Code lässt den MCP-Server dann ohne Fehlermeldung weg. `claude plugin configure mantisbt@11com7-plugins` in der Shell zeigt, welche Einstellungen fehlen, `/plugin configure mantisbt@11com7-plugins` in einer Sitzung setzt sie. Hast du das Plugin auf anderem Weg installiert, nimm den Namen, den `claude plugin list` anzeigt.

**Auch die Skills fehlen:** Wahrscheinlich ist das Plugin ausgeschaltet. Bis Version 1.18.2 war das Plugin nach der Installation ausgeschaltet. Schalte es in einer Claude-Code-Sitzung unter `/plugin` → **Installed** ein oder in der Shell:

```
claude plugin enable mantisbt@synced           # aus dem Plugin-Verzeichnis auf claude.ai installiert
claude plugin enable mantisbt@11com7-plugins   # über /plugin marketplace add installiert
```

Danach eine neue Sitzung starten.

### MantisBT ohne URL-Rewriting

Ist auf dem MantisBT-Server kein URL-Rewriting aktiv (Apache ohne `mod_rewrite`, IIS ohne URL-Rewrite-Modul), ist die REST-API nur über den Front-Controller `index.php` erreichbar. In diesem Fall die URL genau so eintragen, wie sie auch im Browser funktioniert:

```
https://bugs.example.com/api/rest/index.php
```

Der MCP-Server erkennt die `index.php`-Endung und leitet alle Anfragen darüber – weitere Konfiguration ist nicht nötig. Alternativ lässt sich `MANTIS_USE_INDEX_PHP=true` in der Umgebung setzen, die Claude Code startet; eine explizit gesetzte Variable hat immer Vorrang vor der Erkennung anhand der URL.

## Semantische Suche: mit dem eigenständigen MCP-Server

Das Plugin startet den [MantisBT-MCP-Server](https://codeberg.org/dpesch/mantisbt-mcp-server) ohne seine optionale semantische Suche. Sie versteht, was eine Anfrage meint, statt nur Wörter zu vergleichen (»Login schlägt nach Passwort-Reset fehl« findet auch Tickets zu Sonderfällen der Anmeldung). Sie läuft mit einem lokalen Embedding-Modell vollständig offline und braucht keinen API-Key. Dafür braucht sie aber das Paket `@huggingface/transformers`, das ONNX Runtime mitbringt. Dieses Paket ist in der mitgelieferten Serverdatei nicht enthalten. Ohne semantische Suche sucht `/mantisbt:research` stattdessen mit den Filtern von `list_issues`.

Wer die semantische Suche nutzen will, setzt den MCP-Server statt des Plugins direkt ein. Es ist derselbe Server mit allen Tools dieses Plugins, dazu semantische Suche, ein HTTP-Modus mit eigenen API-Keys pro Person und ein Docker-Image. Die Konfiguration mit `@huggingface/transformers` und `MANTIS_SEARCH_ENABLED=true` steht im [README des Servers](https://codeberg.org/dpesch/mantisbt-mcp-server#semantic-search-optional). Danach das Plugin ausschalten (`/plugin` → **Installed**), damit nicht zwei MantisBT-Server nebeneinander laufen. `/mantisbt:setup` führt durch den Wechsel.

## Optional: angebotene Tools einschränken

Seit v1.15.0 kann der MCP-Server weniger Tools anbieten – das hält den Kontext des Modells kürzer und kann destruktive Operationen ausschließen. Das sind Umgebungsvariablen für den Prozess, der Claude Code startet, nicht Teil der `userConfig` des Plugins:

| Variable | Standard | Funktion |
|---|---|---|
| `MANTIS_TOOLSETS` | alle Gruppen | Kommagetrennte Liste der angebotenen Tool-Gruppen: `issues`, `notes`, `links`, `files`, `projects`, `versions`, `meta`, `search` |
| `MANTIS_DISABLE_DESTRUCTIVE` | `false` | Auf `true` setzen, um alle Lösch-Tools auszublenden (`delete_issue`, `delete_note`, `delete_file`, `delete_version`, `remove_relationship`, `remove_monitor`, `remove_project_items`) |

`MANTIS_DISABLE_DESTRUCTIVE=true` ist mit allen Skills dieses Plugins unproblematisch, denn keiner davon löscht etwas. Wer `MANTIS_TOOLSETS` setzt, sollte mindestens `issues,projects,meta` behalten – darauf bauen die Skills und der Agent `mantis-researcher` auf; `links` ergänzen für Tag-Abfragen. Ausgeblendete Tools antworten mit »Tool … not found«. Die vollständige Zuordnung von Gruppen zu Tools steht im [README des MantisBT-MCP-Servers](https://codeberg.org/dpesch/mantisbt-mcp-server#limit-the-offered-tools).

## Verwendung

```
/mantisbt:research wie ist der Status von Ticket 1234?
/mantisbt:create lege einen Bug an: Login schlägt nach Passwort-Reset fehl
/mantisbt:sync --info
/mantisbt:setup
```

Du kannst dein Anliegen auch einfach in natürlicher Sprache formulieren (»zeig offene P1-Bugs in Projekt X«, »lege einen Feature-Wunsch für Dark Mode an«) – der passende Skill wird anhand des Kontexts automatisch ausgelöst.

## Versionierung

Die Plugin-Version (`.claude-plugin/plugin.json`) folgt der Version des enthaltenen MantisBT-MCP-Servers (`server/build-info.json`) – Plugin v1.18.2 bringt MCP-Server v1.18.2 mit. Releases, die die Serverversion nicht ändern, tragen stattdessen ein Build-Metadaten-Suffix (z.B. `1.18.2+ci.1`). Die vollständigen Regeln und der Release-Prozess sind in [DEVELOPMENT.md](DEVELOPMENT.md#versioning) beschrieben (auf Englisch).

## Datenschutz

Dieses Plugin hat kein eigenes Backend – siehe [PRIVACY.md](PRIVACY.md) (Englisch) für Details, welche Daten es verarbeitet und wie.

## Lizenz

[MIT](LICENSE) © Dominik Pesch
