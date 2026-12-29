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
| `npm run importar` | Cria posts a partir dos arquivos `.md` da pasta `posts/`; veja abaixo |
| `npm run publicar` | Gera o site com os posts do Aiven, confere e publica em produção |
| `npm run cpu 24` | CPU do painel nas últimas 24 horas e se houve interrupção (erro 1102). Requer `npx cf auth login` |

Só existe o ambiente de produção: https://blog.jnazario.com e https://painel.jnazario.com/admin.
Até o build automático (etapa 5 do plano), publicar um post no painel só aparece no site depois de `npm run publicar`.
O `DEPLOY_HOOK_URL` é um segredo do Worker, gravado só no painel da Cloudflare (**Settings > Variables and Secrets**). Os deploys não mexem nele.

### Build na Cloudflare (Workers Builds)

| Campo | Valor |
|---|---|
| Repositório e branch | `jefnazario/blog-nazario-sistemas`, `main` |
| Build command | `npm run build:nuvem` |
| Deploy command | `npx cf deploy --prebuilt` |
| Builds de outras branches | desligados |
| Segredos de build | `BLOG_BUILD_DATABASE_URL` e `AIVEN_CA`, com os valores de `.env.aiven`. Ficam em **Settings > Build > Build variables and secrets**, não na seção "Variables and Secrets" do Worker |

Um push na `main` ou o Deploy Hook gera o site e publica. Se o build falhar, o site anterior continua no ar.
O painel só responde no domínio `PAINEL` de `cloudflare.config.ts`; no do blog, `/admin` dá 404. Em `npm run dev`, os dois ficam em `localhost:4321`.
`seeds/` contém dados fictícios e nunca deve ser aplicada no Aiven.

O aviso `Failed to run dependency scan` ao iniciar o `npm run dev` é inofensivo.

## Posts por arquivo

Coloque um arquivo `.md` por post em `posts/`, que fica fora do Git. O modelo é `modelo-de-post.md`.

| Comando | O que faz |
|---|---|
| `npm run importar conferir` | Mostra o que seria criado e os erros, sem gravar |
| `npm run importar` | Cria os posts novos e não mexe nos que já existem |
| `npm run importar atualizar` | Também troca o texto dos existentes pelo do arquivo |
| `npm run importar datas` | Segue a data da primeira linha da ficha (`# Post 002. 30/12/2026. …`): publica as que já chegaram e agenda as futuras para 9h de Brasília |

As palavras podem ser combinadas: `npm run importar datas conferir`.

Post agendado: às 9h o cron o marca como publicado no banco, mas o site só muda com `npm run publicar`. Rode o comando depois das 9h05. Até lá, o log do Worker registra que o build não foi disparado; é esperado até a etapa 5.

Para usar outra pasta: `npm run importar C:\caminho\da\pasta`.

| Campo do cabeçalho | Regra |
|---|---|
| `titulo` | Até 200 caracteres. Se faltar, vale a primeira linha `# Título` do texto |
| `slug` | Endereço e identidade do post. Se faltar, sai do nome do arquivo |
| `resumo` | Até 500 caracteres; aparece nas listas e no Google |
| `tags` | Lista de nomes; as novas são criadas |
| `status` | `rascunho`, `publicado` ou `agendado`. Se faltar, o post novo entra como rascunho e o existente fica como está |
| `agendado_para` | Obrigatório nos agendados: `2027-01-10T09:00:00-03:00` |
| `autor` | E-mail ou slug de quem está cadastrado. Se faltar, o primeiro administrador |
| `seo_titulo`, `seo_descricao` | Opcionais; substituem título e resumo no Google |

Também vale o formato da ferramenta de textos: uma ficha com `**Título:**`, `**Slug sugerido:**` e `**Meta description:**` (que vira o resumo), uma linha `---` e o texto. `**Status:**` e `**Agendado para:**` são opcionais. Os outros campos da ficha e as versões para LinkedIn e Instagram não vão para o blog. Arquivos em inglês e espanhol são ignorados.

- Textos com dois-pontos no cabeçalho precisam de aspas. Os arquivos devem estar em UTF-8.
- Trocar o slug cria outro post. `atualizar` substitui também o que foi editado no painel, mas a versão anterior fica em `revisoes`.
- Um arquivo em `rascunho` ou `agendado` nunca tira do ar um post já publicado.
- Um arquivo com erro não impede os outros; o comando termina com código 1.

## Site público

- Nome, frase de abertura, domínio e endereço das imagens: `src/site.ts`. O domínio também está em `cloudflare.config.ts`, e o das imagens em `public/_headers`. O domínio do painel fica só em `cloudflare.config.ts`.
- Identidade: a de www.jnazario.com. Cores, fonte (Cabin) e tema claro/escuro ficam em `src/styles/marca.css`, que o painel também usa; o logotipo, em `src/marca/`; os links da empresa no rodapé, em `src/site.ts`. O tema segue o aparelho do leitor.
- Post sem foto de capa ganha um símbolo no losango do logotipo, gerado a partir do endereço dele (`src/lib/simbolo.ts`). Mudar o endereço muda o símbolo.
- `public/favicon.png` e `public/cartao.jpg` (imagem de compartilhamento) são os do site da empresa.
