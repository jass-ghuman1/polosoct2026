import business from '../data/business.json';

/** Stable schema.org id for the restaurant, shared across pages. */
export const restaurantId = `${business.url}/#restaurant`;

/** Restaurant + BarOrPub JSON-LD built from business.json. No geo coordinates. */
export function restaurantJsonLd() {
  const b = business;
  const menuUrl = `${b.url}/menu`;
  return {
    '@context': 'https://schema.org',
    '@type': ['Restaurant', 'BarOrPub'],
    '@id': restaurantId,
    name: b.name,
    alternateName: b.alternateName,
    description: b.description,
    slogan: b.tagline,
    url: `${b.url}/`,
    telephone: b.phone.tel,
    email: b.email,
    image: `${b.url}/assets/v1/social-share.png`,
    logo: `${b.url}/assets/v1/logo.svg`,
    priceRange: '$$',
    servesCuisine: ['Canadian', 'American', 'Bar Food', 'Brunch'],
    address: {
      '@type': 'PostalAddress',
      streetAddress: `${b.address.unit} - ${b.address.street}`,
      addressLocality: b.address.city,
      addressRegion: b.address.region,
      postalCode: b.address.postalCode,
      addressCountry: b.address.country,
    },
    openingHoursSpecification: b.hours.weekly.map((h) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: h.days,
      opens: h.opens,
      closes: h.closes,
    })),
    hasMenu: menuUrl,
    menu: menuUrl,
    acceptsReservations: b.links.reserve,
    hasMap: b.links.googleProfile,
    areaServed: b.areaServed.map((name) => ({ '@type': 'Place', name })),
    potentialAction: { '@type': 'ReserveAction', target: b.links.reserve },
    sameAs: [b.links.facebook, b.links.instagram, b.links.x, b.links.googleProfile],
  };
}
