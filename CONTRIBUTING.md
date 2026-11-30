# Contributing to Cronella

Thanks for wanting to help! 💜 Cronella is a small, friendly project, and every contribution
counts: bug reports, docs, translations, tests, design tweaks and code.

You can write issues and pull requests in **English or Portuguese**.

## Ways to contribute

- **Report a bug:** open an issue with the bug template and include steps to reproduce it.
- **Suggest a feature:** open an issue with the feature template. Check the roadmap in the README first.
- **Pick up an issue:** look for `good first issue` or `help wanted` and leave a comment so others know you're on it.
- **Improve docs:** translations of the `docs/` guides into English are especially welcome.

## Setting up

You'll need Java 21, Maven 3.9, Node 22 and Docker.

```bash
git clone https://github.com/<your-user>/cronella.git
cd cronella
docker compose -f infra/compose.dev.yml up -d   # Postgres for dev and tests
cd apps/api && mvn spring-boot:run              # API on :8080
cd apps/web && npm install && npm run dev       # web on :5173
```

## Before opening a pull request

Run the same checks CI runs:

```bash
cd apps/api && mvn verify
cd apps/web && npm run lint && npm run typecheck && npm test && npm run build
```

Then:

1. Branch from `main` (for example `fix/calendar-week-start` or `feat/reminders`).
2. Keep each pull request focused on one change. Small PRs get reviewed faster.
3. Add or update tests for any behavior you change. Planner rules need a case in `RoutinePlannerTest`.
4. For UI changes, add before and after screenshots, on mobile if possible.
5. Fill in the pull request template.

## Code style

- **Java:** follow the existing package-by-feature layout (`product`, `routine`, `session`,
  `upload`). Validate input at the boundary and keep the rules in services.
- **TypeScript/React:** function components, typed props, and styles built from the tokens in
  `src/styles/tokens.css`. Don't hard-code colors.
- **Database:** schema changes always go in a new Flyway migration (`V2__...sql`). Never edit an
  existing migration.
- **Commits:** short, imperative messages in English or Portuguese, such as `Fix wash-day toggle on iOS`.

## Ground rules

- Be kind and respectful. We want this to be a welcoming space for people of every experience level.
- Never commit secrets, `.env` files or personal data.
- Report security issues privately through GitHub Security Advisories, not in public issues.

By contributing, you agree that your contributions are licensed under the project's [MIT License](LICENSE).
