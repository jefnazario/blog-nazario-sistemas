-- Um texto nos três idiomas, um só em inglês e o resto só em português.
UPDATE posts SET traducao = 'planilha' WHERE slug = 'quando-a-planilha-deixa-de-bastar';
INSERT INTO posts (slug, idioma, traducao, titulo, resumo, conteudo_md, status, publicado_em, autor_id)
SELECT v.slug, v.idioma, v.traducao, v.titulo, v.resumo, v.texto, 'publicado', now() - interval '2 days', p.autor_id
  FROM posts p, (VALUES
  ('when-the-spreadsheet-is-no-longer-enough', 'en', 'planilha', 'When the spreadsheet is no longer enough', 'Five signs that your spreadsheet costs more than it helps.',
   E'A spreadsheet is usually the first system in a company.\n\n| Option | Good for |\n|---|---|\n| Spreadsheet | One or two people |\n\n**[Talk to us](https://www.jnazario.com/contact)**'),
  ('cuando-la-planilla-ya-no-alcanza', 'es', 'planilha', 'Cuando la planilla ya no alcanza', 'Cinco señales de que la planilla cuesta más de lo que ayuda.',
   E'La planilla suele ser el primer sistema de una empresa.\n\n**[Hablar con nosotros](https://www.jnazario.com/contact)**'),
  ('sharing-passwords-in-a-team', 'en', NULL, 'Sharing passwords in a team', 'How to share access without sending passwords in messages.', 'One account per person.')
  ) AS v(slug, idioma, traducao, titulo, resumo, texto)
 WHERE p.slug = 'quando-a-planilha-deixa-de-bastar';
INSERT INTO tags (slug, nome) VALUES ('spreadsheets', 'Spreadsheets');
INSERT INTO post_tags SELECT p.id, t.id FROM posts p, tags t WHERE p.idioma = 'en' AND t.slug = 'spreadsheets';
