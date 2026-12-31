// Writes Markdown copies of public pages into dist/ for Accept: text/markdown
// and for <link rel="alternate" type="text/markdown">. Facts come from site data.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');
const readJson = (rel) => JSON.parse(readFileSync(join(root, rel), 'utf8'));

const biz = readJson('src/data/business.json');
const food = readJson('src/data/menu-food.json');
const drinks = readJson('src/data/menu-drinks.json');
const brunch = readJson('src/data/menu-brunch.json');
const happy = readJson('src/data/menu-happy-hour.json');
const gluten = readJson('src/data/menu-gluten-free.json');
const kids = readJson('src/data/menu-kids.json');
const events = readJson('src/data/events.json');

const abs = (path) => (path.startsWith('http') ? path : `${biz.url}${path}`);

function write(rel, body) {
  const path = join(dist, rel);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, body.endsWith('\n') ? body : `${body}\n`);
}

function price(item) {
  if (typeof item.price === 'number') return String(item.price);
  if (item.deal_text) return item.deal_text;
  if (item.prices) return Object.entries(item.prices).filter(([, v]) => v != null).map(([k, v]) => `${k} ${v}`).join(' / ');
  if (item.variants) return item.variants.map((v) => `${v.label} ${v.price}`).join(' / ');
  return '';
}

function menuMarkdown(title, url, sections) {
  const lines = [`# ${title}`, '', `Source: ${abs(url)}`, ''];
  for (const section of sections) {
    lines.push(`## ${section.title}`, '');
    if (section.note) lines.push(section.note, '');
    for (const item of section.items ?? []) {
      const cost = price(item);
      lines.push(`- **${item.name}**${cost ? ` — ${cost}` : ''}`);
      if (item.description) lines.push(`  ${item.description}`);
    }
    lines.push('');
  }
  return lines.join('\n');
}

function visitBlock() {
  return [
    '## Visit',
    '',
    `- Address: ${biz.address.line1}, ${biz.address.city}, ${biz.address.regionName} ${biz.address.postalCode}`,
    `- Phone: ${biz.phone.display}`,
    `- Email: ${biz.email}`,
    ...biz.hours.weekly.map((h) => `- Hours: ${h.label} ${h.text}`),
    `- ${biz.hours.note}`,
    `- Weekend brunch: ${biz.brunch.text}`,
    `- Happy Hour: ${biz.happyHour.lines.map((l) => `${l.label} ${l.text}`).join('; ')}`,
    `- [Reserve a table](${biz.links.reserve})`,
    `- [Order online](${biz.links.order})`,
    `- [Directions](${biz.links.directions})`,
    '',
  ].join('\n');
}

write('index.md', [
  `# ${biz.name}`,
  '',
  biz.description,
  '',
  biz.tagline,
  '',
  'Polos Social Lounge, Sherwood Park. A restaurant and a social room, under one roof.',
  '',
  'Weekend brunch, long lunches, Happy Hour with friends and dinner that runs late. Polos is where Sherwood Park comes to eat, drink and catch up.',
  '',
  'On Emerald Drive, near Emerald Hills Shopping Centre. Join us from across Strathcona County and East Edmonton.',
  '',
  visitBlock(),
  '## Pages',
  '',
  `- [Menu](${abs('/menu')})`,
  `- [Food](${abs('/menu/food')})`,
  `- [Drinks](${abs('/menu/drinks')})`,
  `- [Happy Hour](${abs('/happy-hour')})`,
  `- [Weekend brunch](${abs('/menu/brunch')})`,
  `- [Private events](${abs('/private-events')})`,
  `- [Contact](${abs('/contact')})`,
  `- [About](${abs('/about')})`,
  `- [Privacy](${abs('/privacy')})`,
  `- [llms.txt](${abs('/llms.txt')})`,
  '',
].join('\n'));

write('about.md', [
  '# About Polos Social Lounge',
  '',
  "Sherwood Park's Favourite Spot to Eat, Drink & Connect",
  '',
  'From brunch to late-night bites, every dish at Polos is crafted to impress. We bring together bold flavours, a refined atmosphere, and warm hospitality — come for the food, stay for the vibe.',
  '',
  'Your restaurant and cocktail lounge in Sherwood Park for date nights, after-work drinks and group dining. Join us from across Strathcona County and East Edmonton.',
  '',
  '## Craft Cocktails',
  '',
  'An inspired bar program featuring classic and creative cocktails for every occasion.',
  '',
  '## Private Events',
  '',
  'Elegant banquet space and full-service catering for birthdays, corporate events & more.',
  '',
  '## Happy Hour',
  '',
  `${biz.happyHour.lines.map((l) => `${l.label} ${l.text}`).join(' · ')}.`,
  '',
  '## Visiting Sherwood Park',
  '',
  biz.hotelNote,
  '',
  'Whether you are here for work or a weekend away, join us for dinner, cocktails or happy hour. Planning a meal with colleagues or friends? Explore our group dining and private event options.',
  '',
  visitBlock(),
].join('\n'));

write('contact.md', [
  '# Contact and hours',
  '',
  `Find ${biz.name} at ${biz.address.line1}, ${biz.address.city}.`,
  '',
  visitBlock(),
  biz.hotelNote,
  '',
  `- [Gift cards](${biz.links.giftCards})`,
  `- [Plan a private event](${biz.links.eventLead})`,
  '',
].join('\n'));

write('privacy.md', [
  '# Privacy',
  '',
  'This page describes what poloslounge.com actually does with information when you visit or use the links on the site. It is a plain account of the current website, not a full legal policy.',
  '',
  '## Who we are',
  '',
  `${biz.name} is at ${biz.address.line1}, ${biz.address.city}, ${biz.address.regionName} ${biz.address.postalCode}. Phone ${biz.phone.display}. Email ${biz.email}.`,
  '',
  '## What this website stores',
  '',
  'The public website does not run its own guest database and does not include a contact form that saves messages on this site. If you call, email, or walk in, that conversation is handled off this website.',
  '',
  'The “Win a $200 gift card” popup can remember, in your browser’s local storage, whether you closed it or used the sign-up link. That note stays on your device. The website does not receive the email address you type on Toast.',
  '',
  '## Toast pages we link to',
  '',
  'Reserve a table, Order online, gift cards, private-event enquiries, and the email-list sign-up open Toast pages. Toast collects whatever you enter there, such as a name, phone number, email address, party details, or payment information, under Toast’s own terms. We use those Toast tools to take reservations, pickup orders, gift-card purchases, event leads, and contest entries.',
  '',
  `Giveaway sign-up: ${biz.giveaway.rules.privacy} Contest questions: ${biz.giveaway.rules.REQUIRED_contactEmail}.`,
  '',
  '## Analytics and advertising tags',
  '',
  `On the live site only, we load Google Analytics 4 (${biz.analytics.ga4}) and the Meta Pixel (${biz.analytics.metaPixel}). Those tags can record page views and clicks on reserve, order, phone, directions, menu, events, and play links. Preview and staging copies of the site do not load those tags.`,
  '',
  'Google Tag Manager and Google Ads tags are not configured on this site right now.',
  '',
  '## Maps and other sites',
  '',
  'The homepage and contact page embed a Google Map. Google, Toast, Instagram, Facebook, X, and the Polos Play site have their own privacy practices when you open them.',
  '',
  '## Questions',
  '',
  `For a privacy question about this website, email ${biz.email} or call ${biz.phone.display}.`,
  '',
].join('\n'));

write('menu.md', [
  '# Menus',
  '',
  'Browse the Polos Social Lounge menus: food, drinks, Happy Hour and weekend brunch at our restaurant on Emerald Drive in Sherwood Park.',
  '',
  `- [Food](${abs('/menu/food')}) — shareables, salads, burgers, entrées, AAA steaks, pasta and pizzas`,
  `- [Drinks](${abs('/menu/drinks')}) — signature cocktails, draft beer, wine, zero proof and desserts`,
  `- [Happy Hour](${abs('/happy-hour')}) — ${biz.happyHour.lines.map((l) => `${l.label} ${l.text}`).join(' · ')}`,
  `- [Weekend brunch](${abs('/menu/brunch')}) — ${biz.brunch.text}`,
  `- [Gluten-free](${abs('/menu/gluten-free')})`,
  `- [Kids](${abs('/menu/kids')})`,
  `- [Order online](${biz.links.order})`,
  '',
].join('\n'));

const desserts = drinks.categories.find((c) => c.id === 'desserts');
write('menu/food.md', menuMarkdown('Food menu', '/menu/food', [...food.categories, desserts]));
write('menu/drinks.md', menuMarkdown('Drink menu', '/menu/drinks', drinks.categories));
write('menu/brunch.md', menuMarkdown('Weekend brunch', '/menu/brunch', [{ title: 'Weekend Brunch', items: brunch.items, note: brunch.availability?.text }]));
write('menu/gluten-free.md', menuMarkdown('Gluten-free menu', '/menu/gluten-free', gluten.categories));
write('menu/kids.md', menuMarkdown('Kids menu', '/menu/kids', [{ title: 'Kids', items: kids.items }]));
write('happy-hour.md', [
  '# Happy Hour',
  '',
  happy.conditions.location,
  '',
  ...biz.happyHour.lines.map((l) => `- ${l.label}: ${l.text}`),
  '',
  menuMarkdown('Happy Hour menu', '/happy-hour', happy.categories).replace(/^# .+\n+/, ''),
].join('\n'));

write('private-events.md', [
  `# ${events.title}`,
  '',
  events.tagline,
  '',
  ...events.intro,
  '',
  '## Buffet packages',
  '',
  ...events.packages.flatMap((p) => [`### ${p.name} — $${p.price} per guest`, '', p.description, '']),
  `## ${events.rental.title} — $${events.rental.price}`,
  '',
  events.rental.text,
  '',
  events.fine_print,
  '',
  visitBlock(),
].join('\n'));

write('gallery.md', [
  '# Gallery',
  '',
  'Food and drink photos from Polos Social Lounge in Sherwood Park.',
  '',
  `- [Reserve a table](${biz.links.reserve})`,
  `- [Menu](${abs('/menu')})`,
  '',
].join('\n'));

write('giveaway.md', [
  '# Win a $200 gift card',
  '',
  `Sign up for news, events and offers from Polos. Each quarter we draw one subscriber to win a ${biz.giveaway.prize}.`,
  '',
  '## Contest rules',
  '',
  `- Prize: ${biz.giveaway.rules.prizeConditions}`,
  `- Draws: ${biz.giveaway.frequency}. ${biz.giveaway.rules.REQUIRED_drawDates}`,
  `- Entry deadlines: ${biz.giveaway.rules.REQUIRED_entryDeadlines}`,
  '- How to enter: Sign up for the Polos email list through our online sign-up form. One entry per person per draw.',
  `- Purchase: ${biz.giveaway.rules.REQUIRED_noPurchase}`,
  `- Eligibility: ${biz.giveaway.rules.REQUIRED_eligibility}`,
  `- Odds: ${biz.giveaway.rules.oddsStatement}`,
  `- Skill-testing question: ${biz.giveaway.rules.REQUIRED_skillTestingQuestion}`,
  `- Winner notification: ${biz.giveaway.rules.REQUIRED_winnerNotification}`,
  `- Promoter: ${biz.giveaway.rules.REQUIRED_promoter}`,
  `- Questions: ${biz.giveaway.rules.REQUIRED_contactEmail}`,
  `- Your email: ${biz.giveaway.rules.privacy}`,
  '',
].join('\n'));

write('blog.md', [
  '# Blog',
  '',
  "Seasonal menus, cocktails and what's on at Polos Social Lounge in Sherwood Park.",
  '',
  ...readdirSync(join(root, 'src/content/blog'))
    .filter((name) => name.endsWith('.md'))
    .map((name) => {
      const raw = readFileSync(join(root, 'src/content/blog', name), 'utf8');
      const title = raw.match(/^title:\s*"([^"]+)"/m)?.[1] ?? name.replace(/\.md$/, '');
      const slug = raw.match(/^slug:\s*(\S+)/m)?.[1] ?? name.replace(/\.md$/, '');
      return `- [${title}](${abs(`/blog/${slug}`)})`;
    }),
  '',
].join('\n'));

for (const name of readdirSync(join(root, 'src/content/blog'))) {
  if (!name.endsWith('.md')) continue;
  const raw = readFileSync(join(root, 'src/content/blog', name), 'utf8');
  if (/^draft:\s*true\s*$/m.test(raw)) continue;
  const slug = raw.match(/^slug:\s*(\S+)/m)?.[1] ?? name.replace(/\.md$/, '');
  const body = raw.replace(/^---[\s\S]*?---\n/, '').replace(/\]\(\//g, `](${biz.url}/`);
  write(`blog/${slug}.md`, body);
}

write('404.md', [
  '# Page not found',
  '',
  'That URL is not a page on poloslounge.com.',
  '',
  `- [Homepage](${abs('/')})`,
  `- [Sitemap](${abs('/sitemap.xml')})`,
  `- [llms.txt](${abs('/llms.txt')})`,
  `- [Agent instructions](${abs('/agents.md')})`,
  '',
].join('\n'));

console.log('✓ markdown copies written to dist/');
