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
  ];
  const lines = [
    `# ${b.name}`,
    '',
    `> ${b.description}`,
    '',
    b.tagline,
    `Also called ${b.alternateName.join(' and ')}.`,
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
    '',
    '## Profiles linked on the site',
    `- [Instagram](${b.links.instagram})`,
    `- [Facebook](${b.links.facebook})`,
    `- [X](${b.links.x})`,
    '',
  ];
  return lines.join('\n');
}
