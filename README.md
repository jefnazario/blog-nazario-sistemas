# Blog

Site estático no Cloudflare Workers, painel em `/admin`, em um subdomínio próprio, e PostgreSQL no Aiven.

## Desenvolvimento

Requer Node 24. Na primeira vez, copie `.env.example` para `.env` e `.dev.vars.example` para `.dev.vars`.

1. `npm install`
2. `npm run banco`: PostgreSQL local na porta 5544, com dados de teste. Deixe aberto.
3. `npm run dev`, em outro terminal. O painel abre como `dev@example.com`, sem login.

| Comando | O que faz |
|---|---|
| `npm test` | Testes, com um PostgreSQL próprio na porta 5545 |
| `npm run check` | Tipos |
| `npm run build` | Gera o site com o banco local, que precisa estar no ar. Não publique este resultado |
| `npm run conferir` | Percorre o site gerado: links, títulos, canônicos, CSP e sitemap |
| `npm run migrar` | Aplica `migrations/` no banco indicado em `.env.migracao` |

Os posts são lidos ao iniciar o `npm run dev`. Reinicie-o para ver no site algo publicado pelo painel.

### Comandos que usam o Aiven

Leem `.env.aiven` (modelo em `.env.aiven.example`), nunca o banco local.

| Comando | O que faz |
|---|---|
| `npm run conferir:aiven` | Confere `.env.aiven` e o banco, sem mostrar senhas |
| `npm run migrar:aiven` | Aplica `migrations/` no Aiven |
| `npm run usuario email "Nome" papel` | Cadastra quem entra no painel, ou muda o papel |
| `npm run publicar` | Gera o site com os posts do Aiven, confere e publica em produção |
| `npm run cpu 24` | CPU do painel nas últimas 24 horas e se houve interrupção (erro 1102). Requer `npx cf auth login` |

Só existe o ambiente de produção: https://blog.jnazario.com e https://painel.jnazario.com/admin.
Até o build automático (etapa 5 do plano), publicar um post no painel só aparece no site depois de `npm run publicar`.
O `DEPLOY_HOOK_URL` fica em `.env.segredos`, ainda com um valor provisório.
O painel só responde no domínio `PAINEL` de `cloudflare.config.ts`; no do blog, `/admin` dá 404. Em `npm run dev`, os dois ficam em `localhost:4321`.
`seeds/` contém dados fictícios e nunca deve ser aplicada no Aiven.

O aviso `Failed to run dependency scan` ao iniciar o `npm run dev` é inofensivo.

## Site público

- Nome, frase de abertura, domínio e endereço das imagens: `src/site.ts`. O domínio também está em `cloudflare.config.ts`, e o das imagens em `public/_headers`. O domínio do painel fica só em `cloudflare.config.ts`.
- Identidade: a de www.jnazario.com. Cores, fonte (Cabin) e tema claro/escuro ficam em `src/styles/marca.css`, que o painel também usa; o logotipo, em `src/marca/`; os links da empresa no rodapé, em `src/site.ts`. O tema segue o aparelho do leitor.
- Post sem foto de capa ganha um símbolo no losango do logotipo, gerado a partir do endereço dele (`src/lib/simbolo.ts`). Mudar o endereço muda o símbolo.
- `public/favicon.png` e `public/cartao.jpg` (imagem de compartilhamento) são os do site da empresa.
