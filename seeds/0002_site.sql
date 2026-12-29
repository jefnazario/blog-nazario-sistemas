-- Volume suficiente para paginação, tags, autores e todos os elementos de Markdown.
-- Os posts do primeiro arquivo ficam mais antigos que os deste.
UPDATE posts SET publicado_em = publicado_em - interval '60 days' WHERE status = 'publicado';

UPDATE usuarios SET bio = 'Escreve sobre organização do trabalho e ferramentas do dia a dia.' WHERE slug = 'pessoa-autora';
UPDATE usuarios SET bio = 'Edita os textos do blog e cuida da clareza de cada um.' WHERE slug = 'pessoa-editora';

INSERT INTO tags (slug, nome) VALUES
  ('gestao', 'Gestão'), ('seguranca', 'Segurança'), ('planilhas', 'Planilhas'), ('integracoes', 'Integrações');

CREATE TEMP TABLE novos ON COMMIT DROP AS
SELECT * FROM (VALUES
  (3, 'quando-a-planilha-deixa-de-bastar', 'Quando a planilha deixa de bastar', 'Cinco sinais de que o controle em planilha já custa mais do que ajuda, e o que fazer antes de contratar um sistema.', 'editor@example.com', ARRAY['planilhas','gestao'],
$md$A planilha costuma ser o primeiro sistema de uma empresa. É barata, flexível e todo mundo já sabe usar. O problema aparece aos poucos, quando ela vira o lugar onde tudo acontece.

## Os sinais

1. Duas pessoas mantêm versões diferentes do mesmo arquivo.
2. Ninguém sabe dizer quem mudou um valor, nem quando.
3. Um relatório simples exige copiar dados de três abas.
4. Uma fórmula apagada passa semanas sem ser notada.
5. Só uma pessoa entende como o arquivo funciona.

Um sinal isolado não é motivo para trocar. Três ou mais, juntos, indicam que o arquivo está fazendo o trabalho de um sistema.

## Antes de procurar um sistema

Descreva o processo em uma página, sem citar ferramentas. Anote quem começa, quem aprova e onde a informação precisa chegar.

> Se o processo não cabe em uma página, o sistema novo vai herdar a confusão do antigo.

Depois, compare as opções pelo que elas exigem de vocês:

| Opção | Bom para | Cuidado com |
|---|---|---|
| Arrumar a planilha | Processos com uma ou duas pessoas | Falta de histórico |
| Sistema pronto | Processos comuns a muitas empresas | Adaptar a rotina ao sistema |
| Sistema sob medida | Processos que são o diferencial do negócio | Tempo e manutenção |

### Um teste rápido

Peça para alguém de fora da área registrar um pedido na planilha atual. Se a pessoa precisar perguntar mais de duas vezes, o problema está no processo, e não na ferramenta.

## Comece pelo pedaço que mais dói

Trocar tudo de uma vez aumenta o risco. Escolha uma parte, rode em paralelo por algumas semanas e só então desligue a planilha.$md$),
  (6, 'senhas-em-equipe-sem-dor-de-cabeca', 'Senhas em equipe sem dor de cabeça', 'Como compartilhar acessos sem mandar senha por mensagem.', 'autor@example.com', ARRAY['seguranca'],
$md$Mandar senha por mensagem é prático e perigoso. A mensagem fica guardada, é encaminhada e sobrevive à saída de quem a recebeu.

## Três hábitos que resolvem a maior parte

- **Um acesso por pessoa.** Conta compartilhada impede saber quem fez o quê.
- **Um gerenciador de senhas.** A equipe usa o acesso sem precisar decorar nem copiar.
- **Segundo fator ligado.** Uma senha vazada, sozinha, deixa de abrir a porta.

## Quando alguém sai da equipe

Tenha uma lista curta do que desligar no mesmo dia. Comece pelo e-mail, porque ele costuma recuperar todas as outras contas.$md$),
  (9, 'o-que-e-uma-api-sem-jargao', 'O que é uma API, sem jargão', 'A explicação que ajuda a conversar com quem vai integrar os seus sistemas.', 'dev@example.com', ARRAY['integracoes','tecnologia'],
$md$Uma API é um combinado: um sistema diz quais pedidos aceita e em que formato responde. Outro sistema segue o combinado e os dois trocam informação sem ninguém digitar nada.

## Um pedido, na prática

```
GET /pedidos/1042

{ "numero": 1042, "situacao": "enviado" }
```

A primeira linha é a pergunta. O restante é a resposta. O campo `situacao` só ajuda se os dois lados concordarem sobre o que cada valor significa.

## O que perguntar antes de integrar

- Com que frequência os dados precisam ser atualizados?
- O que acontece quando um dos lados está fora do ar?
- Quem avisa se a integração parar?$md$),
  (13, 'reuniao-de-levantamento-que-funciona', 'A reunião de levantamento que funciona', 'Um roteiro de uma hora para explicar o que você precisa de um sistema.', 'editor@example.com', ARRAY['gestao'],
$md$A melhor reunião de levantamento fala pouco de telas e muito de trabalho.

## O roteiro

Comece pedindo um caso real, do início ao fim. Depois, pergunte o que dá errado com mais frequência. Termine com o que precisa continuar igual.$md$),
  (17, 'backup-que-ninguem-testou', 'Backup que ninguém testou não é backup', 'Restaurar uma cópia é a única forma de saber se ela serve.', 'autor@example.com', ARRAY['seguranca','gestao'],
$md$Fazer cópias é a parte fácil. A pergunta que importa é quanto tempo leva para voltar a trabalhar a partir delas.

## Ensaie uma vez por trimestre

Escolha um arquivo ou um banco, restaure em outro lugar e confira o conteúdo. Anote quanto tempo levou.$md$),
  (21, 'formulario-curto-cadastro-melhor', 'Formulário curto, cadastro melhor', 'Cada campo a mais é uma chance de a pessoa desistir ou inventar.', 'dev@example.com', ARRAY['tecnologia'],
$md$Antes de incluir um campo, responda quem vai usar aquela informação e quando. Sem resposta, o campo sai.$md$),
  (26, 'importar-dados-sem-surpresa', 'Importar dados sem surpresa', 'O que conferir antes de levar anos de cadastro para um sistema novo.', 'editor@example.com', ARRAY['integracoes','planilhas'],
$md$Dados antigos carregam decisões antigas. Importe uma amostra, confira com quem conhece o cadastro e só depois traga o restante.$md$),
  (31, 'como-ler-uma-proposta-de-software', 'Como ler uma proposta de software', 'Prazo e preço são só metade. Veja o que mais precisa estar escrito.', 'autor@example.com', ARRAY['gestao'],
$md$Procure na proposta o que está fora do escopo, quem fica com o código e o que acontece depois da entrega.$md$),
  (38, 'atalhos-de-planilha-que-valem-a-pena', 'Atalhos de planilha que valem a pena', 'Poucos comandos que economizam minutos todos os dias.', 'autor@example.com', ARRAY['planilhas'],
$md$Congele a primeira linha, transforme o intervalo em tabela e use validação de dados nas colunas com valores fixos.$md$),
  (45, 'notificacao-demais-e-notificacao-nenhuma', 'Notificação demais é notificação nenhuma', 'Escolha o que merece interromper alguém.', 'dev@example.com', ARRAY['tecnologia','gestao'],
$md$Separe os avisos em três grupos: agir agora, ver hoje e consultar quando precisar. Só o primeiro interrompe.$md$)
) AS v(dias, slug, titulo, resumo, email, etiquetas, conteudo);

INSERT INTO posts (slug, titulo, resumo, conteudo_md, status, autor_id, publicado_em)
SELECT n.slug, n.titulo, n.resumo, n.conteudo, 'publicado', u.id, now() - n.dias * interval '1 day'
  FROM novos n JOIN usuarios u ON u.email = n.email;

INSERT INTO post_tags (post_id, tag_id)
SELECT p.id, t.id FROM novos n
  JOIN posts p ON p.slug = n.slug
  JOIN tags t ON t.slug = ANY (n.etiquetas);
