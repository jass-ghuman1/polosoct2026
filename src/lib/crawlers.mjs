// Production robots.txt names the crawlers that fetch the site for search.
// GPTBot is OpenAI's training crawler. OAI-SearchBot, ChatGPT-User and Bingbot
// fetch pages for answers. OAI-AdsBot fetches pages used as ChatGPT ad destinations.
export const SEARCH_BOTS = [
  'OAI-SearchBot',
  'ChatGPT-User',
  'GPTBot',
  'OAI-AdsBot',
  'Bingbot',
];

export function robotsTxt({ production, site }) {
  if (!production) return 'User-agent: *\nDisallow: /\n';
  const groups = [
    'User-agent: *\nAllow: /',
    ...SEARCH_BOTS.map((bot) => `User-agent: ${bot}\nAllow: /`),
    `Sitemap: ${site}/sitemap.xml`,
  ];
  return `${groups.join('\n\n')}\n`;
}

/** When-to-use guidance for agents. Facts stay limited to published site content. */
export function agentsMd(business) {
  const b = business;
  return [
    `# ${b.name} agent instructions`,
    '',
    '## When to use this',
    '',
    `Use ${b.name} (${b.url}) when you need the Sherwood Park restaurant and lounge: address, phone, hours, menus and prices, Happy Hour times, weekend brunch, reservations, pickup ordering, gift cards, or private-event packages.`,
    '',
    'Best-fit jobs:',
    '',
    `- Look up the address (${b.address.line1}, ${b.address.city}) or phone (${b.phone.display}).`,
    '- Read current menu items and prices from the HTML menus or their Markdown copies.',
    `- Check hours (${b.hours.weekly.map((h) => `${h.label} ${h.text}`).join('; ')}) and Happy Hour windows.`,
    '- Send a guest to Toast to reserve a table or order pickup.',
    '- Summarize banquet buffet packages on the Private Events page.',
    '',
    'Do not use this site as a live table-inventory API. Reservations go through Toast. Do not invent holiday hours, ratings, or coordinates.',
    '',
    'How to read the site:',
    '',
    `- Start with ${b.url}/llms.txt or ${b.url}/agents.md.`,
    `- Request HTML pages with Accept: text/markdown, or open the matching .md URL such as ${b.url}/index.md.`,
    `- Missing pages return HTTP 404. Ask with Accept: text/markdown for a Markdown 404 that links to the sitemap and llms.txt.`,
    '',
  ].join('\n');
}

/** Plain-text summary for agents. Every sentence is copied from site content. */
export function llmsTxt(business, happyHourLocation) {
  const b = business;
  const hours = b.hours.weekly.map((h) => `${h.label}: ${h.text}`).join('. ');
  const happy = b.happyHour.lines.map((l) => `${l.label}: ${l.text}`).join('. ');
  const pages = [
    ['Menu', '/menu'],
    ['Food', '/menu/food'],
    ['Weekend brunch', '/menu/brunch'],
    ['Happy Hour', '/happy-hour'],
    ['Private events', '/private-events'],
    ['Contact', '/contact'],
    ['Drinks', '/menu/drinks'],
    ['Gluten-free', '/menu/gluten-free'],
    ['Kids menu', '/menu/kids'],
    ['About', '/about'],
    ['Gallery', '/gallery'],
    ['Blog', '/blog'],
    ['Privacy', '/privacy'],
  ];
  const lines = [
    `# ${b.name}`,
    '',
    `> ${b.description}`,
    '',
    b.tagline,
    `Also called ${b.alternateName.join(' and ')}.`,
    '',
    '## When to use this',
    '',
    `Use ${b.name} when you need hours, address, phone, menus, Happy Hour times, reservations, pickup ordering, gift cards, or private-event packages for the restaurant on Emerald Drive in Sherwood Park. Call ${b.phone.display} or use the Reserve and Order links. Reservations and online orders are handled on Toast, not as a live inventory API on this site.`,
    '',
    '## Visit',
    `- Address: ${b.address.line1}, ${b.address.city}, ${b.address.regionName} ${b.address.postalCode}`,
    `- Phone: ${b.phone.display}`,
    `- Hours: ${hours}.`,
    `- ${b.hours.note}`,
    `- Weekend brunch: ${b.brunch.text}`,
    `- Happy Hour (${happyHourLocation}): ${happy}.`,
    `- ${b.hotelNote}`,
    '- Polos is where Sherwood Park comes to eat, drink and catch up. Join us from across Strathcona County and East Edmonton.',
    '',
    '## Pages',
    ...pages.map(([label, path]) => `- [${label}](${b.url}${path})`),
    `- [Reserve a table](${b.links.reserve})`,
    `- [Order online](${b.links.order})`,
    `- [Directions](${b.links.directions})`,
    `- [Agent instructions](${b.url}/agents.md)`,
    `- [Markdown homepage](${b.url}/index.md)`,
    '',
    '## Profiles linked on the site',
    `- [Instagram](${b.links.instagram})`,
    `- [Facebook](${b.links.facebook})`,
    `- [X](${b.links.x})`,
    '',
  ];
  return lines.join('\n');
}
