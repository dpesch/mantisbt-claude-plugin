# MantisBT-Plugin für Claude Code

*[English version](README.md)*

Ein [Claude Code](https://claude.com/product/claude-code)-Plugin, das den [MantisBT-MCP-Server](https://github.com/dpesch/mantisbt-mcp-server) in Claude Code integriert – damit lassen sich MantisBT-Tickets direkt aus einer Claude-Code-Sitzung recherchieren, anlegen und verwalten.

## Inhalt

- **MCP-Server** – startet `@dpesch/mantisbt-mcp-server` in einer fest gepinnten Version (Claude Code installiert ihn aus dem Lockfile des Plugins) und verbindet sich mit der REST-API deiner MantisBT-Instanz
- **Skills**
  - `/mantisbt:research` – Recherche zu Issues, Bugs und Projekt-Historie (nur lesend)
  - `/mantisbt:create` – geführtes Anlegen eines neuen Tickets (Bug, Feature, Task)
  - `/mantisbt:sync` – Status des MantisBT-Metadaten-Caches prüfen oder aktualisieren
  - `/mantisbt:setup` – geführte Einrichtung, Status-Check und Troubleshooting für die optionale semantische Suche
- **Agent**
  - `mantis-researcher` – ein read-only Sub-Agent für token-intensive Recherchen (Bulk-Abfragen, projektübergreifende Suchen, große Ergebnismengen), isoliert vom Hauptkontext

## Voraussetzungen

- Eine MantisBT-Instanz mit aktivierter REST-API
- Ein MantisBT-API-Token (**MantisBT → Profile → API Tokens**)
- Node.js 22 oder neuer mit `npm` auf dem Rechner, auf dem Claude Code läuft (Claude Code installiert damit den MCP-Server beim Installieren oder Aktualisieren des Plugins, etwa 160 MB Download; `node` startet ihn; ältere Versionen sind End-of-Life und werden vom MCP-Server nicht mehr getestet)

## Installation

Dieses Repository ist selbst ein Plugin-Marketplace (`11com7-plugins`). In Claude Code hinzufügen und das Plugin daraus installieren:

```
/plugin marketplace add dpesch/mantisbt-claude-plugin
/plugin install mantisbt@11com7-plugins
```

Bei der ersten Nutzung fragt Claude Code zwei Einstellungen ab (`userConfig`):

| Einstellung | Beschreibung |
|---|---|
| **MantisBT API URL** | Basis-URL deiner MantisBT-REST-API, z.B. `https://bugs.example.com/api/rest` |
| **API Key** | Dein MantisBT-API-Token (wird sicher gespeichert, nie im Klartext angezeigt) |

Das Plugin läuft in Claude Code und Cowork, nicht im normalen Chat auf claude.ai: Sein MCP-Server läuft lokal auf deinem Rechner. Das gilt auch, wenn du es auf claude.ai aus dem Plugin-Verzeichnis installierst – nutze es dann in einer Claude-Code-Sitzung.

### Plugin installiert, aber keine MantisBT-Tools?

Bis Version 1.18.2 war das Plugin nach der Installation ausgeschaltet. Erscheinen die `/mantisbt:…`-Skills nicht, schalte es in einer Claude-Code-Sitzung unter `/plugin` → **Installed** ein oder in der Shell:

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

## Optional: lokale semantische Suche

Der zugrunde liegende MCP-Server kann optional einen lokalen, offline laufenden semantischen Such-Index über deine MantisBT-Tickets aufbauen, damit `/mantisbt:research` Anfragen in natürlicher Sprache beantworten kann (z.B. »Login schlägt nach Passwort-Reset fehl«) statt sich auf exakte Stichwort-Treffer zu verlassen. Das Embedding-Modell (~80 MB) wird bei der ersten Nutzung einmalig heruntergeladen und läuft danach vollständig offline – ohne externe API-Aufrufe.

Standardmäßig ist die Funktion deaktiviert. Zum Aktivieren müssen folgende Umgebungsvariablen für den Prozess gesetzt werden, der Claude Code startet (sie sind nicht Teil der `userConfig` dieses Plugins, da sie den MCP-Server selbst konfigurieren):

| Variable | Standard | Funktion |
|---|---|---|
| `MANTIS_SEARCH_ENABLED` | `false` | Auf `true` setzen, um semantische Suche zu aktivieren |
| `MANTIS_SEARCH_BACKEND` | `vectra` | `vectra` (reines JS, keine zusätzliche Installation) oder `sqlite-vec` (schneller ab 10.000+ Tickets, erfordert `npm install sqlite-vec better-sqlite3`) |
| `MANTIS_SEARCH_DIR` | `{MANTIS_CACHE_DIR}/<instanz>/search` | Basisverzeichnis des Such-Index; auch ein explizit gesetzter Pfad erhält ein Unterverzeichnis pro MantisBT-Instanz und API-Key |
| `MANTIS_SEARCH_MODEL` | `Xenova/paraphrase-multilingual-MiniLM-L12-v2` | Name des Embedding-Modells |
| `MANTIS_SEARCH_THREADS` | `1` | Anzahl ONNX-Threads bei der Indexierung; auf Rechnern mit 4 oder mehr Kernen ist `4` ein guter Wert |

Details siehe [README des MantisBT-MCP-Servers](https://codeberg.org/dpesch/mantisbt-mcp-server), oder einfach `/mantisbt:setup` ausführen – der Skill prüft, ob die semantische Suche aktiv ist, und führt bei Bedarf durch die Aktivierung.

## Optional: angebotene Tools einschränken

Seit v1.15.0 kann der MCP-Server weniger Tools anbieten – das hält den Kontext des Modells kürzer und kann destruktive Operationen ausschließen. Wie die Such-Variablen sind das Umgebungsvariablen für den Prozess, der Claude Code startet, nicht Teil der `userConfig` des Plugins:

| Variable | Standard | Funktion |
|---|---|---|
| `MANTIS_TOOLSETS` | alle Gruppen | Kommagetrennte Liste der angebotenen Tool-Gruppen: `issues`, `notes`, `links`, `files`, `projects`, `versions`, `meta`, `search` |
| `MANTIS_DISABLE_DESTRUCTIVE` | `false` | Auf `true` setzen, um alle Lösch-Tools auszublenden (`delete_issue`, `delete_note`, `delete_version`, `remove_relationship`, `remove_monitor`) |

`MANTIS_DISABLE_DESTRUCTIVE=true` ist mit allen Skills dieses Plugins unproblematisch, denn keiner davon löscht etwas. Wer `MANTIS_TOOLSETS` setzt, sollte mindestens `issues,projects,meta` behalten – darauf bauen die Skills und der Agent `mantis-researcher` auf; `links` ergänzen für Tag-Abfragen, `search` für die semantische Suche. Ausgeblendete Tools antworten mit »Tool … not found«. Die vollständige Zuordnung von Gruppen zu Tools steht im [README des MantisBT-MCP-Servers](https://codeberg.org/dpesch/mantisbt-mcp-server#limit-the-offered-tools).

## Verwendung

```
/mantisbt:research wie ist der Status von Ticket 1234?
/mantisbt:create lege einen Bug an: Login schlägt nach Passwort-Reset fehl
/mantisbt:sync --info
/mantisbt:setup
```

Du kannst dein Anliegen auch einfach in natürlicher Sprache formulieren (»zeig offene P1-Bugs in Projekt X«, »lege einen Feature-Wunsch für Dark Mode an«) – der passende Skill wird anhand des Kontexts automatisch ausgelöst.

## Versionierung

Die Plugin-Version (`.claude-plugin/plugin.json`) folgt der in `package.json` gepinnten Version des MantisBT-MCP-Servers – Plugin v1.18.2 bringt MCP-Server v1.18.2 mit. Releases, die den Pin nicht ändern, tragen stattdessen ein Build-Metadaten-Suffix (z.B. `1.18.2+ci.1`). Die vollständigen Regeln und der Release-Prozess sind in [DEVELOPMENT.md](DEVELOPMENT.md#versioning) beschrieben (auf Englisch).

## Datenschutz

Dieses Plugin hat kein eigenes Backend – siehe [PRIVACY.md](PRIVACY.md) (Englisch) für Details, welche Daten es verarbeitet und wie.

## Lizenz

[MIT](LICENSE) © Dominik Pesch
