# Which migration runs where? The agreements

> A starting point to adapt. Not tried in a specific project; the examples (table `orders`, migration `add_order_channel`) are invented. Adapt it to your tooling and your team.
>
> This file goes with the deck *Which migration runs where?* and is meant for a team that wants to adopt the way of working, and for an AI agent you give instructions to (for example as a fragment in `AGENTS.md` or `CLAUDE.md`). The rules are written as instructions.

## 1. The principle

- Your data model is **one thing**. Each database keeps its own logbook of what happened to it: its own **migration project**.
- There are three migration projects: **Development**, **Test** and **Production**. Each has its own snapshot and numbering.
- Write every change **once**. The Development migration is the source. CI derives Test. Production is proposed and confirmed by a human.
- The **schema** follows the model to every environment. **Data** follows the environment.

| Project | Purpose | Contains | Never contains |
|---|---|---|---|
| Development | To try things out. May break. | Schema and the sample data you need there. | Anything that has to go to production: this logbook does not travel along. |
| Test | To validate. May be rebuilt. | Schema and test data. | Real customer data. |
| Production | For the real data. Must not go wrong. | Schema and real data corrections. | Test data or seed: it would run on real data at release. |

## 2. The branches

| Branch | Role |
|---|---|
| `feature/x` | One change. Branches off `staging`. Here you make and try the Development migration, on the Development database. |
| `combined/…` (integration branch) | Short-lived. Combines several features and is deployed to Test. **Nothing is ever merged from the integration branch into `staging`.** It is thrown away. |
| `staging` | Only validated features. Always releasable. Has no database of its own. Often called `develop`. |
| `master` | What is in production. Releases are prepared on `staging` and merged to `master`, with a tag per release. |
| `migrations/x` | Short-lived. CI creates it for PR 2. |

Rules:

- Create a feature branch from `staging`.
- Merge a feature into the integration branch first, to test it with other features. Then merge **the feature itself** to `staging`, not the integration branch.
- Not every branch touches every database: feature branch to Development, integration branch to Test, `master` to Production.

## 3. The route of a change

1. **Feature branch.** The developer makes the change and the Development migration and tries it on the Development database.
2. **Integration branch.** Goes to Test. CI generates the Test migration and applies it. With a new combination, Test is rebuilt, for example from a copy of production plus the migrations of the chosen features.
3. **PR 1: feature to `staging`.** Gates 2 and 3 run here.
4. **PR 2: the migration PR.** After the merge to `staging`, CI opens a second PR (`migrations/x` to `staging`) with the Production migration, the cleaned-up Development migration and the SQL script. **A human validates** (see the checklist in section 6). Only after approval is PR 2 merged.
5. **Release PR: `staging` to `master`.** Gates 1 and 4 run here. After the merge, `master` gets a tag.
6. **Release pipeline.** Applies the Production migration, after an approved release PR.

What CI **never** does:

- Generate a Production migration without a PR that a human approves.
- Apply a Production migration outside the release pipeline.

## 4. The five gates

A gate is an automated check a change has to pass. Each gate catches **one kind of mistake**.

| Gate | Checks | Runs on | Catches | Fixed by |
|---|---|---|---|---|
| 1. Missing Production migration | Whether the model on `staging` equals that of the Production project. | The release PR and right before the Production deploy. | A feature that is released without a Production migration. | The developer, via PR 2. |
| 2. Model against snapshot | Whether the model matches the snapshot of the Development project: would a new migration still produce anything? | PR 1. | A model change without a migration, or an outdated snapshot. | The developer of the feature. |
| 3. Apply a migration from scratch | Whether all migrations of the project can be applied to an empty throwaway database. For Production, on a copy of the current production schema. | PR 1 (Development), the Test deploy (Test), PR 2 (Production). | A migration that does not run because of order, syntax or conflicts with the structure. | The developer, on the PR where it fails. |
| 4. Schema comparison (optional) | Whether the real schema after applying is equal across the projects. Schema only, no data. | The release PR. | Hand-edited migrations or scripts that deviate from the model. | Whoever edited the migration. |
| 5. Production only via the pipeline | Whether Production migrations only run from the release pipeline on `master`, after an approved release PR. | The Production deploy. Enforce it with separate credentials or an approval step only the pipeline has. | A Production migration applied by hand or from a feature branch. | Nobody: the attempt fails. |

Gate 4 is an optional safety net next to gate 1: gate 1 compares model and snapshot, gate 4 compares the resulting schema in a real database.

**One mistake is caught by no gate:** test data or seed in the Production migration. The script is valid and the schema is right. Only the human who reviews PR 2 sees it.

## 5. Data changes

- **Real correction** (for example wrong country codes in customer data): belongs in all three projects, so the environments stay comparable. Production really gets it.
- **Reference data** the application needs (for example a new country code): real data, so in all three projects.
- **Test data or seed** (for example demo customers): Development and Test only. **Never in Production.** So test data has no Production migration; the reviewer of PR 2 confirms that.
- **Resetting the id counters of the Test database** (so every test run starts from the same state): Test only.
- **A debug user of your own** to check something locally: Development only.

## 6. Review checklist for PR 2

A human validates the Production migration. This cannot be automated. The Production migration in PR 2 has already been generated by a tool; the reviewer only decides whether it may go.

- [ ] Is there no test data or seed in it? That belongs in Development or Test, never in Production.
- [ ] Is the change safe on large tables? Think of lock duration and of default values on columns with many rows.
- [ ] Is there a way back, or a deliberate choice without one? Fixing forward with a new migration is often the better way. Choose that deliberately.
- [ ] Did you read the SQL script? Judge what will really run, not only the code that generates it.

## 7. Introducing it in steps

You do not have to introduce everything at once.

1. **Gates on the PRs first.** Introduce gates 2 and 3 on PR 1 and let the Test migration be derived automatically at the deploy of the integration branch.
2. **Then protect Production.** Let Production migrations run only from the release pipeline (gate 5) and add the release gate (gate 1).
3. **Then automate the second PR.** Let CI open a PR 2 with the Production migration after every merge to `staging`, with human validation. Keep the checklist with it.

## 8. To be filled in by your team

Agree on each step and write it down here:

- Who maintains gates 1 to 5?
- How do you request an exception, and who approves it?
- Who may validate PR 2?
- Which credentials does only the release pipeline have for Production?
- What names do you use for the migration projects, the integration branch and the tag?

## 9. Example with EF Core

EF Core, a .NET tool for database migrations, is only an example here. The concept does not depend on it.

| Concept | Command | Remark |
|---|---|---|
| Model against snapshot (gates 1 and 2) | `dotnet ef migrations has-pending-model-changes` | Fails when the model deviates from the project's snapshot. Available since EF Core 8. |
| Apply a migration from scratch (gate 3) | `dotnet ef database update` | Against an empty throwaway database, in the folder of the migration project. |
| SQL script for the review (PR 2) | `dotnet ef migrations script --idempotent -o artifacts/migrate.sql` | An idempotent script only applies what is still missing. Not every database provider supports it. |
| One migration project per environment | a project or folder per environment, with the same reference to the model | Each project has its own snapshot and numbering, so its own logbook. |

## Sources

- [EF Core: migrations](https://learn.microsoft.com/en-us/ef/core/managing-schemas/migrations/)
- [Martin Fowler: Evolutionary Database Design](https://martinfowler.com/articles/evodb.html)
- [Martin Fowler: Patterns for managing source code branches](https://martinfowler.com/articles/branching-patterns.html)
- [Martin Fowler: Deployment pipeline](https://martinfowler.com/bliki/DeploymentPipeline.html)
- [Atlassian: Gitflow workflow](https://www.atlassian.com/git/tutorials/comparing-workflows/gitflow-workflow)
