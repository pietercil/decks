// Deck settings and the terms that open an explanation dialog. Text lives in i18n under term.<id>.name / .def / .origin;
// in any i18n string, [[id]] or [[id|label]] turns into a clickable term.
// Sources: the EF Core migrations docs, Martin Fowler's articles on evolutionary database design, branching patterns and
// the deployment pipeline, the Atlassian gitflow tutorial and the GitHub docs on pull requests, checked 2026-12-07.
// EF Core is only the example on the reference slide "In één tool".
window.DECK = window.DECK || {};
DECK.id = 'migration-relay';

// Two versions of the example (the first is the default; S switches): a change to the schema, or a change to data.
DECK.scenarios = ['schema', 'data'];

const EF = 'https://learn.microsoft.com/en-us/ef/core/';
const efd = (path, label) => ({ src: EF + path, srcLabel: 'Microsoft Learn · ' + label });
const FOWLER = (path, label) => ({ src: 'https://martinfowler.com/' + path, srcLabel: 'martinfowler.com · ' + label });

DECK.terms = {
  'migration':           efd('managing-schemas/migrations/', 'Migrations overview'),
  'migration-project':   FOWLER('articles/evodb.html', 'Evolutionary Database Design'),
  'model':               efd('managing-schemas/migrations/', 'Migrations overview'),
  'snapshot':            efd('managing-schemas/migrations/managing', 'Managing migrations'),
  'seed':                efd('modeling/data-seeding', 'Data seeding'),
  'staging':             { src: 'https://www.atlassian.com/git/tutorials/comparing-workflows/gitflow-workflow', srcLabel: 'Atlassian · Gitflow workflow' },
  'integration-branch':  FOWLER('articles/branching-patterns.html', 'Patterns for managing source code branches'),
  'pull-request':        { src: 'https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/about-pull-requests', srcLabel: 'GitHub Docs · About pull requests' },
  'gate':                FOWLER('bliki/DeploymentPipeline.html', 'Deployment pipeline'),
};
