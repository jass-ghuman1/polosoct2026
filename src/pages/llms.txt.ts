import business from '../data/business.json';
import happyHour from '../data/menu-happy-hour.json';
import { llmsTxt } from '../lib/crawlers.mjs';

export function GET() {
  const body = llmsTxt(business, happyHour.conditions.location);
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
