/** Substitui o módulo da Cloudflare nos testes. */
export const env = {
  BANCO: { connectionString: "postgres://blog_app:app@127.0.0.1:5545/blog" },
  DEPLOY_HOOK_URL: "http://hook.test/build",
  PAINEL_HOST: "painel.test",
  ACCESS_TEAM_DOMAIN: "http://127.0.0.1:4598",
  ACCESS_AUD: "aud-teste",
};
