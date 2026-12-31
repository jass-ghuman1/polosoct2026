const MARKDOWN_404 = `# Page not found

That URL is not a page on poloslounge.com.

- [Homepage](https://poloslounge.com/)
- [Sitemap](https://poloslounge.com/sitemap.xml)
- [llms.txt](https://poloslounge.com/llms.txt)
- [Agent instructions](https://poloslounge.com/agents.md)
`;

function wantsMarkdown(accept: string | null): boolean {
  if (!accept) return false;
  return accept.toLowerCase().includes('text/markdown');
}

function markdownPath(pathname: string): string | null {
  if (pathname === '/' || pathname === '/index.html') return '/index.md';
  if (pathname.endsWith('.md') || pathname.endsWith('.txt') || pathname.endsWith('.xml')) return null;
  if (pathname.startsWith('/_astro/') || pathname.startsWith('/assets/') || pathname.startsWith('/.netlify/')) return null;
  const clean = pathname.replace(/\/$/, '') || '/';
  if (clean === '/') return '/index.md';
  if (/\.[a-z0-9]+$/i.test(clean)) return null;
  return `${clean}.md`;
}

function withVary(response: Response): Response {
  const headers = new Headers(response.headers);
  const vary = headers.get('Vary');
  if (!vary) headers.set('Vary', 'Accept');
  else if (!/\bAccept\b/i.test(vary)) headers.set('Vary', `${vary}, Accept`);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function markdownResponse(body: string, status = 200): Response {
  return new Response(body, {
    status,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      Vary: 'Accept',
      'Cache-Control': 'public, max-age=0, must-revalidate',
    },
  });
}

export default async (request: Request, context: { next: (request?: Request) => Promise<Response> }) => {
  const url = new URL(request.url);
  const accept = request.headers.get('accept');
  const markdown = wantsMarkdown(accept);

  if (url.pathname.endsWith('.md') || url.pathname === '/llms.txt' || url.pathname === '/agents.md') {
    const res = await context.next();
    const headers = new Headers(res.headers);
    if (url.pathname.endsWith('.md') || url.pathname === '/agents.md') {
      headers.set('Content-Type', 'text/markdown; charset=utf-8');
    }
    headers.set('Vary', 'Accept');
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
  }

  if (markdown) {
    const target = markdownPath(url.pathname);
    if (target) {
      const mdRes = await context.next(new Request(new URL(target, url.origin), request));
      if (mdRes.ok) {
        const body = await mdRes.text();
        if (body.trim()) return markdownResponse(body, 200);
      }
    }
    const htmlRes = await context.next();
    if (htmlRes.status === 404) return markdownResponse(MARKDOWN_404, 404);
    return withVary(htmlRes);
  }

  const res = await context.next();
  if (res.status === 404 && markdown) return markdownResponse(MARKDOWN_404, 404);
  return withVary(res);
};

export const config = {
  path: '/*',
  excludedPath: ['/_astro/*', '/assets/*', '/.netlify/*'],
};
