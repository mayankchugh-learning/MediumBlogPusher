import { useState, useMemo } from 'react';
import { marked } from 'marked';
import StepIndicator from './components/StepIndicator.jsx';
import MarkdownInput from './components/MarkdownInput.jsx';
import OptionA from './components/OptionA.jsx';
import OptionB from './components/OptionB.jsx';

// Configure marked for GitHub-flavoured markdown
marked.setOptions({ gfm: true, breaks: false });

const API_BASE = import.meta.env.VITE_API_URL || '';

export default function App() {
  const [inputMd, setInputMd] = useState('');
  const [improvedMd, setImprovedMd] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('A');

  const renderedHtml = useMemo(
    () => (improvedMd ? marked.parse(improvedMd) : ''),
    [improvedMd]
  );

  const currentStep = isLoading ? 2 : improvedMd ? 3 : 1;

  const handleImprove = async () => {
    const trimmed = inputMd.trim();
    if (!trimmed) {
      setError('Please paste some Markdown content before improving.');
      return;
    }
    setIsLoading(true);
    setError('');
    setImprovedMd('');

    try {
      const res = await fetch(`${API_BASE}/api/improve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markdown: trimmed }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || `Server error ${res.status}`);
      }

      setImprovedMd(data.improved);
    } catch (err) {
      if (err.name === 'TypeError' && err.message.includes('fetch')) {
        setError('Cannot reach the server. Make sure the backend is running on port 3001.');
      } else {
        setError(err.message || 'Something went wrong. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setInputMd('');
    setImprovedMd('');
    setError('');
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: '#0d1117' }}>
      {/* ── Header ── */}
      <header className="border-b" style={{ borderColor: '#30363d', backgroundColor: '#161b22' }}>
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold" style={{ color: '#3fb950' }}>
              <span className="font-mono mr-2 opacity-60">$</span>
              Medium Blog Publisher
            </h1>
            <p className="text-xs mt-0.5" style={{ color: '#8b949e' }}>
              AI-powered Markdown formatter → publish to Medium
            </p>
          </div>
          <span
            className="text-xs px-2 py-1 rounded font-mono"
            style={{ backgroundColor: '#0d1117', color: '#3fb950', border: '1px solid #238636' }}
          >
            claude-haiku-4-5
          </span>
        </div>
      </header>

      {/* ── Main ── */}
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-8">
        <StepIndicator currentStep={currentStep} />

        {/* Input */}
        <MarkdownInput
          value={inputMd}
          onChange={setInputMd}
          onImprove={handleImprove}
          isLoading={isLoading}
        />

        {/* Error banner */}
        {error && (
          <div
            className="mt-4 px-4 py-3 rounded-lg text-sm flex items-start gap-3"
            style={{ backgroundColor: '#2d1111', border: '1px solid #8b1a1a', color: '#fca5a5' }}
          >
            <span className="text-lg leading-none">⚠</span>
            <span>{error}</span>
          </div>
        )}

        {/* Output section */}
        {improvedMd && (
          <div className="mt-8 fade-in">
            {/* Tab bar */}
            <div className="flex gap-2 mb-0" style={{ borderBottom: '1px solid #30363d' }}>
              {[
                { id: 'A', label: 'Option A — Format & Copy', icon: '📋' },
                { id: 'B', label: 'Option B — HTML Import', icon: '🌐' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className="px-4 py-2 text-sm font-medium transition-colors relative"
                  style={{
                    color: activeTab === tab.id ? '#3fb950' : '#8b949e',
                    borderBottom: activeTab === tab.id ? '2px solid #3fb950' : '2px solid transparent',
                    marginBottom: '-1px',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    borderBottomWidth: '2px',
                    borderBottomStyle: 'solid',
                    borderBottomColor: activeTab === tab.id ? '#3fb950' : 'transparent',
                  }}
                >
                  <span className="mr-1.5">{tab.icon}</span>
                  {tab.label}
                </button>
              ))}

              {/* Reset button */}
              <button
                onClick={handleReset}
                className="ml-auto px-3 py-1 text-xs rounded transition-colors self-center mb-1"
                style={{
                  color: '#8b949e',
                  backgroundColor: 'transparent',
                  border: '1px solid #30363d',
                  cursor: 'pointer',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.color = '#e6edf3'; e.currentTarget.style.borderColor = '#8b949e'; }}
                onMouseLeave={(e) => { e.currentTarget.style.color = '#8b949e'; e.currentTarget.style.borderColor = '#30363d'; }}
              >
                ↺ Start over
              </button>
            </div>

            <div className="fade-in">
              {activeTab === 'A' ? (
                <OptionA improvedMarkdown={improvedMd} />
              ) : (
                <OptionB improvedMarkdown={improvedMd} renderedHtml={renderedHtml} />
              )}
            </div>
          </div>
        )}
      </main>

      {/* ── Footer ── */}
      <footer
        className="text-center text-xs py-4 px-4"
        style={{ color: '#8b949e', borderTop: '1px solid #21262d' }}
      >
        Your Medium integration token is not needed — this app works without API access
      </footer>
    </div>
  );
}
