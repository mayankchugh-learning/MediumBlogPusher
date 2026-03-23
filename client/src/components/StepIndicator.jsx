const STEPS = [
  { number: 1, label: 'Paste Markdown', description: 'Add your raw .md content' },
  { number: 2, label: 'AI Formats', description: 'Claude improves structure & style' },
  { number: 3, label: 'Publish', description: 'Copy or export to Medium' },
];

export default function StepIndicator({ currentStep }) {
  return (
    <div className="mb-8">
      <div className="flex items-center justify-between relative">
        {/* Connecting line */}
        <div
          className="absolute left-0 right-0 h-px top-5 z-0"
          style={{ backgroundColor: '#30363d' }}
        />
        {/* Active line segment */}
        <div
          className="absolute left-0 h-px top-5 z-0 transition-all duration-500"
          style={{
            backgroundColor: '#3fb950',
            width: currentStep === 1 ? '0%' : currentStep === 2 ? '50%' : '100%',
          }}
        />

        {STEPS.map((step) => {
          const isDone = currentStep > step.number;
          const isActive = currentStep === step.number;

          return (
            <div key={step.number} className="flex flex-col items-center z-10" style={{ flex: 1 }}>
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300"
                style={{
                  backgroundColor: isDone
                    ? '#238636'
                    : isActive
                    ? '#0d1117'
                    : '#161b22',
                  border: `2px solid ${isDone || isActive ? '#3fb950' : '#30363d'}`,
                  color: isDone ? '#fff' : isActive ? '#3fb950' : '#8b949e',
                  boxShadow: isActive ? '0 0 0 4px rgba(63,185,80,0.15)' : 'none',
                }}
              >
                {isDone ? '✓' : step.number}
              </div>
              <div className="mt-2 text-center">
                <div
                  className="text-xs font-semibold"
                  style={{ color: isActive ? '#3fb950' : isDone ? '#56d364' : '#8b949e' }}
                >
                  {step.label}
                </div>
                <div
                  className="text-xs mt-0.5 hidden sm:block"
                  style={{ color: '#6e7681' }}
                >
                  {step.description}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Loading pulse for step 2 */}
      {currentStep === 2 && (
        <div className="mt-4 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm"
            style={{ backgroundColor: '#161b22', border: '1px solid #238636', color: '#3fb950' }}>
            <span className="inline-block w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: '#3fb950' }} />
            Claude is improving your markdown…
          </div>
        </div>
      )}
    </div>
  );
}
