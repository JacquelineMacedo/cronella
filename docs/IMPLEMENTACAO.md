# Implementação — checklist e lacunas (EP 01)

Estado em 29/11/2026. "Verificado" significa que há execução registrada (CI ou comando local),
não só código escrito.

## Ambiente de construção

- Projeto montado num ambiente de nuvem com Java 21, Maven, Node 22, Docker e Chrome.
- A rede desse ambiente **bloqueia o Maven Central e o Docker Hub**: a API Java e as imagens
  Docker foram compiladas e testadas no **GitHub Actions** (`.github/workflows/ci.yml`), não localmente.
- Frontend, Nginx (`nginx -t`) e scripts (`bash -n`) foram verificados localmente também.

## Checklist do prompt mestre

| # | Item | Status | Evidência |
|---|---|---|---|
| 1 | Inspeção do ambiente e anexos, este documento | ✅ | — |
| 2 | Tokens, componentes, logo SVG original, landing | ✅ verificado | `docs/screenshots/` (390/768/1440 px), take 01 |
| 3 | Frontend + backend com CRUD persistente, upload real, dias | ✅ verificado | CI: `CronellaApiIntegrationTest` contra Postgres |
| 4 | Planejador determinístico + testes unitários e de integração | ✅ verificado | CI: 22 testes (`RoutinePlannerTest`, `PhotoStorageTest`, integração) |
| 5 | Docker, healthchecks, migrations, volumes, proxy, HTTPS, guia VPS | ✅ verificado em CI (HTTP) | CI: build das imagens, stack saudável, `smoke.sh` OK. HTTPS só testável com domínio real |
| 6 | E2E Playwright do cenário filmável | ✅ verificado | CI: `fluxo-filmavel.spec.ts` passou contra a stack Docker e gerou `04-produtos` e `05-calendario` em 1080×1920 |
| 7 | lint, build, testes, smoke, health | ✅ verificado | CI jobs `web`, `api`, `stack` |
| 8 | `docs/DEPLOY_VPS.md` | ✅ | — |
| 9 | Deploy real na VPS | ⛔ PENDENTE | Precisa de VPS, domínio, DNS e autorização |

## Componentes pedidos

BrandMark ✅ · Button ✅ · Stepper ✅ · ProductCard ✅ · ProductForm ✅ · PhotoUpload ✅ ·
WashDayPicker ✅ · RoutineCalendar (semana e 4 semanas) ✅ · RoutineDayDetail ✅ · Toast ✅ ·
EmptyState ✅ · ConfirmDialog ✅ · Header ✅ · (extra) página `/marca` com o guia visual vivo.

Estados: vazio, erro com "tentar novamente", carregando (skeleton) e sucesso (toast) em todas as telas.

## Decisões

- **Sessão anônima por cookie HttpOnly** em vez de `localStorage`: o identificador nunca fica
  acessível ao JavaScript, e a API filtra tudo por ele.
- **Plano começa na segunda-feira da semana atual** e cobre 4 semanas, para o calendário semanal
  e mensal ficarem alinhados.
- **Reconstrução conservadora**: no máximo 1 a cada 2 semanas e só com 2+ lavagens semanais.
- **Foto de demonstração**: ilustração original de pote, rotulada "ILUSTRAÇÃO", sem marca real.
- **Arquitetura v2**: o diagrama da Jacque (`CRONELLA_ARQUITETURA_V2.excalidraw`) substitui o do
  kit como referência; o original segue em `CRONELLA_ARQUITETURA.excalidraw`.

## Lacunas e riscos conhecidos

- Sem autenticação (escopo do EP 01). Antes de dados reais: contas, autorização e revisão de segurança.
- Java + Postgres numa VPS de 1 GB fica no limite; recomendado 2 GB (detalhes no guia de deploy).
- HTTPS/Let's Encrypt e o teste pelo 4G só podem ser verificados com servidor e domínio reais.
- Takes 03 de código são reencenação (digitação automatizada), identificados no manifesto.
- Não há rate limit por sessão na API (só por IP no Nginx).
