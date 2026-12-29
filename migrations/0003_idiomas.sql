-- O slug continua único entre idiomas. "traducao" é igual em todas as versões do mesmo texto.
ALTER TABLE posts
  ADD COLUMN idioma text NOT NULL DEFAULT 'pt' CHECK (idioma IN ('pt','en','es')),
  ADD COLUMN traducao text;
CREATE UNIQUE INDEX posts_traducao ON posts (traducao, idioma);

-- Colunas novas no fim: a versão anterior do site continua lendo a view.
CREATE OR REPLACE VIEW posts_publicados AS
SELECT p.id, p.slug, p.titulo, p.resumo, p.conteudo_md, p.seo_titulo, p.seo_descricao,
       p.publicado_em, p.atualizado_em, u.nome AS autor_nome, u.slug AS autor_slug, u.bio AS autor_bio,
       m.chave AS capa_chave, m.larguras AS capa_larguras, m.extensao AS capa_extensao, m.alt AS capa_alt,
       COALESCE((SELECT jsonb_agg(jsonb_build_object('slug', t.slug, 'nome', t.nome) ORDER BY t.nome)
                   FROM post_tags pt JOIN tags t ON t.id = pt.tag_id
                  WHERE pt.post_id = p.id), '[]'::jsonb) AS tags,
       p.idioma, p.traducao
  FROM posts p
  JOIN usuarios u ON u.id = p.autor_id
  LEFT JOIN midias m ON m.id = p.capa_id
 WHERE p.status = 'publicado';
