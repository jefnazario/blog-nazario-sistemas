import { SITE } from "../site";

export const GET = () => new Response(`User-agent: *\nDisallow: /admin\n\nSitemap: ${SITE.url}/sitemap.xml\n`);
