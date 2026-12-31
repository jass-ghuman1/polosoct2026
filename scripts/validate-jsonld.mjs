// Checks the built site against the crawl facts in src/data. Fails the build
// if structured data, robots.txt, llms.txt or the sitemap drift.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SEARCH_BOTS, llmsTxt, robotsTxt } from '../src/lib/crawlers.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
let errors = 0;
const fail = (message) => {
  console.error(`✗ ${message}`);
  errors++;
};

function read(rel) {
  return readFileSync(join(root, rel), 'utf8');
}

const biz = JSON.parse(read('src/data/business.json'));
const happy = JSON.parse(read('src/data/menu-happy-hour.json'));
const site = biz.url;

const expectedProd = `User-agent: *
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: GPTBot
Allow: /

User-agent: OAI-AdsBot
Allow: /

User-agent: Bingbot
Allow: /

Sitemap: ${site}/sitemap.xml
`;

const prodRobots = robotsTxt({ production: true, site });
const previewRobots = robotsTxt({ production: false, site });
if (prodRobots !== expectedProd) fail('production robots.txt does not match the search-crawler policy');
if (previewRobots !== 'User-agent: *\nDisallow: /\n') fail('non-production robots.txt must stay "User-agent: * / Disallow: /"');
for (const bot of SEARCH_BOTS) {
  if (!prodRobots.includes(`User-agent: ${bot}\nAllow: /`)) fail(`production robots.txt does not allow ${bot}`);
}
if (prodRobots.includes('Disallow')) fail('production robots.txt disallows crawling');

const endpoint = read('src/pages/robots.txt.ts');
if (!endpoint.includes("import.meta.env.PUBLIC_DEPLOY_ENV === 'production'")) {
  fail('robots.txt must still disallow crawlers unless PUBLIC_DEPLOY_ENV is production');
}

const builtAsProd = process.env.PUBLIC_DEPLOY_ENV === 'production';
const builtRobots = read('dist/robots.txt');
if (builtRobots !== (builtAsProd ? prodRobots : previewRobots)) {
  fail(`dist/robots.txt does not match the ${builtAsProd ? 'production' : 'non-production'} policy`);
}

const llms = llmsTxt(biz, happy.conditions.location);
const requiredBits = [
  `# ${biz.name}`,
  `> ${biz.description}`,
  biz.tagline,
  ...biz.alternateName,
  biz.address.line1,
  biz.address.city,
  biz.address.postalCode,
  biz.phone.display,
  biz.hours.note,
  biz.brunch.text,
  biz.hotelNote,
  happy.conditions.location,
  'Join us from across Strathcona County and East Edmonton.',
  'Polos is where Sherwood Park comes to eat, drink and catch up.',
  ...biz.hours.weekly.flatMap((h) => [h.label, h.text]),
  ...biz.happyHour.lines.flatMap((line) => [line.label, line.text]),
  `${site}/menu`,
  `${site}/menu/food`,
  `${site}/menu/brunch`,
  `${site}/happy-hour`,
  `${site}/private-events`,
  `${site}/contact`,
  `${site}/menu/drinks`,
  `${site}/menu/gluten-free`,
  `${site}/menu/kids`,
  `${site}/about`,
  `${site}/gallery`,
  `${site}/blog`,
  `${site}/privacy`,
  biz.links.reserve,
  biz.links.order,
  biz.links.directions,
  biz.links.instagram,
  biz.links.facebook,
  biz.links.x,
];
for (const bit of requiredBits) {
  if (!llms.includes(bit)) fail(`llms.txt is missing: ${bit}`);
}
for (const bit of ['tripadvisor', 'yelp', 'aggregaterating', 'latitude', 'longitude', 'goo.gl', 'info@']) {
  if (llms.toLowerCase().includes(bit)) fail(`llms.txt includes "${bit}", which this summary does not publish`);
}
if (read('dist/llms.txt') !== llms) fail('dist/llms.txt does not match the summary built from site content');

const home = read('dist/index.html');
let blocks = [];
try {
  blocks = [...home.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((match) => JSON.parse(match[1]));
} catch (error) {
  fail(`homepage JSON-LD did not parse: ${error.message}`);
}

const restaurant = blocks.find((block) => {
  const types = Array.isArray(block['@type']) ? block['@type'] : [block['@type']];
  return types.includes('Restaurant');
});

if (!restaurant) {
  fail('homepage JSON-LD has no Restaurant');
} else {
  const types = restaurant['@type'];
  if (!Array.isArray(types) || types[0] !== 'Restaurant' || types[1] !== 'BarOrPub' || types.length !== 2) {
    fail(`homepage @type should be ["Restaurant","BarOrPub"], got ${JSON.stringify(types)}`);
  }
  const same = (label, actual, expected) => {
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      fail(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
    }
  };
  same('name', restaurant.name, biz.name);
  same('alternateName', restaurant.alternateName, biz.alternateName);
  same('description', restaurant.description, biz.description);
  same('slogan', restaurant.slogan, biz.tagline);
  same('url', restaurant.url, `${site}/`);
  same('@id', restaurant['@id'], `${site}/#restaurant`);
  same('telephone', restaurant.telephone, biz.phone.tel);
  same('email', restaurant.email, biz.email);
  same('menu', restaurant.menu, `${site}/menu`);
  same('hasMenu', restaurant.hasMenu, `${site}/menu`);
  same('sameAs', restaurant.sameAs, [biz.links.facebook, biz.links.instagram, biz.links.x, biz.links.googleProfile]);
  same('hasMap', restaurant.hasMap, biz.links.googleProfile);
  same('areaServed', restaurant.areaServed, biz.areaServed.map((name) => ({ '@type': 'Place', name })));
  same('address', restaurant.address, {
    '@type': 'PostalAddress',
    streetAddress: `${biz.address.unit} - ${biz.address.street}`,
    addressLocality: biz.address.city,
    addressRegion: biz.address.region,
    postalCode: biz.address.postalCode,
    addressCountry: biz.address.country,
  });
  same('openingHoursSpecification', restaurant.openingHoursSpecification, biz.hours.weekly.map((h) => ({
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: h.days,
    opens: h.opens,
    closes: h.closes,
  })));
  same('potentialAction', restaurant.potentialAction, { '@type': 'ReserveAction', target: biz.links.reserve });
  same('acceptsReservations', restaurant.acceptsReservations, biz.links.reserve);
  if (restaurant['@context'] !== 'https://schema.org') fail('JSON-LD @context is not https://schema.org');

  const forbidden = new Set([
    'aggregateRating',
    'review',
    'ratingValue',
    'reviewCount',
    'geo',
    'latitude',
    'longitude',
    'specialOpeningHoursSpecification',
  ]);
  const walk = (node) => {
    if (!node || typeof node !== 'object') return;
    for (const [key, value] of Object.entries(node)) {
      if (forbidden.has(key)) fail(`JSON-LD includes ${key}, which is not published`);
      walk(value);
    }
  };
  walk(restaurant);

  const meta = home.match(/<meta name="description" content="([^"]*)"/);
  if (!meta || meta[1] !== biz.description) fail('homepage meta description does not match business.json');
}

function jsonLdBlocks(html, label) {
  try {
    return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((match) => JSON.parse(match[1]));
  } catch (error) {
    fail(`${label} JSON-LD did not parse: ${error.message}`);
    return [];
  }
}

function restaurantOn(html, label) {
  const blocks = jsonLdBlocks(html, label);
  const found = blocks.find((block) => {
    const types = Array.isArray(block['@type']) ? block['@type'] : [block['@type']];
    return types.includes('Restaurant');
  });
  if (!found) {
    fail(`${label} JSON-LD has no Restaurant`);
    return;
  }
  if (found['@id'] !== `${site}/#restaurant`) {
    fail(`${label} Restaurant @id: expected ${JSON.stringify(`${site}/#restaurant`)}, got ${JSON.stringify(found['@id'])}`);
  }
  if (JSON.stringify(found) !== JSON.stringify(restaurant)) {
    fail(`${label} Restaurant JSON-LD does not match the homepage entity`);
  }
}

if (restaurant) {
  restaurantOn(read('dist/contact.html'), 'contact');
  restaurantOn(read('dist/menu.html'), 'menu');
  for (const page of ['dist/menu/food.html', 'dist/menu/drinks.html', 'dist/menu/brunch.html', 'dist/menu/gluten-free.html', 'dist/menu/kids.html', 'dist/happy-hour.html']) {
    restaurantOn(read(page), page.replace(/^dist\//, '').replace(/\.html$/, ''));
  }
}

const giveaway = read('dist/giveaway.html');
if (!giveaway.includes('11:59 PM Alberta time (UTC-6)')) {
  fail('giveaway rules must say entries close at 11:59 PM Alberta time (UTC-6)');
}
if (/Mountain|\bMST\b|\bMDT\b|\bMT\b/.test(giveaway) || /Mountain|\bMST\b|\bMDT\b|\bMT\b/.test(llms)) {
  fail('giveaway rules or llms.txt still use Mountain/MST/MT/MDT wording');
}

function walkHtml(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walkHtml(path, acc);
    else if (name.endsWith('.html')) acc.push(path);
  }
  return acc;
}

function metaContent(html, attr, name) {
  const tags = html.match(/<meta\b[^>]*>/gi) ?? [];
  for (const tag of tags) {
    const named = tag.match(new RegExp(`\\b${attr}="([^"]*)"`));
    const content = tag.match(/\bcontent="([^"]*)"/);
    if (named && content && named[1] === name) return content[1];
  }
  return null;
}

const shareImage = `${site}/assets/v1/social-share.png`;
const pixelId = biz.analytics.metaPixel;
const domainVerification = 'srnwy1yrd1h9y1inep7ipun0vlywrs';

for (const file of walkHtml(join(root, 'dist'))) {
  const html = readFileSync(file, 'utf8');
  const rel = relative(root, file);
  if (/aggregateRating|ratingValue|reviewCount/.test(html)) fail(`${rel} contains review rating markup`);
  for (const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      JSON.parse(match[1]);
    } catch (error) {
      fail(`${rel} has invalid JSON-LD: ${error.message}`);
    }
  }

  // The banquet invoice is a staff tool with its own document. It is not the public site.
  if (rel !== 'dist/banquet-invoice.html') {
    if (metaContent(html, 'name', 'facebook-domain-verification') !== domainVerification) {
      fail(`${rel} is missing the Meta domain verification tag`);
    }
    const title = html.match(/<title>([^<]*)<\/title>/);
    const description = metaContent(html, 'name', 'description');
    if (!title || metaContent(html, 'name', 'twitter:title') !== title[1]) {
      fail(`${rel} twitter:title does not match the document title`);
    }
    if (!description || metaContent(html, 'name', 'twitter:description') !== description) {
      fail(`${rel} twitter:description does not match the meta description`);
    }
    if (metaContent(html, 'name', 'twitter:card') !== 'summary_large_image') {
      fail(`${rel} twitter:card is not summary_large_image`);
    }
    const ogImage = metaContent(html, 'property', 'og:image');
    if (!ogImage || metaContent(html, 'name', 'twitter:image') !== ogImage) {
      fail(`${rel} twitter:image does not match og:image`);
    }
    if (ogImage === shareImage) {
      if (metaContent(html, 'property', 'og:image:width') !== '1200') fail(`${rel} og:image:width is not 1200`);
      if (metaContent(html, 'property', 'og:image:height') !== '630') fail(`${rel} og:image:height is not 630`);
    }

    const loadsPixel = html.includes('fbevents.js') || html.includes("fbq('init'");
    if (builtAsProd && pixelId) {
      if (!html.includes(String(pixelId)) || !html.includes('fbevents.js') || !html.includes("fbq('init'")) {
        fail(`${rel} does not load the Meta Pixel configured for this production build`);
      }
    } else if (loadsPixel) {
      fail(`${rel} loads the Meta Pixel when that tag should stay off`);
    }
  }

  for (const link of html.matchAll(/<a\b[^>]*>/gi)) {
    const tag = link[0];
    if (!/\bhref="tel:[^"]+"/.test(tag)) continue;
    if (!tag.includes('data-track="phone_click"')) fail(`${rel} has an untracked phone link: ${tag}`);
  }
}

const christmas = read('dist/blog/christmas-cheer-cocktails-sherwood-park.html');
const christmasPhone = '<a href="tel:+17805701550" data-track="phone_click" data-track-location="blog">780-570-1550</a>';
if (!christmas.includes(christmasPhone)) {
  fail('Christmas blog post phone link is missing data-track="phone_click"');
}

const xml = read('dist/sitemap.xml');
const urls = [...xml.matchAll(/<url><loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod><\/url>/g)].map((match) => ({
  loc: match[1],
  lastmod: match[2],
}));
const urlCount = (xml.match(/<url>/g) || []).length;
if (urls.length !== urlCount) fail('a sitemap url is missing <loc> or <lastmod>');
if (new Set(urls.map((url) => url.loc)).size !== urls.length) fail('sitemap has duplicate URLs');
for (const url of urls) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(url.lastmod)) fail(`bad lastmod for ${url.loc}: ${url.lastmod}`);
  if (!url.loc.startsWith(site)) fail(`sitemap loc is off-site: ${url.loc}`);
}

function routeFor(rel) {
  const noExt = rel.replace(/\.astro$/, '');
  if (noExt === 'index') return '/';
  if (noExt.endsWith('/index')) return `/${noExt.slice(0, -'/index'.length)}`;
  return `/${noExt}`;
}

const pagesDir = join(root, 'src/pages');
const skipFiles = new Set(['banquet-invoice.astro', '404.astro']);
function walkPages(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walkPages(path, acc);
    else acc.push(path);
  }
  return acc;
}

const expected = new Set();
for (const file of walkPages(pagesDir)) {
  const rel = relative(pagesDir, file).split('\\').join('/');
  if (rel.endsWith('.ts')) continue;
  if (!rel.endsWith('.astro')) {
    fail(`unexpected file in src/pages: ${rel}`);
    continue;
  }
  if (skipFiles.has(rel)) continue;
  if (rel === 'blog/[slug].astro') {
    const blogDir = join(root, 'src/content/blog');
    for (const post of readdirSync(blogDir)) {
      if (!post.endsWith('.md')) continue;
      const raw = readFileSync(join(blogDir, post), 'utf8');
      if (/^draft:\s*true\s*$/m.test(raw)) continue;
      expected.add(`${site}/blog/${post.replace(/\.md$/, '')}`);
    }
    continue;
  }
  const route = routeFor(rel);
  expected.add(route === '/' ? `${site}/` : `${site}${route}`);
}

const found = new Set(urls.map((url) => url.loc));
for (const loc of expected) {
  if (!found.has(loc)) fail(`sitemap is missing ${loc}`);
}
for (const loc of found) {
  if (!expected.has(loc)) fail(`sitemap includes ${loc}, which is not a public page`);
}
if ([...found].some((loc) => loc.includes('banquet-invoice') || loc.includes('['))) {
  fail('sitemap includes a private or unresolved URL');
}

if (errors) {
  console.error(`\n${errors} search-data error(s).`);
  process.exit(1);
}

const dates = urls.map((url) => url.lastmod).sort();
console.log(`✓ robots.txt (${builtAsProd ? 'production' : 'non-production'} build; both policies checked)`);
console.log(`✓ llms.txt (${llms.length} characters, from site content)`);
console.log('✓ homepage JSON-LD (Restaurant + BarOrPub, email, Google profile, no ratings or coordinates)');
console.log(`✓ share tags, domain verification, phone tracking (${builtAsProd ? 'Meta Pixel on' : 'Meta Pixel off'})`);
console.log(`✓ sitemap.xml (${urls.length} urls, lastmod ${dates[0]} to ${dates[dates.length - 1]})`);
