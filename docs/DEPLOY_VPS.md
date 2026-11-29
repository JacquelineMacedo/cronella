# Deploy da Cronella numa VPS HostGator (Ubuntu + Docker Compose)

Guia para publicar a Cronella com Nginx, HTTPS (Let's Encrypt), PostgreSQL e fotos em volume
privado. Nada aqui assume que a VPS, o domínio ou o DNS já existam: cada pré-requisito está
listado. **Não cole senhas, tokens nem IPs administrativos em chats, prints ou gravações.**

## 1. Pré-requisitos

| Item | Como conferir |
|---|---|
| VPS com Ubuntu 22.04/24.04 e acesso SSH por chave | `ssh usuario@IP_DA_VPS` funciona sem senha |
| **RAM: 2 GB recomendado** (mínimo 1 GB com swap) | `free -h` |
| Domínio próprio (ou subdomínio) | Painel do registrador |
| DNS: registro **A** do domínio → IP público da VPS | `dig +short seu-dominio.com.br` devolve o IP |
| Portas 22, 80 e 443 liberadas (firewall da VPS e do painel) | ver passo 3 |
| E-mail para avisos do Let's Encrypt | — |

### Memória: Java + Postgres numa VPS pequena

| Container | Limite no compose | Observação |
|---|---|---|
| api (Java 21) | `API_MEM_LIMIT=640m` | JVM usa até 70% disso (SerialGC, sem JIT C2) |
| db (Postgres 16) | 256m | `shared_buffers=64MB`, `max_connections=30` |
| web (Nginx) | 128m | — |

Com 1 GB de RAM, crie 2 GB de swap (passo 2) e use `API_MEM_LIMIT=512m`. O build das imagens
(Maven + npm) é a fase mais pesada; se faltar memória, builde no seu computador ou no CI e envie
as imagens (`docker save | ssh ... docker load`). Essa limitação existe e não deve ser escondida:
Java + Postgres em 1 GB funciona para demonstração, não para muitos acessos simultâneos.

## 2. Preparar o servidor (uma vez)

```bash
sudo apt update && sudo apt -y upgrade
sudo apt -y install ca-certificates curl git ufw

# Docker Engine + plugin compose (repositório oficial)
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker "$USER"   # saia e entre de novo no SSH

# Swap (recomendado com 1–2 GB de RAM)
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile
sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

## 3. Firewall

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status
```

Só o Nginx publica portas. API (8080) e Postgres (5432) ficam na rede interna do Docker.
Confira depois do deploy: `sudo ss -tlnp` não deve mostrar 5432 nem 8080 abertos para fora.

> Atenção: o Docker escreve regras próprias no iptables e pode contornar o UFW para portas
> publicadas. Por isso o `compose.yml` publica **apenas** 80 e 443.

## 4. Código e configuração

```bash
sudo mkdir -p /opt/cronella && sudo chown "$USER" /opt/cronella
git clone https://github.com/JacquelineMacedo/cronella.git /opt/cronella
cd /opt/cronella/infra
cp .env.example .env
chmod 600 .env
nano .env
```

Preencha no `.env`:

- `DOMAIN=seu-dominio.com.br`
- `LETSENCRYPT_EMAIL=voce@exemplo.com`
- `POSTGRES_PASSWORD=` → gere com `openssl rand -base64 32` (direto no servidor, sem copiar para outro lugar)
- `CRONELLA_COOKIE_SECURE=true`
- `CRONELLA_CORS_ORIGINS=https://seu-dominio.com.br`

Repositório privado? Use uma *deploy key* só de leitura (GitHub → Settings → Deploy keys) em vez de token pessoal.

## 5. Primeira subida (HTTP) e certificado (HTTPS)

```bash
cd /opt/cronella
./infra/scripts/deploy.sh        # build, sobe, espera healthchecks e roda o smoke em HTTP
./infra/scripts/issue-cert.sh    # emite o certificado e reinicia o Nginx em HTTPS
```

Sem certificado, o Nginx sobe só em HTTP (necessário para o desafio do Let's Encrypt). Com o
certificado em `/etc/letsencrypt/live/$DOMAIN`, ele passa a redirecionar 80 → 443 e envia HSTS.

Para testar a emissão sem gastar o limite do Let's Encrypt: `CERTBOT_EXTRA=--staging ./infra/scripts/issue-cert.sh`
(depois apague o certificado de staging e rode de novo sem a variável).

Renovação automática (cron do usuário):

```bash
crontab -e
# toda segunda às 4h
0 4 * * 1 /opt/cronella/infra/scripts/renew-cert.sh >> /opt/cronella/infra/renew.log 2>&1
```

## 6. Verificação (o que filmar no take 06)

```bash
cd /opt/cronella
docker compose -f infra/compose.yml ps          # db, api e web "healthy"
./infra/scripts/smoke.sh https://seu-dominio.com.br
curl -sI https://seu-dominio.com.br | head -5   # HTTP/2 200 + strict-transport-security
```

O `smoke.sh` confere: `/healthz` UP, página inicial, actuator fechado (404), criação de sessão,
API de produtos, HSTS e emissor/validade do certificado.

**Ao gravar a tela:** use um prompt de terminal sem usuário@IP (ex.: `export PS1='cronella$ '`),
não rode `cat .env`, não mostre o painel da HostGator com dados da conta e corte qualquer IP.

## 7. Atualizações

```bash
cd /opt/cronella && ./infra/scripts/deploy.sh
```

O script é idempotente: `git pull --ff-only`, build, `up -d`, espera os healthchecks e roda o smoke.
As migrações do banco (Flyway) rodam sozinhas na subida da API.

## 8. Backup e restauração

```bash
./infra/scripts/backup.sh                       # infra/backups/AAAAMMDD-HHMMSS/{db.dump,uploads.tgz}
./infra/scripts/restore.sh infra/backups/AAAAMMDD-HHMMSS
```

- Agende o backup diário: `30 3 * * * /opt/cronella/infra/scripts/backup.sh >> /opt/cronella/infra/backup.log 2>&1`
- Mantém os 7 últimos (`KEEP=14 ./backup.sh` para mudar).
- **Copie os backups para fora da VPS** (outro servidor, storage ou seu computador via `scp`/`rsync`). Backup só na mesma máquina não protege contra perda do servidor.
- Teste a restauração pelo menos uma vez antes de precisar dela.

## 9. Monitoramento e limites

- Saúde: `https://seu-dominio.com.br/healthz` (serve para um monitor externo gratuito tipo uptime check).
- Logs: `docker compose -f infra/compose.yml logs -f --tail=100 api` (rotacionados pelo Docker; configure `log-opts` em `/etc/docker/daemon.json` se o disco for pequeno).
- Recursos: `docker stats`.
- Limite de requisições na API: 20 req/s por IP com rajada de 40 (Nginx).
- Uploads: até 5 MB, só JPG/PNG/WEBP verificados pelos bytes do arquivo.
- Retenção: sessões de demonstração sem uso por 30 dias são apagadas com produtos e fotos.

## 10. Antes de abrir para o público de verdade

O EP 01 é uma **demonstração**: não há contas nem login, os dados ficam presos a um cookie de
sessão anônimo. Antes de guardar dados reais de pessoas, implemente autenticação/autorização
(fase 2), política de privacidade completa e revisão de segurança.

## 11. Teste pelo 4G (take 07)

Este teste só a criadora pode fazer, em aparelho físico:

1. Celular com **Wi-Fi desligado** (só dados móveis) e notebook **fechado**.
2. Abrir `https://seu-dominio.com.br` no navegador do celular.
3. Conferir o cadeado (HTTPS válido) e a marca "cronella." na tela.
4. Criar uma sessão, cadastrar um produto e abrir o calendário.
5. Gravar a tela ou filmar o celular mostrando o ícone de 4G/5G na barra de status.

Sem esse teste real, a fala "publiquei numa VPS da HostGator e testei pelo 4G" não deve ir ao ar.
