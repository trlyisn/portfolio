import type { SiteContent } from './types.ts';

/** Placeholder content — replaced from the admin panel later. */
export const seed: SiteContent = {
  settings: {
    siteTitle: 'fulltrust',
    theme: 'mono',
    defaultSpecies: 'rose',
    crt: 'subtle',
    launchedAt: '2026-12-02T00:00:00Z',
    updatedAt: '2026-12-02T00:00:00Z',
  },
  tiles: [
    {
      id: 'identity',
      type: 'identity',
      title: 'profile',
      visibility: 'public',
      layout: { x: 0, y: 0, w: 3, h: 7 },
      data: {
        name: 'FULLTRUST',
        handle: '@fulltrust',
        tagline: 'Software, design and systems.',
        location: 'EU',
        status: 'open to work',
      },
    },
    {
      id: 'hero',
      type: 'hero',
      title: 'flora.exe',
      visibility: 'public',
      layout: { x: 3, y: 0, w: 6, h: 18 },
      mobileOrder: 0,
      data: { species: 'rose', caption: 'drag to rotate' },
    },
    {
      id: 'status',
      type: 'status',
      title: 'status',
      visibility: 'public',
      layout: { x: 9, y: 0, w: 3, h: 7 },
      data: { lines: [] },
    },
    {
      id: 'about',
      type: 'about',
      title: 'about',
      visibility: 'public',
      layout: { x: 0, y: 7, w: 3, h: 11 },
      data: {
        body: [
          '# about',
          '',
          'A short introduction goes here. Edit it from the admin panel.',
          '',
          '## stack',
          '',
          '- TypeScript, React, Node',
          '- Rust, Linux',
        ].join('\n'),
      },
    },
    {
      id: 'contact',
      type: 'contact',
      title: 'contact',
      visibility: 'public',
      layout: { x: 9, y: 7, w: 3, h: 11 },
      data: {
        email: 'you@example.com',
        note: '',
        socials: [
          { id: 's1', label: 'github', handle: '@fulltrust', url: 'https://github.com/', visibility: 'public' },
          { id: 's2', label: 'mastodon', handle: '@fulltrust', url: 'https://example.social/', visibility: 'public' },
        ],
      },
    },
    {
      id: 'projects',
      type: 'projects',
      title: 'projects',
      visibility: 'public',
      layout: { x: 0, y: 18, w: 6, h: 10 },
      data: {
        items: [
          {
            id: 'p1',
            title: 'Project One',
            summary: 'One or two sentences on what it does and why it matters.',
            tags: ['typescript', 'react'],
            links: [{ label: 'source', url: 'https://github.com/' }],
            year: '2026',
            status: 'active',
            visibility: 'public',
          },
          {
            id: 'p2',
            title: 'Project Two',
            summary: 'A command-line tool. Replace with a real project.',
            tags: ['rust', 'cli'],
            links: [],
            year: '2025',
            status: 'archived',
            visibility: 'public',
          },
          {
            id: 'p3',
            title: 'flora.exe',
            summary: 'Real-time 3D flowers rendered as ASCII with a z-buffer and half-Lambert shading.',
            tags: ['canvas', 'graphics'],
            links: [{ label: 'live', url: '/' }],
            year: '2026',
            status: 'shipped',
            visibility: 'public',
          },
        ],
      },
    },
    {
      id: 'links',
      type: 'links',
      title: 'bookmarks',
      visibility: 'public',
      layout: { x: 6, y: 18, w: 3, h: 10 },
      data: {
        groups: [
          {
            id: 'g1',
            name: 'tools',
            links: [
              { id: 'l1', label: 'MDN', url: 'https://developer.mozilla.org/', glyph: '[md]', visibility: 'public' },
              { id: 'l2', label: 'Can I use', url: 'https://caniuse.com/', glyph: '[ci]', visibility: 'public' },
            ],
          },
          {
            id: 'g2',
            name: 'reading',
            links: [
              { id: 'l3', label: 'Hacker News', url: 'https://news.ycombinator.com/', glyph: '[hn]', visibility: 'public' },
              { id: 'l4', label: 'Lobsters', url: 'https://lobste.rs/', glyph: '[lb]', visibility: 'public' },
            ],
          },
        ],
      },
    },
    {
      id: 'flower-a',
      type: 'flower',
      title: 'lotus',
      visibility: 'public',
      layout: { x: 9, y: 18, w: 3, h: 5 },
      data: { species: 'lotus' },
    },
    {
      id: 'files',
      type: 'files',
      title: 'files',
      visibility: 'public',
      layout: { x: 9, y: 23, w: 3, h: 5 },
      data: {
        items: [{ id: 'f1', name: 'readme.txt', url: '/files/readme.txt', size: 52, visibility: 'public' }],
      },
    },
    {
      id: 'notes',
      type: 'notes',
      title: 'notes',
      visibility: 'public',
      layout: { x: 0, y: 28, w: 8, h: 7 },
      data: {
        items: [
          {
            id: 'n1',
            title: 'first note',
            body: 'Notes are short markdown entries. Mark one private to keep it to yourself.',
            updatedAt: '2026-12-02T00:00:00Z',
            visibility: 'public',
          },
          {
            id: 'n2',
            title: 'todo',
            body: '- [x] flower renderer\n- [ ] admin panel\n- [ ] deploy',
            updatedAt: '2026-12-02T00:00:00Z',
            visibility: 'public',
          },
        ],
      },
    },
    {
      id: 'flower-b',
      type: 'flower',
      title: 'ember',
      visibility: 'public',
      layout: { x: 8, y: 28, w: 4, h: 7 },
      data: { species: 'ember' },
    },
  ],
};
