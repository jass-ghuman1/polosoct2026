import business from '../data/business.json';
import { robotsTxt } from '../lib/crawlers.mjs';

// Production names the search crawlers and points at the sitemap.
// Previews disallow every bot (those deploys are also noindex).

export function GET() {
  const production = import.meta.env.PUBLIC_DEPLOY_ENV === 'production';
  return new Response(robotsTxt({ production, site: business.url }), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
