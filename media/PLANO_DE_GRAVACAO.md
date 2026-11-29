# Plano de gravação — Reels EP 01: Cronella × HostGator

Roteiro: [`docs/ROTEIRO_TAKES.md`](../docs/ROTEIRO_TAKES.md). Status de cada take: [`TAKES_MANIFEST.csv`](TAKES_MANIFEST.csv).
Todos os takes de tela saem em **1080×1920, 30 fps**, com a interface dentro da área segura do Reels.

## O que já está gravado

| Take | Arquivo | Origem | Status |
|---|---|---|---|
| 01 identidade | `takes/01-identidade.mp4` | Captura do app real (`/marca` + landing) | REAL |
| 02 arquitetura | `takes/02-arquitetura-excalidraw.mp4` | Seu `CRONELLA_ARQUITETURA_V2.excalidraw` aberto no Excalidraw, com zoom bloco a bloco | REAL |
| 03 código | `takes/03a…`, `03b…`, `03c…-REENCENACAO.mp4` | Código real do repo, digitação automatizada num editor Monaco (o editor do VS Code) | DEMO (reencenação) |
| 04 produtos | artefato do CI `e2e-videos-e-screenshots` → `04-produtos-1080x1920.mp4` | E2E Playwright contra a stack Docker real | REAL (CI) |
| 05 calendário | artefato do CI → `05-calendario-1080x1920.mp4` | E2E Playwright contra a stack Docker real (inclui recarregar a página) | REAL (CI) |

> Os vídeos 04 e 05 ficam como artefato do GitHub Actions (aba **Actions** → execução mais recente → **Artifacts**). A rede do ambiente onde o projeto foi montado não consegue baixar artefatos.

## O que só você pode gravar

### Take 03 de verdade, no seu editor (recomendado para "bora codar!")

Os takes 03 já gravados são **reencenação**: o código é o real, mas a digitação foi automatizada.
Para a fala "agora sim, bora codar!", o mais honesto e mais forte é você aparecer escrevendo.

1. Abra o projeto no seu editor com fonte grande (zoom 150–200%) e tema escuro.
2. Grave a tela em vertical, ou em 16:9 e recorte depois (QuickTime/OBS, 30 fps).
3. Sugestões de 3–4 s cada, com mudança real no código:
   - Em `apps/web/src/components/ProductCard.tsx`: adicione a linha do `CategoryBadge` e salve.
   - Em `RoutinePlanner.java`: mude o texto de `REASON_RECONSTRUCTION` e rode `mvn test -Dtest=RoutinePlannerTest`, mostrando os testes verdes.
   - No terminal: `npm run dev` subindo e a página atualizando sozinha.
4. Desfaça o que não quiser manter (`git checkout -- .`).

### Take 02 alternativo no excalidraw.com

Se preferir a interface do site: excalidraw.com → ☰ → **Abrir** → `docs/CRONELLA_ARQUITETURA_V2.excalidraw` → grave 3–4 s dando zoom em Frontend → Backend → PostgreSQL → VPS.

### Take 06 — VPS (PENDENTE: precisa do servidor real)

Depois do deploy seguindo [`docs/DEPLOY_VPS.md`](../docs/DEPLOY_VPS.md):

```bash
export PS1='cronella$ '          # prompt sem usuário@IP
cd /opt/cronella
docker compose -f infra/compose.yml ps
./infra/scripts/smoke.sh https://SEU-DOMINIO
```

Checklist antes de publicar o take:
- [ ] Nenhum IP, e-mail, senha, token ou `.env` aparece na tela.
- [ ] Containers `db`, `api` e `web` como **healthy**.
- [ ] `smoke.sh` termina com **Smoke OK** e mostra o emissor do certificado (Let's Encrypt).
- [ ] Painel da HostGator não aparece com dados da conta.

### Take 07 — 4G (PENDENTE: gravação manual obrigatória)

- [ ] Wi-Fi do celular **desligado**, ícone 4G/5G visível na barra de status.
- [ ] Notebook **fechado** (vale mostrar no começo do take).
- [ ] Abrir `https://SEU-DOMINIO` no celular: cadeado de HTTPS e "cronella." visíveis.
- [ ] Cadastrar um produto ou abrir o calendário para provar que é a aplicação funcionando.
- [ ] Só depois desse teste a fala "publiquei numa VPS da HostGator e testei pelo 4G" pode ir ao ar.

### Takes de câmera (criadora)

- 0–5 s: você segurando dois potes + flash do site.
- 5–13 s: você na câmera + logo/hero (use o take 01).
- 53–60 s: CTA "Comenta LINK" olhando para a câmera.

## Como regravar os takes de tela

```bash
# 1. Ferramentas (uma vez)
cd media/tools && npm install

# 2. Takes 02 e 03 (editor e Excalidraw servidos localmente)
npx vite --port 5199 &
node record-arch.mjs           # take 02
node record-code.mjs           # takes 03a, 03b, 03c (ou: node record-code.mjs 03b)

# 3. Take 01 (precisa do frontend rodando: npm run build && npm run preview em apps/web)
BASE_URL=http://localhost:4173 node record-identity.mjs

# 4. Takes 04 e 05 (precisa da stack completa: cd infra && docker compose up -d --build)
cd apps/web && E2E_BASE_URL=http://localhost FILM=1 npx playwright test
# vídeos em apps/web/e2e-output/
```

Use `CHROME_PATH=/caminho/do/chrome` se não quiser baixar o Chromium do Playwright.
A gravação usa o screencast do DevTools em pixels reais (viewport 540×960 × escala 2), por isso
sai nítida em 1080×1920.

## Edição

- Texto grande no frame 0; resultado visual no primeiro 1,5 s.
- Corte cada take para 3–4 s (os arquivos brutos são mais longos de propósito).
- Não deixe tela de código parada por mais de 3–4 s: acelere a digitação (2–4×) se precisar.
- Legenda com "Em parceria com @hostgatorbrasil" e "#publi". Não publique o CTA antes de configurar a resposta por DM.
