import { useState } from 'react';
import { downloadHtml } from '../utils/htmlExport.js';

const STEPS = [
  {
    n: 1,
    icon: '⬇️',
    title: 'Download the HTML file',
    detail: 'Click "Download HTML" below to save a styled, standalone .html file.',
  },
  {
    n: 2,
    icon: '🚀',
    title: 'Upload to Netlify Drop',
    detail: (
      <>
        Go to{' '}
        <a
          href="https://app.netlify.com/drop"
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: '#3fb950', textDecoration: 'underline' }}
        >
          app.netlify.com/drop
        </a>{' '}
        and drag your HTML file. You get a free public URL in ~30 seconds — no account needed.
      </>
    ),
  },
  {
    n: 3,
    icon: '📎',
    title: 'Copy the Netlify URL',
    detail: 'Copy the URL Netlify gives you (e.g. https://random-name.netlify.app).',
  },
  {
    n: 4,
    icon: '🔗',
    title: 'Import into Medium',
    detail: (
      <>
        Go to{' '}
        <a
          href="https://medium.com/p/import"
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: '#3fb950', textDecoration: 'underline' }}
        >
          medium.com/p/import
        </a>{' '}
        and paste your Netlify URL. Medium imports the article with full formatting.
      </>
    ),
  },
];

export default function OptionB({ improvedMarkdown, renderedHtml }) {
  const [previewMode, setPreviewMode] = useState('preview'); // 'preview' | 'html'
  const [downloaded, setDownloaded] = useState(false);

  const handleDownload = () => {
    downloadHtml(improvedMarkdown);
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 3000);
  };

  return (
    <div
      className="rounded-b-lg rounded-tr-lg p-6 fade-in"
      style={{ backgroundColor: '#161b22', border: '1px solid #30363d', borderTop: 'none' }}
    >
      {/* Step-by-step instructions */}
      <div className="mb-6">
        <h3 className="text-sm font-semibold mb-3" style={{ color: '#e6edf3' }}>
          How to import into Medium
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {STEPS.map((s) => (
            <div
              key={s.n}
              className="flex gap-3 p-3 rounded-lg"
              style={{ backgroundColor: '#0d1117', border: '1px solid #21262d' }}
            >
              <div
                className="flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
                style={{ backgroundColor: '#238636', color: '#fff' }}
              >
                {s.n}
              </div>
              <div>
                <div className="text-sm font-medium mb-0.5" style={{ color: '#e6edf3' }}>
                  {s.icon} {s.title}
                </div>
                <div className="text-xs leading-relaxed" style={{ color: '#8b949e' }}>
                  {s.detail}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Preview / HTML source toggle */}
      <div className="mb-3 flex items-center gap-3">
        <span className="text-sm font-semibold" style={{ color: '#e6edf3' }}>
          Preview
        </span>
        <div
          className="flex rounded-md overflow-hidden text-xs"
          style={{ border: '1px solid #30363d' }}
        >
          {[
            { id: 'preview', label: 'Rendered' },
            { id: 'html', label: 'HTML source' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setPreviewMode(tab.id)}
              className="px-3 py-1 transition-colors"
              style={{
                backgroundColor: previewMode === tab.id ? '#238636' : '#161b22',
                color: previewMode === tab.id ? '#fff' : '#8b949e',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <span className="text-xs" style={{ color: '#6e7681' }}>
          This is exactly how your article will look on Medium
        </span>
      </div>

      <div
        className="rounded-lg overflow-hidden mb-6"
        style={{ border: '1px solid #30363d', maxHeight: '520px', overflowY: 'auto' }}
      >
        {previewMode === 'preview' ? (
          <div
            className="medium-preview p-8"
            style={{ backgroundColor: '#fff', maxWidth: '740px', margin: '0 auto' }}
            dangerouslySetInnerHTML={{ __html: renderedHtml }}
          />
        ) : (
          <pre
            className="p-4 text-xs font-mono overflow-x-auto"
            style={{ backgroundColor: '#0d1117', color: '#e6edf3', margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}
          >
            {renderedHtml}
          </pre>
        )}
      </div>

      {/* Action buttons */}
      <div className="flex gap-3 flex-wrap">
        <button
          onClick={handleDownload}
          className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200"
          style={{
            backgroundColor: downloaded ? '#238636' : '#21262d',
            color: downloaded ? '#fff' : '#e6edf3',
            border: `1px solid ${downloaded ? '#2ea043' : '#30363d'}`,
            cursor: 'pointer',
          }}
          onMouseEnter={(e) => {
            if (!downloaded) e.currentTarget.style.borderColor = '#8b949e';
          }}
          onMouseLeave={(e) => {
            if (!downloaded) e.currentTarget.style.borderColor = '#30363d';
          }}
        >
          {downloaded ? (
            <>
              <span>✓</span>
              Downloaded!
            </>
          ) : (
            <>
              <span>⬇️</span>
              Download HTML
            </>
          )}
        </button>

        <a
          href="https://app.netlify.com/drop"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors"
          style={{
            backgroundColor: 'transparent',
            color: '#3fb950',
            border: '1px solid #238636',
            textDecoration: 'none',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#0d2818'; }}
          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
        >
          <span>🚀</span>
          Netlify Drop ↗
        </a>

        <a
          href="https://medium.com/p/import"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors"
          style={{
            backgroundColor: 'transparent',
            color: '#8b949e',
            border: '1px solid #30363d',
            textDecoration: 'none',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.color = '#e6edf3'; e.currentTarget.style.borderColor = '#8b949e'; }}
          onMouseLeave={(e) => { e.currentTarget.style.color = '#8b949e'; e.currentTarget.style.borderColor = '#30363d'; }}
        >
          <span>🔗</span>
          Medium Import ↗
        </a>
      </div>

      {downloaded && (
        <p className="text-xs mt-3 fade-in" style={{ color: '#56d364' }}>
          ✓ HTML file downloaded! Drag it to Netlify Drop to get a public URL, then import it into Medium.
        </p>
      )}
    </div>
  );
}
