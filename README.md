# cronella.

🇧🇷 [Leia em português](README.pt-BR.md)

**Your hair, your ritual.** Cronella is a web app for planning a *cronograma capilar*, the
hair-care routine popular in Brazil that rotates three treatments: **hydration**, **nutrition**
and **reconstruction**. You add your hair masks with a photo, tag each one with its treatment,
pick your wash days, and the calendar shows which product to use on each day.

Cronella is episode 1 of **Projetos Fofos, Código de Verdade** ("Cute Projects, Real Code"), a
series by [@jacquetech](https://instagram.com/jacquetech) about building small, friendly apps
with production-grade engineering.

![Cronella landing page](docs/screenshots/landing-desktop.png)

<p align="center">
  <img src="docs/screenshots/landing-mobile.png" width="260" alt="Cronella on mobile">
  <img src="docs/screenshots/marca-mobile.png" width="260" alt="Living brand guide on mobile">
</p>

## Features

- 🧴 **Product shelf:** add, edit and delete hair masks with photo upload (JPG, PNG or WEBP, up to 5 MB).
- 📅 **Wash-day picker:** choose which days of the week you wash your hair.
- 🗓️ **4-week routine:** a deterministic, explainable plan in weekly and monthly views.
- ✨ **"Today is…" view:** see today's treatment, the product to use and your next ritual.
- ✍️ **Manual overrides:** change any day and mark sessions as done.
- 🎨 **Living brand guide** at `/marca`, built from the same design tokens and components as the app.
- 🔒 **No account needed:** each visitor gets an anonymous session stored in an HttpOnly cookie.

## Tech stack

| Folder | What's inside |
|---|---|
| `apps/web` | React 18, TypeScript, Vite and React Router. Mobile-first CSS built on brand tokens. Tested with Vitest and Playwright. |
| `apps/api` | Java 21 and Spring Boot 3.4 (Web, Validation, Data JPA), Flyway migrations and OpenAPI. Tested with JUnit against a real PostgreSQL. |
| `infra` | Multi-stage Dockerfiles, Docker Compose, Nginx (reverse proxy, HTTPS, security headers) and scripts to deploy, back up, restore and smoke-test. |
| `docs` | Brand book, architecture diagrams (Excalidraw), VPS deployment guide and implementation checklist. |

## Architecture

```
Browser (mobile/desktop)
   │ HTTPS
   ▼
Nginx ── serves the React build and proxies /api/
   │
   ▼
Spring Boot API (Java 21) ── routine rules, upload validation, demo sessions
   │ JPA/Flyway                          │
   ▼                                     ▼
PostgreSQL 16                    Private volume with product photos
```

Everything runs with Docker Compose on a single VPS. Only Nginx exposes ports (80 and 443); the
API and the database stay on the internal network. To edit the diagram, open
[`docs/CRONELLA_ARQUITETURA_V2.excalidraw`](docs/CRONELLA_ARQUITETURA_V2.excalidraw) at excalidraw.com.

### How the routine is built

The planner is deterministic and explainable: no randomness, no diagnosis and no AI.

1. Only treatments that have at least one product on your shelf are scheduled.
2. Hydration and nutrition alternate, starting with hydration.
3. Reconstruction happens at most once every two weeks, and only if you wash 2+ times a week.
4. Products for the same treatment rotate in the order you added them.
5. You can adjust any day by hand.

See [`RoutinePlanner.java`](apps/api/src/main/java/dev/jacquetech/cronella/routine/RoutinePlanner.java)
and its tests in [`RoutinePlannerTest.java`](apps/api/src/test/java/dev/jacquetech/cronella/routine/RoutinePlannerTest.java).

## Getting started

You'll need Java 21, Maven 3.9, Node 22 and Docker.

```bash
# 1. Database (Postgres on 127.0.0.1:5432 with the cronella and cronella_test databases)
docker compose -f infra/compose.dev.yml up -d

# 2. API on port 8080 (Swagger UI at http://localhost:8080/api/docs)
cd apps/api && mvn spring-boot:run

# 3. Frontend on port 5173 (proxies /api to port 8080)
cd apps/web && npm install && npm run dev
```

Then open http://localhost:5173. The brand guide is at http://localhost:5173/marca.

### Full stack in Docker (same as production, without TLS)

```bash
cd infra && cp .env.example .env
# In .env, set POSTGRES_PASSWORD=<openssl rand -base64 32> and CRONELLA_COOKIE_SECURE=false
docker compose up -d --build
../infra/scripts/smoke.sh http://localhost
```

## Tests

```bash
cd apps/api && mvn verify            # unit and integration tests against a real Postgres (cronella_test)
cd apps/web && npm run lint && npm run typecheck && npm test && npm run build
cd apps/web && E2E_BASE_URL=http://localhost npx playwright test   # end-to-end flow
```

On every push, CI (`.github/workflows/ci.yml`) runs all of the checks above. It then starts the
Docker stack and runs the smoke test and the end-to-end suite against it.

## API (`/api/v1`)

| Method | Route | Purpose |
|---|---|---|
| GET | `/session` | Create or return the demo session (HttpOnly cookie) |
| GET/POST | `/products` | List products, or create one (multipart: fields and photo) |
| GET/PUT/DELETE | `/products/{id}` | Read, update or delete a product |
| GET | `/products/{id}/photo` | Product photo (owner session only) |
| POST | `/routine/preview` | Summarize a plan without saving it |
| PUT / GET | `/routine` | Generate or read the 4-week routine |
| GET | `/routine/today?date=` | "Today is…" plus the next ritual |
| PATCH | `/routine/sessions/{id}` | Manually adjust one day |
| PUT | `/routine/sessions/{id}/completion` | Mark a session as done |

The OpenAPI spec is served at `/api/v1/openapi`. It's turned off in production by default.

## Security and privacy

- **Sessions:** there's no login yet. Each visitor gets an anonymous session cookie set as
  `HttpOnly` and `SameSite=Lax`, plus `Secure` in production. Every query is scoped to the
  session, so one session can never see another's data.
- **Uploads:** files are limited to 5 MB, and the type is detected from the file's bytes (JPG,
  PNG or WEBP). Each file gets a random name, paths are checked against traversal, and the API
  serves photos with `nosniff`.
- **Nginx:** strict CSP, HSTS, `X-Frame-Options: DENY`, rate limiting, and the actuator is not exposed.
- **Retention:** sessions idle for 30 days are deleted, along with their products and photos.

Found a vulnerability? Please report it privately through
[GitHub Security Advisories](../../security/advisories/new) instead of opening a public issue.

## Deployment

[`docs/DEPLOY_VPS.md`](docs/DEPLOY_VPS.md) walks through the whole deployment, step by step (in
Portuguese): prerequisites, firewall, HTTPS with Let's Encrypt, backups and memory limits.

## Roadmap

- **Phase 2:** accounts and authentication, reminders and history.
- **Phase 3:** hair photos and a questionnaire for multimodal suggestions, with consent and human review.
- **Phase 4:** an iOS app built on the same API.

## Contributing

Contributions are very welcome, from typo fixes to new features. Read
[CONTRIBUTING.md](CONTRIBUTING.md) to get started, and look for issues labeled
`good first issue`.

## License

[MIT](LICENSE) © Jacqueline Macêdo
