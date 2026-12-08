// Blog posts are Markdown files in src/content/blog.
// The filename is the URL slug (/blog/my-post) unless frontmatter `slug` sets one.
// draft: true leaves a post out of the build, the index and the sitemap.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: ({ image }) =>
    z
      .object({
        title: z.string().min(1),
        seoTitle: z.string().min(1).optional(),
        description: z.string().min(1),
        date: z.coerce.date(),
        draft: z.boolean().default(false),
        slug: z
          .string()
          .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase words separated by hyphens')
          .optional(),
        heroImage: image().optional(),
        heroAlt: z.string().optional(),
      })
      .refine((data) => !data.heroImage || Boolean(data.heroAlt?.trim()), {
        message: 'heroAlt is required when heroImage is set',
        path: ['heroAlt'],
      }),
});

export const collections = { blog };
