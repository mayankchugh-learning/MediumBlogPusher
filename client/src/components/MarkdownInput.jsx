const CHAR_LIMIT = 100_000;

const PLACEHOLDER = `# My Blog Title

Paste your raw Markdown here...

## Introduction

A paragraph or two about what this post covers.

## Main Content

Your sections, code blocks, lists, etc.

\`\`\`python
def hello():
    print("Hello, Medium!")
\`\`\`
`;

export default function MarkdownInput({ value, onChange, onImprove, isLoading }) {
  const charCount = value.length;
  const overLimit = charCount > CHAR_LIMIT;
  const isEmpty = value.trim().length === 0;
  const canImprove = !isEmpty && !overLimit && !isLoading;

  const pct = Math.min((charCount / CHAR_LIMIT) * 100, 100);
  const barColor = overLimit ? '#f85149' : pct > 80 ? '#d29922' : '#3fb950';

  return (
    <section>
      <div className="flex items-center justify-between mb-2">
        <label className="text-sm font-semibold" style={{ color: '#e6edf3' }}>
          Step 1 — Paste your Markdown
        </label>
        <span
          className="text-xs font-mono"
          style={{ color: overLimit ? '#f85149' : '#8b949e' }}
        >
          {charCount.toLocaleString()} / {CHAR_LIMIT.toLocaleString()} chars
        </span>
      </div>

      {/* Character progress bar */}
      <div
        className="h-0.5 rounded-full mb-2 overflow-hidden"
        style={{ backgroundColor: '#21262d' }}
      >
        <div
          className="h-full rounded-full transition-all duration-150"
          style={{ width: `${pct}%`, backgroundColor: barColor }}
        />
      </div>

      <div
        className="rounded-lg overflow-hidden"
        style={{ border: '1px solid #30363d', backgroundColor: '#161b22' }}
      >
        {/* Editor toolbar */}
        <div
          className="px-3 py-2 flex items-center gap-1.5 text-xs"
          style={{ backgroundColor: '#0d1117', borderBottom: '1px solid #30363d', color: '#8b949e' }}
        >
          <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: '#f85149' }} />
          <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: '#ffbd2e' }} />
          <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: '#27c93f' }} />
          <span className="ml-2 font-mono">input.md</span>
        </div>

        <textarea
          className="w-full resize-none font-mono text-sm focus:outline-none p-4"
          style={{
            backgroundColor: '#161b22',
            color: '#e6edf3',
            minHeight: '320px',
            caretColor: '#3fb950',
            lineHeight: '1.7',
          }}
          placeholder={PLACEHOLDER}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={isLoading}
          spellCheck={false}
          aria-label="Markdown input"
        />
      </div>

      {overLimit && (
        <p className="text-xs mt-1" style={{ color: '#f85149' }}>
          Content exceeds the 100,000 character limit. Please shorten it before improving.
        </p>
      )}

      <div className="mt-4 flex gap-3 flex-wrap">
        <button
          onClick={onImprove}
          disabled={!canImprove}
          className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200"
          style={{
            backgroundColor: canImprove ? '#238636' : '#21262d',
            color: canImprove ? '#fff' : '#484f58',
            border: `1px solid ${canImprove ? '#2ea043' : '#30363d'}`,
            cursor: canImprove ? 'pointer' : 'not-allowed',
            boxShadow: canImprove ? '0 1px 0 rgba(63,185,80,0.1)' : 'none',
          }}
          onMouseEnter={(e) => {
            if (canImprove) e.currentTarget.style.backgroundColor = '#2ea043';
          }}
          onMouseLeave={(e) => {
            if (canImprove) e.currentTarget.style.backgroundColor = '#238636';
          }}
        >
          {isLoading ? (
            <>
              <Spinner />
              Improving…
            </>
          ) : (
            <>
              <span>✨</span>
              Improve Formatting
            </>
          )}
        </button>

        {value.length > 0 && !isLoading && (
          <button
            onClick={() => {
              if (typeof window !== 'undefined') {
                navigator.clipboard.writeText('').catch(() => {});
              }
            }}
            style={{ display: 'none' }} // spacer slot — kept for potential paste button
          />
        )}

        <p className="text-xs self-center" style={{ color: '#6e7681' }}>
          {isEmpty
            ? 'Paste Markdown above to get started'
            : isLoading
            ? 'Claude is reading your content…'
            : `${charCount.toLocaleString()} characters ready to improve`}
        </p>
      </div>
    </section>
  );
}

function Spinner() {
  return (
    <svg
      className="animate-spin"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
    >
      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
    </svg>
  );
}
