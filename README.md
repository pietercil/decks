# Decks

Presentaties en handleidingen, gehost via GitHub Pages.

| Deck | Map | Inhoud |
|---|---|---|
| Skills for Real Engineers | [`mattpocock-skills/`](mattpocock-skills/) | De agent skills van Matt Pocock: 10 slides overzicht (±10 min) en een naslag met elke skill. Nederlands en Engels |
| Een gereedschapskist voor je agent | [`agent-plugins/`](agent-plugins/) | Agent plugins en marketplaces, uitgelegd met een werkplaats als beeld (plugin = gereedschapskist voor één domein, marketplace = het rek): 9 slides eerste kennismaking (±10 min) en een naslag. Nederlands en Engels |
| Het schip van Theseus | [`ship-of-theseus/`](ship-of-theseus/) | De plugin ship-of-theseus, die documentatie waar houdt terwijl de code verandert (Living Docs, Doc Drift, `distill`, `check`, Stop-hook): 10 slides (±10 min) en een naslag. Nog niet beproefd in een echt project; het voorbeeld is verzonnen. Nederlands en Engels |
| Git voor iedereen | [`git-for-everyone/`](git-for-everyone/) | Git als tijdmachine voor je bestanden, ook zonder code (commit, geschiedenis, branch, pull request, remote), met Claude Code die de commando’s uitvoert. 10 slides (±10 min) waarvan vier interactief met een gesimuleerde repo, en een naslag met spiekbrief. Voorbeeld naar keuze (infra of beleidsdocument) en platform naar keuze (Azure DevOps of GitHub). Nederlands en Engels |
| Waar draait welke migratie? | [`migration-relay/`](migration-relay/) | Eén model, drie migratieprojecten (Development, Test, Production), uitgelegd als drie logboeken: welke databasemigratie je zelf schrijft, welke CI afleidt, welke een mens bevestigt, en welke vijf poorten dat afdwingen. 10 slides (±10 min) waarvan drie interactief (een wijziging volgen, een pipeline-simulator met foutinjectie, een quiz), en een naslag met reviewchecklist. Voorbeeld naar keuze (schemawijziging of datawijziging). Nog niet beproefd in een bepaald project; de voorbeelden zijn verzonnen. Daarnaast een downloadbaar afsprakendocument (`migration-relay.nl.md` / `.en.md`, ook als instructie voor een AI-agent te gebruiken), met een knop op de afsluiting en in de naslag; werk het bij als de inhoud van het deck verandert. Nederlands en Engels |

## Lokaal bekijken

Geen build, geen dependencies. Lettertypes komen van Google Fonts; zonder internet valt het deck terug op systeemfonts.

```bash
python3 -m http.server 8000
# open http://localhost:8000/mattpocock-skills/
```

Serveer de root van de repo, niet de map van een deck: stijl en engine staan in `_shared/`.

## Presenteren

Alle opties staan in het **☰-menu** rechtsboven (of druk op **?**), en ook op de laatste slide.

| Toets | Actie |
|---|---|
| → / spatie / PageDown | volgende stap (eerst de blokken van de slide, dan de volgende slide) |
| ← / PageUp | vorige stap |
| Home / End | eerste / laatste slide |
| **?** | menu |
| **P** | presenter view: notes per klikstap, timer met budget, volgende slide |
| **H** | handout-modus: alles meteen zichtbaar |
| **O** | overzicht van alle slides |
| **T** | licht / donker |
| **B** of **.** | zwart scherm |
| **F** | volledig scherm |
| **L** | taal wisselen (NL / EN) |
| **S** | voorbeeld wisselen, in een deck met scenario’s (`agent-plugins/` en `ship-of-theseus/`: slide 6; `git-for-everyone/`: slides 4 t/m 7 en 9; `migration-relay/`: slide 5 en de naslag) |
| **G** | platform wisselen (Azure DevOps / GitHub), in een deck met platformen (`git-for-everyone/`) |
| Esc | menu / kaart / overzicht / zwart scherm sluiten |

Klik op een `/skill` om zijn kaart te openen, en op een gestippeld onderlijnd begrip voor zijn uitleg (alle begrippen staan ook op de slides *Begrippen* in de naslag). Op tablet en telefoon: swipen om te navigeren.

**Handout-modus** wordt onthouden in de browser; een geel label **Handout ✕** linksboven toont dat hij aanstaat (klik om uit te zetten).
De presenter view openen zet hem in alle vensters uit.

**PDF** opent een printvenster: kies *Opslaan als PDF*. *PDF: slides* geeft één liggende pagina per slide,
*PDF: met notities* een staande pagina met de speaker notes onder elke slide. Beide altijd in het lichte thema.
Een slide met scenario’s staat er één keer per scenario in (6a, 6b).

### URL-opties

Elke optie uit het menu werkt ook als link:

- `?lang=en` / `?lang=nl`: start in die taal (anders de laatst gekozen taal, dan de taal van de browser). De gekozen taal geldt voor de hele site: de index en elk deck delen ze.
- `?all`: handout-modus (wint van wat de browser onthouden heeft)
- `?theme=dark`: start in het donkere thema
- `?scenario=it`: start met dat voorbeeld, in een deck met scenario’s (anders het laatst gekozen, dan het eerste)
- `?platform=github` / `?platform=azure`: start voor dat platform, in een deck met platformen (anders het laatst gekozen, dan het eerste)
- `#7` of `#build`: open op slide 7, of op de slide met die id
- `?print` / `?print&notes`: de twee PDF-varianten
- `?presenter`: de presenter view
- `?debug`: toont ontbrekende vertalingen in de console

### Speaker notes

In `n.<slide-id>` in `i18n/nl.js`. `[→]` markeert waar een klik het volgende blok toont: de presenter view markeert de alinea
van de huidige stap. Houd het aantal `[→]` gelijk aan het aantal klikstappen op de slide.
Een slide met `perScenario: true` heeft notes per scenario: `n.<slide-id>.<scenario>`.

## Structuur

| Wat | Waar |
|---|---|
| Stijl (Pietercil-branding), engine, helpers, logo | `_shared/` |
| Slideteksten en speaker notes (`n.<slide-id>`) | `<deck>/i18n/nl.js`, `<deck>/i18n/en.js` (zelfde sleutels) |
| Slide-opbouw en tijdsbudget per hoofdstuk | `<deck>/js/slides.js` |
| Skills: fase, wie start hem, wat roept hij aan | `mattpocock-skills/js/skills.js` |
| Begrippen: skills en bronlink | `DECK.terms` in `mattpocock-skills/js/skills.js` of `agent-plugins/js/terms.js`; tekst in `term.<id>.*`, en `[[id]]` of `[[id\|label]]` in eender welke tekst maakt er een klikbaar begrip van |
| Scenario’s: één slide in meerdere versies | `DECK.scenarios` (het eerste is de standaard) en `perScenario: true` op de slide; de slide leest `DECK.scenario()` |

Een taal toevoegen: maak `i18n/fr.js` met dezelfde sleutels en laad het in `index.html`. De taalknoppen verschijnen dan vanzelf.
Pas na een wijziging het `?v=`-nummer op de script- en stylesheet-tags aan, zodat browsers geen oude kopie tonen.

## Bronnen

De inhoud van `mattpocock-skills/` volgt [mattpocock/skills](https://github.com/mattpocock/skills) **v1.3.1**
(README, `ask-matt` en elke `SKILL.md` uit `engineering/` en `productivity/`). De repo verandert vaak: controleer vóór je presenteert.

De inhoud van `agent-plugins/` is op 26 oktober 2026 gecontroleerd tegen de documentatie van Anthropic over
[plugins](https://code.claude.com/docs/en/plugins), [plugins in de Claude-app en Cowork](https://claude.com/docs/plugins/overview),
[beheer voor organisaties](https://claude.com/docs/plugins/admin), [een marketplace hosten](https://code.claude.com/docs/en/plugins/host-marketplace) en [managed settings](https://code.claude.com/docs/en/plugins/org).
De voorbeelden op slide 6 en in de naslag (plugins `vergaderingen` en `incidenten`, marketplace `ons-rek`) zijn verzonnen.

De inhoud van `migration-relay/` is op 7 december 2026 gecontroleerd tegen de documentatie van [EF Core over migraties](https://learn.microsoft.com/en-us/ef/core/managing-schemas/migrations/) (de commando’s `has-pending-model-changes` en `migrations script --idempotent` in de naslag) en leunt op Martin Fowlers artikelen over [evolutionary database design](https://martinfowler.com/articles/evodb.html), [branching patterns](https://martinfowler.com/articles/branching-patterns.html) en de [deployment pipeline](https://martinfowler.com/bliki/DeploymentPipeline.html). Het is een concept, geen product: de voorbeelden (tabel `orders`, migratie `add_order_channel`) zijn verzonnen.
