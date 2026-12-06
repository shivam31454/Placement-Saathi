import React, { useEffect, useState } from 'react';

const TERMINAL_LINES = [
  { parts: [{ cls: 'ide-p', text: '$' }, { text: ' saathi analyze --leetcode aman_dev' }] },
  { parts: [{ cls: 'ide-d', text: 'reading 214 solved problems…' }] },
  { parts: [] },
  { parts: [{ cls: 'ide-k', text: 'topic                 strength' }] },
  { parts: [{ text: 'arrays                ' }, { cls: 'ide-ok', text: '████████░░ 8/10' }] },
  { parts: [{ text: 'trees                 ' }, { cls: 'ide-w', text: '█████░░░░░ 5/10' }] },
  { parts: [{ text: 'dynamic programming   ' }, { cls: 'ide-bad', text: '██░░░░░░░░ 2/10  weak' }] },
  { parts: [] },
  { parts: [{ cls: 'ide-v', text: 'next up:' }, { text: ' Coin Change ' }, { cls: 'ide-w', text: '(Medium)' }] },
  { parts: [{ cls: 'ide-p', text: '$' }, { text: ' saathi interview --with sarah' }] },
  { parts: [{ cls: 'ide-ok', text: 'session started.' }, { text: ' recording on' }] },
];

export default function TerminalPreview() {
  const [visibleCount, setVisibleCount] = useState(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return TERMINAL_LINES.length;
    }
    return 0;
  });

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (media.matches) return;

    let timerId;
    let current = 0;

    const tick = () => {
      if (current >= TERMINAL_LINES.length) return;
      current += 1;
      setVisibleCount(current);
      if (current < TERMINAL_LINES.length) {
        timerId = setTimeout(tick, current === 1 ? 500 : 600);
      }
    };

    timerId = setTimeout(tick, 500);

    return () => {
      if (timerId) clearTimeout(timerId);
    };
  }, []);

  return (
    <div className="ide-win" aria-label="Terminal preview">
      <div className="ide-wbar">
        <i aria-hidden="true" />
        <i aria-hidden="true" />
        <i aria-hidden="true" />
        <span>terminal</span>
      </div>
      <div className="ide-term" aria-live="off">
        {TERMINAL_LINES.slice(0, visibleCount).map((line, lineIdx) => (
          <div key={lineIdx} className="ide-term-line">
            {line.parts.map((part, partIdx) =>
              part.cls ? (
                <span key={partIdx} className={part.cls}>
                  {part.text}
                </span>
              ) : (
                <React.Fragment key={partIdx}>{part.text}</React.Fragment>
              )
            )}
          </div>
        ))}
        <div>
          <span className="ide-cur" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
