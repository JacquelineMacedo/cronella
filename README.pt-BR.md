# cronella.

🇺🇸 [Read in English](README.md)

**Seu cabelo, seu ritual.** Cronograma capilar web: cadastre suas máscaras com foto, escolha a
etapa (hidratação, nutrição ou reconstrução), marque os dias de lavagem e veja no calendário qual
produto usar em cada dia.

Episódio 1 da série **Projetos Fofos, Código de Verdade**, de [@jacquetech](https://instagram.com/jacquetech).

![Landing da Cronella](docs/screenshots/landing-desktop.png)

## O que tem aqui

| Pasta | Conteúdo |
|---|---|
| `apps/web` | React 18 + TypeScript + Vite + React Router. CSS com tokens da marca. Mobile-first. |
| `apps/api` | Java 21 + Spring Boot 3.4 (Web, Validation, Data JPA), Flyway, OpenAPI. |
| `infra` | Dockerfiles multi-stage, Compose, Nginx (proxy + HTTPS), scripts de deploy/backup/restore/smoke. |
| `docs` | Brand book, arquitetura (Excalidraw), guia de deploy na VPS, checklist de implementação. |

## Arquitetura

```
Navegador (mobile/desktop)
   │ HTTPS
   ▼
Nginx ── serve o React (estático) e encaminha /api/
   │
   ▼
API Spring Boot (Java 21) ── regras do cronograma, validação de upload, sessões demo
   │ JPA/Flyway                         │
   ▼                                    ▼
PostgreSQL 16                   Volume privado com as fotos dos potes
```

Tudo roda em Docker Compose na VPS. Só o Nginx publica portas (80/443); API e banco ficam na
rede interna. Desenho editável: [`docs/CRONELLA_ARQUITETURA_V2.excalidraw`](docs/CRONELLA_ARQUITETURA_V2.excalidraw) (abra em excalidraw.com → Abrir).

### Como o cronograma é montado

Determinístico e explicável (sem aleatoriedade, sem diagnóstico, sem IA no EP 01):

1. Só entram etapas que têm produto na prateleira.
2. Hidratação e nutrição se alternam, começando pela hidratação.
3. Reconstrução no máximo 1 vez a cada 2 semanas, e só com 2+ lavagens por semana.
4. Produtos da mesma etapa se revezam pela ordem de cadastro.
5. Qualquer dia pode ser ajustado manualmente.

Código: [`RoutinePlanner.java`](apps/api/src/main/java/dev/jacquetech/cronella/routine/RoutinePlanner.java) e testes em [`RoutinePlannerTest.java`](apps/api/src/test/java/dev/jacquetech/cronella/routine/RoutinePlannerTest.java).

## Rodar localmente

Requisitos: Java 21, Maven 3.9, Node 22, Docker.

```bash
# 1. Banco (Postgres em 127.0.0.1:5432, com cronella e cronella_test)
docker compose -f infra/compose.dev.yml up -d

# 2. API (porta 8080) — Swagger em http://localhost:8080/api/docs
cd apps/api && mvn spring-boot:run

# 3. Frontend (porta 5173, repassa /api para a 8080)
cd apps/web && npm install && npm run dev
```

Abra http://localhost:5173. Guia de marca vivo em http://localhost:5173/marca.

### Stack completa em Docker (igual à produção, sem TLS)

```bash
cd infra && cp .env.example .env
# no .env: POSTGRES_PASSWORD=<openssl rand -base64 32> e CRONELLA_COOKIE_SECURE=false
docker compose up -d --build
../infra/scripts/smoke.sh http://localhost
```

## Testes e verificações

```bash
cd apps/api && mvn verify            # unitários + integração contra Postgres real (cronella_test)
cd apps/web && npm run lint && npm run typecheck && npm test && npm run build
cd apps/web && E2E_BASE_URL=http://localhost FILM=1 npx playwright test   # fluxo filmável
```

O CI (`.github/workflows/ci.yml`) roda tudo isso a cada push e, no fim, sobe a stack Docker,
executa o smoke test e o E2E, e publica vídeos 1080×1920 e screenshots como artefato.

## API (`/api/v1`)

| Método | Rota | Para quê |
|---|---|---|
| GET | `/session` | Cria/retorna a sessão demo (cookie HttpOnly) |
| GET/POST | `/products` | Lista / cadastra (multipart: campos + foto) |
| GET/PUT/DELETE | `/products/{id}` | Detalhe / edita / exclui |
| GET | `/products/{id}/photo` | Foto do pote (só a sessão dona) |
| POST | `/routine/preview` | Resumo do plano sem gravar |
| PUT / GET | `/routine` | Gera / lê o cronograma de 4 semanas |
| GET | `/routine/today?date=` | "Hoje é dia de…" + próximo ritual |
| PATCH | `/routine/sessions/{id}` | Ajuste manual de um dia |
| PUT | `/routine/sessions/{id}/completion` | Marca como concluído |

OpenAPI: `/api/v1/openapi` (desligado em produção por padrão).

## Segurança e privacidade

- Sem login no EP 01: sessão anônima por cookie `HttpOnly`, `SameSite=Lax`, `Secure` em produção.
  Todas as consultas filtram pela sessão; uma sessão não enxerga dados de outra.
- Upload: até 5 MB, tipo detectado pelos bytes (JPG/PNG/WEBP), nome aleatório, caminho
  validado contra traversal, servido só pela API com `nosniff`.
- Nginx: CSP restritiva, HSTS, `X-Frame-Options: DENY`, limite de requisições, actuator fechado.
- Retenção: sessões paradas por 30 dias são apagadas com produtos e fotos.
- Fotos de cabelo e análise por IA são **fase futura** e dependem de consentimento.

## Deploy

Passo a passo em [`docs/DEPLOY_VPS.md`](docs/DEPLOY_VPS.md): pré-requisitos, firewall, HTTPS com
Let's Encrypt, backups, limites de memória e o teste pelo 4G.

## Contribuir

Contribuições são bem-vindas! Veja o [CONTRIBUTING.md](CONTRIBUTING.md).

## Roadmap

- Fase 2: contas e autenticação, lembretes, histórico.
- Fase 3: fotos do cabelo + questionário + sugestões multimodais com consentimento e revisão humana.
- Fase 4: app iOS consumindo a mesma API.

## Licença

[MIT](LICENSE)
