CREATE TABLE usuarios (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email text NOT NULL,
  nome text NOT NULL,
  slug text NOT NULL UNIQUE,
  bio text NOT NULL DEFAULT '',
  papel text NOT NULL DEFAULT 'autor' CHECK (papel IN ('admin','editor','autor')),
  ativo boolean NOT NULL DEFAULT true,
  criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX usuarios_email ON usuarios (lower(email));

CREATE TABLE midias (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  chave text NOT NULL UNIQUE,
  larguras int[] NOT NULL,
  extensao text NOT NULL CHECK (extensao IN ('webp','jpg')),
  largura int NOT NULL,
  altura int NOT NULL,
  alt text NOT NULL,
  enviada_por bigint NOT NULL REFERENCES usuarios(id),
  criada_em timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE posts (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  titulo text NOT NULL,
  resumo text NOT NULL DEFAULT '',
  conteudo_md text NOT NULL DEFAULT '' CHECK (length(conteudo_md) <= 500000),
  status text NOT NULL DEFAULT 'rascunho'
    CHECK (status IN ('rascunho','agendado','publicado','arquivado')),
  autor_id bigint NOT NULL REFERENCES usuarios(id),
  capa_id bigint REFERENCES midias(id) ON DELETE SET NULL,
  seo_titulo text,
  seo_descricao text,
  agendado_para timestamptz,
  publicado_em timestamptz,
  versao int NOT NULL DEFAULT 1,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now(),
  CHECK (status <> 'agendado' OR agendado_para IS NOT NULL),
  CHECK (status <> 'publicado' OR publicado_em IS NOT NULL)
);
CREATE INDEX posts_painel ON posts (atualizado_em DESC, id DESC);
CREATE INDEX posts_autor ON posts (autor_id, atualizado_em DESC);
CREATE INDEX posts_agendados ON posts (agendado_para) WHERE status = 'agendado';

CREATE TABLE tags (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  nome text NOT NULL
);
CREATE TABLE post_tags (
  post_id bigint NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  tag_id bigint NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (post_id, tag_id)
);
CREATE INDEX post_tags_tag ON post_tags (tag_id);

CREATE TABLE revisoes (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  post_id bigint NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  titulo text NOT NULL,
  conteudo_md text NOT NULL,
  criada_por bigint NOT NULL REFERENCES usuarios(id),
  criada_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX revisoes_post ON revisoes (post_id, criada_em DESC);

CREATE TABLE redirecionamentos (
  origem text PRIMARY KEY CHECK (origem LIKE '/%'),
  destino text NOT NULL CHECK (destino LIKE '/%'),
  criado_em timestamptz NOT NULL DEFAULT now()
);

-- Linha única: "pedido" sobe a cada mudança visível; "disparado" é o último que virou build.
CREATE TABLE publicacao (
  unica boolean PRIMARY KEY DEFAULT true CHECK (unica),
  pedido bigint NOT NULL DEFAULT 0,
  disparado bigint NOT NULL DEFAULT 0
);
INSERT INTO publicacao DEFAULT VALUES;

-- O build lê os posts somente por aqui; rascunhos ficam fora do alcance dele.
CREATE VIEW posts_publicados AS
SELECT p.id, p.slug, p.titulo, p.resumo, p.conteudo_md, p.seo_titulo, p.seo_descricao,
       p.publicado_em, p.atualizado_em, u.nome AS autor_nome, u.slug AS autor_slug, u.bio AS autor_bio,
       m.chave AS capa_chave, m.larguras AS capa_larguras, m.extensao AS capa_extensao, m.alt AS capa_alt,
       COALESCE((SELECT jsonb_agg(jsonb_build_object('slug', t.slug, 'nome', t.nome) ORDER BY t.nome)
                   FROM post_tags pt JOIN tags t ON t.id = pt.tag_id
                  WHERE pt.post_id = p.id), '[]'::jsonb) AS tags
  FROM posts p
  JOIN usuarios u ON u.id = p.autor_id
  LEFT JOIN midias m ON m.id = p.capa_id
 WHERE p.status = 'publicado';
