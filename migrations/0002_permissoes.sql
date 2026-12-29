GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO blog_app;
REVOKE ALL ON migracoes FROM blog_app;
GRANT SELECT ON posts_publicados, redirecionamentos, publicacao TO blog_build;
-- Tabelas de migrations futuras já nascem acessíveis ao painel.
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO blog_app;
