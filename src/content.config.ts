import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * One media item. Leave image/video/embed empty and the site shows a styled
 * placeholder, so a project can go live before its visuals are ready.
 * Paths are relative to /public (e.g. "/media/ysir/teaser.jpg").
 */
const media = z.object({
  image: z.string().optional(),
  video: z.string().optional(), // muted autoplay loop (mp4/webm)
  poster: z.string().optional(), // still frame shown before the video loads
  embed: z.string().optional(), // YouTube / Vimeo embed URL
  alt: z.string().default(''),
  caption: z.string().optional(),
  label: z.string().optional(), // text shown on the placeholder
  controls: z.boolean().default(false), // video with sound + player controls instead of a muted loop
});

/**
 * Every slide may set `theme`:
 *   light   page background, accent text (default)
 *   accent  accent background, white text
 * A project with `alternate: true` alternates accent / light automatically.
 * `decor: cards` adds playing-card corners (Ysir Aal Rjel).
 *
 * Text fields accept **bold** and *italic*; a blank line starts a new paragraph.
 */
const common = {
  theme: z.enum(['light', 'accent']).optional(),
  decor: z.enum(['cards', 'royal']).optional(),
};

// A small table shown beside a text slide (e.g. key figures next to the insight).
const table = z.object({
  columns: z.array(z.string()),
  rows: z.array(z.array(z.string())),
  source: z.string().optional(),
});

const block = z.discriminatedUnion('type', [
  // Heading + paragraphs. `align: center` for a manifesto-style slide.
  z.object({
    type: z.literal('text'),
    heading: z.string().optional(),
    big: z.string().optional(), // one oversized line, e.g. the Arabic saying
    subheading: z.string().optional(),
    body: z.string().default(''),
    align: z.enum(['left', 'center']).default('left'),
    table: table.optional(), // shown to the right of the text
    ...common,
  }),
  // Two to three texts side by side, optional pictures underneath.
  z.object({
    type: z.literal('columns'),
    intro: z.string().optional(),
    items: z.array(z.object({ heading: z.string(), body: z.string() })),
    media: z.array(media).default([]),
    ...common,
  }),
  // Text on one side, a picture or video on the other.
  z.object({
    type: z.literal('split'),
    heading: z.string().optional(),
    body: z.string(),
    media: media,
    ratio: z.string().default('4 / 5'),
    reverse: z.boolean().default(false),
    // Hover (desktop) or tap (mobile) the picture to read a translation of the text in it.
    translate: z.object({ original: z.string(), translation: z.string() }).optional(),
    ...common,
  }),
  // Labelled list: **Label:** text rows.
  z.object({
    type: z.literal('list'),
    heading: z.string().optional(),
    lead: z.string().optional(),
    items: z.array(z.object({ label: z.string(), text: z.string() })).default([]),
    bullets: z.array(z.string()).default([]), // plain bullet points under the lead
    media: z.array(media).default([]), // pictures / videos on one line under the list
    mediaRatio: z.string().default('9 / 16'),
    ...common,
  }),
  // Key figures.
  z.object({
    type: z.literal('stats'),
    heading: z.string().optional(),
    items: z.array(z.object({ value: z.string(), label: z.string(), note: z.string().optional() })),
    source: z.string().optional(),
    ...common,
  }),
  // Reels / videos hosted elsewhere: poster card + link + optional stats.
  z.object({
    type: z.literal('reels'),
    heading: z.string().optional(),
    body: z.string().optional(),
    // side: text on the left, reels on the right. swipe: reels in a sideways-scrolling row.
    layout: z.enum(['stack', 'side', 'swipe']).default('stack'),
    items: z.array(
      z.object({
        url: z.string().url().optional(),
        title: z.string(),
        platform: z.string().default('Facebook'),
        poster: z.string().optional(),
        stats: z
          .array(z.object({ platform: z.string(), views: z.string(), likes: z.string(), comments: z.string() }))
          .default([]),
      }),
    ),
    ...common,
  }),
  // Instagram carousels: click a post to browse its slides and read the translation.
  z.object({
    type: z.literal('posts'),
    heading: z.string().optional(),
    lead: z.string().optional(),
    hint: z.string().optional(),
    items: z.array(
      z.object({
        slides: z.array(z.string()),
        alt: z.string().default(''),
        original: z.string().optional(),
        translation: z.string().optional(),
      }),
    ),
    ...common,
  }),
  // A swipeable row of posts.
  z.object({
    type: z.literal('swipe'),
    heading: z.string().optional(),
    items: z.array(media),
    ratio: z.string().default('4 / 5'),
    ...common,
  }),
  // Small cards (title + optional text + optional picture).
  z.object({
    type: z.literal('cards'),
    heading: z.string().optional(),
    items: z.array(z.object({ title: z.string(), body: z.string().optional(), media: media.optional() })),
    ...common,
  }),
  // A grid of images / videos / embeds.
  z.object({
    type: z.literal('media-grid'),
    label: z.string().optional(),
    columns: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(2),
    // Cell shape: "4 / 3" (default), "16 / 9", "1 / 1"... or "auto" to keep each image's own proportions.
    ratio: z.string().default('4 / 3'),
    items: z.array(media),
    ...common,
  }),
  // A word repeating in rows behind one visual.
  z.object({ type: z.literal('repeat-word-band'), word: z.string(), media: media.optional(), ...common }),
]);

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    // A = Creative & Copywriting, B = Social media & content creation
    category: z.enum(['creative', 'social']).default('creative'),
    client: z.string(),
    title: z.string(),
    // How the title breaks on the works tiles; defaults to `title`.
    titleLines: z.array(z.string()).optional(),
    tagline: z.string().optional(), // small caps line under the title
    role: z.string(), // short role for the works tile
    order: z.number().default(99),
    featured: z.boolean().default(true), // shown on the home page
    draft: z.boolean().default(false), // hidden everywhere
    tone: z.string().default('#005BFF'), // header band + placeholder colour
    accent: z.string().optional(), // colour for accent slides; defaults to tone
    alternate: z.boolean().default(false),
    cover: media.optional(), // first picture of the case page
    coverBg: z.string().optional(), // pads a square cover with this colour
    thumb: media.optional(), // works tile picture; defaults to cover
    intro: z.string(), // header text
    meta: z.array(z.object({ label: z.string(), value: z.string() })).default([]),
    logo: z.string().optional(),
    logoRound: z.boolean().default(false),
    headInk: z.string().optional(), // header text colour (default white)
    coverRatio: z.string().optional(), // e.g. "2048 / 758" to show the whole cover picture
    sections: z.array(block).default([]),
  }),
});

export const collections = { projects };
