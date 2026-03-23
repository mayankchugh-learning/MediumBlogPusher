import { marked } from 'marked';

marked.setOptions({ gfm: true, breaks: false });

/** Convert a heading string to a URL-safe filename slug */
export function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/[\s]+/g, '-')
    .replace(/-+/g, '-')
    .substring(0, 80) || 'blog-post';
}

/** Extract the first H1 from Markdown (or fall back to 'Blog Post') */
export function extractTitle(markdown) {
  const match = markdown.match(/^#\s+(.+)$/m);
  return match ? match[1].replace(/\*\*/g, '').trim() : 'Blog Post';
}

/** Inline CSS that mimics Medium's reading typography */
const MEDIUM_CSS = `
  *, *::before, *::after { box-sizing: border-box; }

  body {
    margin: 0;
    padding: 2rem 1rem 4rem;
    background: #fafafa;
    font-family: Georgia, 'Times New Roman', Times, serif;
    font-size: 18px;
    line-height: 1.85;
    color: #292929;
  }

  article {
    max-width: 740px;
    margin: 0 auto;
  }

  h1 {
    font-size: 2.2rem;
    font-weight: 700;
    line-height: 1.2;
    margin: 1.5rem 0 0.75rem;
    letter-spacing: -0.02em;
    color: #111;
  }

  h2 {
    font-size: 1.6rem;
    font-weight: 700;
    line-height: 1.3;
    margin: 2rem 0 0.75rem;
    letter-spacing: -0.01em;
    color: #111;
  }

  h3 {
    font-size: 1.25rem;
    font-weight: 600;
    line-height: 1.4;
    margin: 1.5rem 0 0.5rem;
    color: #111;
  }

  h4, h5, h6 {
    font-weight: 600;
    margin: 1.25rem 0 0.5rem;
    color: #111;
  }

  p { margin: 0 0 1.25rem; }

  a { color: #1a8917; text-decoration: underline; }
  a:hover { color: #117b11; }

  strong { font-weight: 700; }
  em { font-style: italic; }

  blockquote {
    border-left: 4px solid #292929;
    padding-left: 1.5rem;
    margin: 1.5rem 0;
    font-style: italic;
    color: #555;
  }

  pre {
    background: #f5f5f5;
    border: 1px solid #e0e0e0;
    border-radius: 4px;
    padding: 1.25rem;
    overflow-x: auto;
    margin: 1.5rem 0;
    font-size: 0.875rem;
    line-height: 1.6;
  }

  code {
    font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
    font-size: 0.875em;
    background: #f5f5f5;
    padding: 0.15em 0.35em;
    border-radius: 3px;
    border: 1px solid #e0e0e0;
  }

  pre code {
    background: none;
    border: none;
    padding: 0;
    font-size: inherit;
  }

  ul, ol {
    padding-left: 2rem;
    margin: 0 0 1.25rem;
  }

  li { margin-bottom: 0.4rem; }

  hr {
    border: none;
    border-top: 1px solid #e0e0e0;
    margin: 2rem 0;
  }

  img {
    max-width: 100%;
    height: auto;
    display: block;
    margin: 1.5rem auto;
    border-radius: 4px;
  }

  table {
    border-collapse: collapse;
    width: 100%;
    margin: 1.5rem 0;
    font-size: 0.95em;
  }

  th, td {
    border: 1px solid #ddd;
    padding: 0.6rem 0.9rem;
    text-align: left;
  }

  th { background: #f0f0f0; font-weight: 600; }
  tr:nth-child(even) { background: #fafafa; }

  /* Medium-style footer note */
  .generated-by {
    margin-top: 4rem;
    padding-top: 1.5rem;
    border-top: 1px solid #e0e0e0;
    font-size: 0.8rem;
    color: #aaa;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    font-style: normal;
  }
`.trim();

/** Generate a complete standalone HTML file from Markdown */
export function generateHtml(markdown) {
  const htmlBody = marked.parse(markdown);
  const title = extractTitle(markdown);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <style>
${MEDIUM_CSS}
  </style>
</head>
<body>
  <article>
${htmlBody}
    <p class="generated-by">
      Formatted with Medium Blog Publisher · Imported via medium.com/p/import
    </p>
  </article>
</body>
</html>`;
}

/** Trigger a browser download of the generated HTML */
export function downloadHtml(markdown) {
  const html = generateHtml(markdown);
  const title = extractTitle(markdown);
  const filename = `${slugify(title)}.html`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();

  // Cleanup
  setTimeout(() => {
    URL.revokeObjectURL(url);
    document.body.removeChild(a);
  }, 100);
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
