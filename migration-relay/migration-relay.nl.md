# Waar draait welke migratie? De afspraken

> Een uitgangspunt om aan te passen. Niet beproefd in een bepaald project; de voorbeelden (tabel `orders`, migratie `add_order_channel`) zijn verzonnen. Pas het aan je tooling en je team aan.
>
> Dit bestand hoort bij het deck *Waar draait welke migratie?* en is bedoeld voor een team dat de werkwijze wil invoeren, en voor een AI-agent die je er instructies mee geeft (bijvoorbeeld als fragment in `AGENTS.md` of `CLAUDE.md`). De regels staan in de gebiedende wijs.

## 1. Het principe

- Je datamodel is **één ding**. Elke database bewaart een eigen logboek van wat ermee gebeurd is: een eigen **migratieproject**.
- Er zijn drie migratieprojecten: **Development**, **Test** en **Production**. Elk heeft zijn eigen snapshot en nummering.
- Schrijf elke wijziging **één keer**. De Development-migratie is de bron. CI leidt Test af. Production wordt voorgesteld en door een mens bevestigd.
- Het **schema** volgt het model naar elke omgeving. **Data** volgt de omgeving.

| Project | Doel | Bevat | Bevat nooit |
|---|---|---|---|
| Development | Om uit te proberen. Mag stuk. | Schema en proefdata die je daar nodig hebt. | Niets dat naar productie moet: dit logboek reist niet mee. |
| Test | Om te valideren. Mag opnieuw opgebouwd worden. | Schema en testdata. | Echte klantdata. |
| Production | Voor de echte data. Mag niet fout. | Schema en echte datacorrecties. | Testdata of seed: die zou bij een release op echte data draaien. |

## 2. De branches

| Branch | Rol |
|---|---|
| `feature/x` | Eén wijziging. Takt af van `staging`. Hier maak en probeer je de Development-migratie, op de Development-database. |
| `combined/…` (integratiebranch) | Kortlevend. Voegt meerdere features samen en wordt naar Test gedeployed. **Vanuit de integratiebranch wordt nooit naar `staging` gemerged.** Ze wordt weggegooid. |
| `staging` | Alleen gevalideerde features. Altijd releasebaar. Heeft geen eigen database. Wordt vaak `develop` genoemd. |
| `master` | Wat in productie staat. Releases worden vanop `staging` voorbereid en gemerged naar `master`, met een tag per release. |
| `migrations/x` | Kortlevend. CI maakt ze aan voor PR 2. |

Regels:

- Maak een feature-branch vanaf `staging`.
- Merge een feature eerst naar de integratiebranch om ze met andere features te testen. Merge de feature **daarna zelf** naar `staging`, niet de integratiebranch.
- Niet elke branch raakt elke database: feature-branch naar Development, integratiebranch naar Test, `master` naar Production.

## 3. De route van een wijziging

1. **Feature-branch.** De developer maakt de wijziging en de Development-migratie en probeert die op de Development-database.
2. **Integratiebranch.** Gaat naar Test. CI genereert de Test-migratie en past ze toe. Bij een nieuwe samenstelling wordt Test opnieuw opgebouwd, bijvoorbeeld uit een kopie van productie plus de migraties van de gekozen features.
3. **PR 1: feature naar `staging`.** De poorten 2 en 3 draaien hier.
4. **PR 2: de migratie-PR.** Na de merge naar `staging` opent CI een tweede PR (`migrations/x` naar `staging`) met de Production-migratie, de opgeschoonde Development-migratie en het SQL-script. **Een mens valideert** (zie de checklist in sectie 6). Pas na goedkeuring wordt PR 2 gemerged.
5. **Release-PR: `staging` naar `master`.** De poorten 1 en 4 draaien hier. Na de merge krijgt `master` een tag.
6. **Release-pipeline.** Past de Production-migratie toe, na een goedgekeurde release-PR.

Wat CI **nooit** doet:

- Een Production-migratie genereren zonder PR waar een mens ze goedkeurt.
- Een Production-migratie toepassen buiten de release-pipeline.

## 4. De vijf poorten

Een poort is een geautomatiseerde controle die een wijziging moet doorstaan. Elke poort vangt **één soort fout**.

| Poort | Controleert | Draait op | Vangt | Lost op |
|---|---|---|---|---|
| 1. Ontbrekende Production-migratie | Of het model op `staging` gelijk is aan dat van het Production-project. | De release-PR en vlak voor de Production-deploy. | Een feature die gereleased wordt zonder Production-migratie. | De developer, via PR 2. |
| 2. Model tegenover snapshot | Of het model overeenkomt met de snapshot van het Development-project: levert een nieuwe migratie nog iets op? | PR 1. | Een modelwijziging zonder migratie, of een verouderde snapshot. | De developer van de feature. |
| 3. Migratie vanaf nul toepassen | Of alle migraties van het project op een lege wegwerpdatabase toepasbaar zijn. Voor Production op een kopie van het huidige productieschema. | PR 1 (Development), de Test-deploy (Test), PR 2 (Production). | Een migratie die niet uitvoert door volgorde, syntaxis of conflicten met de structuur. | De developer, op de PR waar het faalt. |
| 4. Schemavergelijking (optioneel) | Of het echte schema na het toepassen gelijk is tussen de projecten. Alleen schema, geen data. | De release-PR. | Handmatig aangepaste migraties of scripts die van het model afwijken. | Wie de migratie aanpaste. |
| 5. Production alleen via de pipeline | Of Production-migraties enkel vanuit de release-pipeline op `master` draaien, na een goedgekeurde release-PR. | De Production-deploy. Dwing het af met aparte referenties of een goedkeuringsstap die alleen de pipeline heeft. | Een Production-migratie die met de hand of vanaf een feature-branch wordt toegepast. | Niemand: de poging faalt. |

Poort 4 is een optioneel vangnet naast poort 1: poort 1 vergelijkt model en snapshot, poort 4 vergelijkt het resulterende schema in een echte database.

**Eén fout vangt geen enkele poort:** testdata of seed in de Production-migratie. Het script is geldig en het schema klopt. Dat ziet alleen de mens die PR 2 reviewt.

## 5. Datawijzigingen

- **Echte correctie** (bijvoorbeeld foutieve landcodes in klantgegevens): hoort in alle drie de projecten, zodat de omgevingen vergelijkbaar blijven. Production krijgt ze echt.
- **Referentiedata** die de applicatie nodig heeft (bijvoorbeeld een nieuwe landcode): echte data, dus in alle drie de projecten.
- **Testdata of seed** (bijvoorbeeld demoklanten): alleen Development en Test. **Nooit in Production.** Voor testdata is er dus geen Production-migratie; de reviewer van PR 2 bevestigt dat.
- **Id-tellers van de Test-database terugzetten** (zodat elke testrun met dezelfde beginstand start): alleen Test.
- **Een eigen debug-gebruiker** om lokaal iets na te gaan: alleen Development.

## 6. Reviewchecklist voor PR 2

Een mens valideert de Production-migratie. Dit kan niet geautomatiseerd. De Production-migratie is in PR 2 al door een tool gegenereerd; de reviewer beslist enkel of ze mag.

- [ ] Staat er geen testdata of seed in? Dat hoort in Development of Test, nooit in Production.
- [ ] Is de wijziging veilig op grote tabellen? Denk aan lockduur en aan standaardwaarden op kolommen met veel rijen.
- [ ] Is er een terugdraaipad, of een bewuste keuze zonder? Vaak is vooruit herstellen met een nieuwe migratie de betere weg. Kies dat bewust.
- [ ] Heb je het SQL-script gelezen? Beoordeel wat er echt gaat draaien, niet enkel de code die het genereert.

## 7. Invoeren in stappen

Je hoeft niets in één keer in te voeren.

1. **Eerst de poorten op de PR's.** Voer poort 2 en 3 in op PR 1 en laat de Test-migratie automatisch afleiden bij de deploy van de integratiebranch.
2. **Dan Production afschermen.** Laat Production-migraties enkel vanuit de release-pipeline draaien (poort 5) en voeg de release-poort toe (poort 1).
3. **Dan de tweede PR automatiseren.** Laat CI na elke merge naar `staging` een PR 2 openen met de Production-migratie, met menselijke validatie. Bewaar de checklist erbij.

## 8. In te vullen door jouw team

Spreek per stap af en schrijf het hier op:

- Wie onderhoudt poort 1 tot en met 5?
- Hoe vraag je een uitzondering aan, en wie keurt ze goed?
- Wie mag PR 2 valideren?
- Welke referenties heeft alleen de release-pipeline voor Production?
- Welke naamgeving gebruiken jullie voor de migratieprojecten, de integratiebranch en de tag?

## 9. Voorbeeld met EF Core

EF Core, een .NET-tool voor databasemigraties, is hier alleen een voorbeeld. Het concept hangt er niet aan vast.

| Concept | Commando | Opmerking |
|---|---|---|
| Model tegenover snapshot (poort 1 en 2) | `dotnet ef migrations has-pending-model-changes` | Faalt als het model afwijkt van de snapshot van het project. Beschikbaar sinds EF Core 8. |
| Migratie vanaf nul toepassen (poort 3) | `dotnet ef database update` | Tegen een lege wegwerpdatabase, in de map van het migratieproject. |
| SQL-script voor de review (PR 2) | `dotnet ef migrations script --idempotent -o artifacts/migrate.sql` | Een idempotent script past enkel toe wat nog ontbreekt. Niet elke databaseprovider ondersteunt dit. |
| Eén migratieproject per omgeving | een project of map per omgeving, met dezelfde verwijzing naar het model | Elk project heeft zijn eigen snapshot en nummering, dus zijn eigen logboek. |

## Bronnen

- [EF Core: migraties](https://learn.microsoft.com/en-us/ef/core/managing-schemas/migrations/)
- [Martin Fowler: Evolutionary Database Design](https://martinfowler.com/articles/evodb.html)
- [Martin Fowler: Patterns for managing source code branches](https://martinfowler.com/articles/branching-patterns.html)
- [Martin Fowler: Deployment pipeline](https://martinfowler.com/bliki/DeploymentPipeline.html)
- [Atlassian: Gitflow workflow](https://www.atlassian.com/git/tutorials/comparing-workflows/gitflow-workflow)
