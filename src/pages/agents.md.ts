import business from '../data/business.json';
import { agentsMd } from '../lib/crawlers.mjs';

export function GET() {
  return new Response(agentsMd(business), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
}
