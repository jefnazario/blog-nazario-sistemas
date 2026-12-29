-- Dados de desenvolvimento. Nunca aplique esta pasta no Aiven.
INSERT INTO usuarios (email, nome, slug, papel, ativo) VALUES
  ('dev@example.com', 'Pessoa Admin', 'pessoa-admin', 'admin', true),
  ('editor@example.com', 'Pessoa Editora', 'pessoa-editora', 'editor', true),
  ('autor@example.com', 'Pessoa Autora', 'pessoa-autora', 'autor', true),
  ('inativo@example.com', 'Pessoa Inativa', 'pessoa-inativa', 'editor', false);

INSERT INTO posts (slug, titulo, resumo, conteudo_md, status, autor_id, publicado_em, agendado_para)
SELECT v.slug, v.titulo, v.resumo, v.conteudo, v.status, u.id, v.publicado_em, v.agendado_para
  FROM (VALUES
    ('introducao-a-programacao', 'Introdução à programação', 'Primeiros passos.',
     E'## Começando\n\nTexto com **ações** e um [link](https://example.com).\n\n<script>alert("não deve executar")</script>',
     'publicado', 'dev@example.com', now() - interval '2 days', NULL::timestamptz),
    ('segundo-post', 'Segundo post', 'Outro texto.', 'Conteúdo do segundo post.',
     'publicado', 'autor@example.com', now() - interval '1 day', NULL),
    ('rascunho', 'Rascunho', '', 'Não pode aparecer no site.', 'rascunho', 'autor@example.com', NULL, NULL),
    ('agendado-futuro', 'Agendado para o futuro', '', 'Texto.', 'agendado', 'editor@example.com', NULL, now() + interval '30 days'),
    ('arquivado', 'Arquivado', '', 'Texto antigo.', 'arquivado', 'dev@example.com', now() - interval '90 days', NULL)
  ) AS v(slug, titulo, resumo, conteudo, status, email, publicado_em, agendado_para)
  JOIN usuarios u ON u.email = v.email;

INSERT INTO tags (slug, nome) VALUES ('tecnologia', 'Tecnologia');
INSERT INTO post_tags (post_id, tag_id)
SELECT p.id, t.id FROM posts p, tags t WHERE p.slug = 'introducao-a-programacao' AND t.slug = 'tecnologia';

INSERT INTO redirecionamentos (origem, destino) VALUES ('/blog/endereco-antigo', '/blog/introducao-a-programacao');
