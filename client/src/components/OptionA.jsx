import { useState } from 'react';

export default function OptionA({ improvedMarkdown }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(improvedMarkdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback for browsers that block clipboard access
      const ta = document.createElement('textarea');
      ta.value = improvedMarkdown;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div
      className="rounded-b-lg rounded-tr-lg p-6 fade-in"
      style={{ backgroundColor: '#161b22', border: '1px solid #30363d', borderTop: 'none' }}
    >
      {/* Instructions banner */}
      <div
        className="flex items-start gap-3 p-4 rounded-lg mb-6 text-sm"
        style={{ backgroundColor: '#0d2818', border: '1px solid #238636', color: '#56d364' }}
      >
        <span className="text-lg leading-none mt-0.5">💡</span>
        <div>
          <strong>How to use:</strong> Copy the improved Markdown below, then open Medium's editor
          and paste it in. Medium auto-renders Markdown headings, bold text, and code blocks.
        </div>
      </div>

      {/* Improved markdown display */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-semibold" style={{ color: '#e6edf3' }}>
            Improved Markdown
          </span>
          <span className="text-xs font-mono" style={{ color: '#8b949e' }}>
            {improvedMarkdown.length.toLocaleString()} chars
          </span>
        </div>

        <div
          className="rounded-lg overflow-hidden"
          style={{ border: '1px solid #30363d' }}
        >
          {/* Fake editor chrome */}
          <div
            className="px-3 py-2 flex items-center gap-1.5 text-xs"
            style={{ backgroundColor: '#0d1117', borderBottom: '1px solid #30363d', color: '#8b949e' }}
          >
            <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: '#f85149' }} />
            <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: '#ffbd2e' }} />
            <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: '#27c93f' }} />
            <span className="ml-2 font-mono">improved.md</span>
            <span className="ml-auto" style={{ color: '#3fb950' }}>✓ AI-formatted</span>
          </div>

          <textarea
            readOnly
            className="w-full resize-none font-mono text-sm focus:outline-none p-4"
            style={{
              backgroundColor: '#0d1117',
              color: '#e6edf3',
              minHeight: '320px',
              lineHeight: '1.7',
              cursor: 'text',
            }}
            value={improvedMarkdown}
            aria-label="Improved markdown output"
            onClick={(e) => e.target.select()}
          />
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex gap-3 flex-wrap">
        <button
          onClick={handleCopy}
          className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200"
          style={{
            backgroundColor: copied ? '#238636' : '#21262d',
            color: copied ? '#fff' : '#e6edf3',
            border: `1px solid ${copied ? '#2ea043' : '#30363d'}`,
            cursor: 'pointer',
          }}
          onMouseEnter={(e) => {
            if (!copied) e.currentTarget.style.borderColor = '#8b949e';
          }}
          onMouseLeave={(e) => {
            if (!copied) e.currentTarget.style.borderColor = '#30363d';
          }}
        >
          {copied ? (
            <>
              <span>✓</span>
              Copied!
            </>
          ) : (
            <>
              <span>📋</span>
              Copy Markdown
            </>
          )}
        </button>

        <a
          href="https://medium.com/new-story"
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
          <span>✍️</span>
          Open Medium Editor ↗
        </a>
      </div>

      {copied && (
        <p className="text-xs mt-3 fade-in" style={{ color: '#56d364' }}>
          ✓ Markdown copied to clipboard! Now paste it into Medium's editor (Ctrl+V / Cmd+V).
        </p>
      )}
    </div>
  );
}
