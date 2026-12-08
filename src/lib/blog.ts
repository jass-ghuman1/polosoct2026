import { getCollection, type CollectionEntry } from 'astro:content';

export type BlogPost = CollectionEntry<'blog'>;

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function assertSlug(id: string): void {
  if (!SLUG.test(id)) {
    throw new Error(
      `Blog post "${id}" needs a lowercase hyphenated slug. Name the file that way, or set slug in its frontmatter.`,
    );
  }
}

/** Calendar date from a YAML date (parsed as UTC midnight). */
export function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function formatPostDate(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function documentTitle(post: BlogPost): string {
  return post.data.seoTitle ?? post.data.title;
}

export function isPublished(post: BlogPost): boolean {
  return !post.data.draft;
}

function byDateDesc(a: BlogPost, b: BlogPost): number {
  const delta = b.data.date.getTime() - a.data.date.getTime();
  if (delta !== 0) return delta;
  return a.data.title.localeCompare(b.data.title, 'en-CA');
}

export async function getPublishedPosts(): Promise<BlogPost[]> {
  const posts = await getCollection('blog', (post) => isPublished(post));
  return posts.sort(byDateDesc);
}

/** Published posts, plus drafts when running `astro dev`. */
export async function getListedPosts(): Promise<BlogPost[]> {
  const posts = await getCollection('blog', (post) => isPublished(post) || import.meta.env.DEV);
  return posts.sort(byDateDesc);
}
