import React, { useState, useEffect } from 'react';
import { X, ArrowRight, Check } from 'lucide-react';
import Button from '../ui/Button';

const steps = [
  {
    target: 'body',
    title: 'Welcome to Placement Saathi',
    content:
      'Take a quick tour of your workspace to see where mock interviews, practice modules, and resume checks live.',
  },
  {
    target: '[data-tour="mock-interview"]',
    title: 'AI mock interviews',
    content:
      'Practice spoken and typed interviews with follow-up questions and session recording.',
  },
  {
    target: '[data-tour="learning"]',
    title: 'Learning and practice',
    content:
      'Read structured notes across DBMS, OS, CN, and DSA, then test yourself with practice sets.',
  },
  {
    target: '[data-tour="scan-resume"]',
    title: 'ATS resume scanner',
    content:
      'Upload your PDF resume and compare it against a job description to spot missing keywords.',
  },
];

const OnboardingTour = ({ onComplete }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [targetRect, setTargetRect] = useState(null);

  useEffect(() => {
    const step = steps[currentStep];
    const frameId = window.requestAnimationFrame(() => {
      if (step.target === 'body') {
        setTargetRect(null);
        return;
      }

      const element = document.querySelector(step.target);
      if (element) {
        const rect = element.getBoundingClientRect();
        setTargetRect({
          top: rect.top + window.scrollY,
          left: rect.left + window.scrollX,
          width: rect.width,
          height: rect.height,
        });
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        setTargetRect(null);
      }
    });

    return () => window.cancelAnimationFrame(frameId);
  }, [currentStep]);

  const handleComplete = () => {
    setIsVisible(false);
    localStorage.setItem('onboarding_completed', 'true');
    if (onComplete) onComplete();
  };

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep((prev) => prev + 1);
    } else {
      handleComplete();
    }
  };

  if (!isVisible) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Workspace onboarding tour"
      className="ide-app fixed inset-0 z-[100] overflow-hidden"
    >
      <div className="absolute inset-0 bg-canvas/75" aria-hidden="true" />

      {targetRect && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: targetRect.top - 4,
            left: targetRect.left - 4,
            width: targetRect.width + 8,
            height: targetRect.height + 8,
            borderRadius: '12px',
            boxShadow: '0 0 0 9999px rgba(14, 18, 32, 0.72)',
            zIndex: 10,
          }}
          className="pointer-events-none border-2 border-accent"
        />
      )}

      <div
        style={{
          position: 'absolute',
          ...(targetRect
            ? {
                top: Math.min(
                  window.innerHeight - 260,
                  Math.max(16, targetRect.top + targetRect.height + 16)
                ),
                left: Math.max(16, Math.min(window.innerWidth - 340, targetRect.left)),
              }
            : { top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }),
        }}
        className="w-[320px] max-w-[90vw] z-50 bg-panel text-ink border border-line rounded-xl shadow-window overflow-hidden"
      >
        <div className="px-3.5 py-2.5 bg-panel-2 border-b border-line flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-line" aria-hidden="true" />
            <span className="w-2.5 h-2.5 rounded-full bg-line" aria-hidden="true" />
            <span className="w-2.5 h-2.5 rounded-full bg-line" aria-hidden="true" />
            <span className="ml-2 font-mono text-xs text-muted">onboarding.tour</span>
          </div>
          <button
            type="button"
            onClick={handleComplete}
            aria-label="Close onboarding tour"
            className="p-1 rounded text-muted hover:text-ink hover:bg-panel transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5">
          <div className="flex items-center gap-1.5 mb-3" aria-hidden="true">
            {steps.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-colors ${
                  i === currentStep ? 'w-5 bg-accent' : 'w-2 bg-line'
                }`}
              />
            ))}
          </div>

          <h3 className="font-sans text-lg font-bold text-ink mb-1.5">
            {steps[currentStep].title}
          </h3>
          <p className="font-sans text-sm text-muted leading-relaxed mb-5">
            {steps[currentStep].content}
          </p>

          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-xs text-muted">
              step {currentStep + 1} / {steps.length}
            </span>
            <Button onClick={handleNext} size="sm">
              {currentStep === steps.length - 1 ? 'Finish' : 'Next'}
              {currentStep === steps.length - 1 ? (
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OnboardingTour;
