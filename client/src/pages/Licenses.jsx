import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Scale } from 'lucide-react';
import { PageHeader, ThemeToggle, Window } from '../components/ui';

const LICENSES = [
  {
    filename: 'rocketbox-avatars.license',
    project: 'Microsoft Rocketbox Avatar Library (female.glb, male.glb)',
    models: 'female.glb (Business Female 04) · male.glb (Business Male 01)',
    text: `The avatars in this folder are from the Microsoft Rocketbox avatar library
(https://github.com/microsoft/Microsoft-Rocketbox), converted to GLB (meshopt-compressed)
with their Oculus visemes and ARKit blend shapes kept:

  female.glb  Rocketbox business female 04
  male.glb    Rocketbox business male 01

They are used and redistributed under the MIT License below.

MIT License

Copyright (c) 2020 Microsoft

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`,
  },
  {
    filename: 'talking-avatar-sdk.license',
    project: 'InterviewFlowAI Talking Avatar (@interviewflowai/talking-avatar)',
    models: 'Rocketbox GLB conversions & reference viseme/expression architecture',
    text: `MIT License

Copyright (c) 2026 InterviewFlowAI (https://interviewflowai.com)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`,
  },
];

export default function Licenses() {
  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      <header
        aria-label="Licenses topbar"
        className="sticky top-0 z-40 h-[60px] border-b border-line bg-[var(--bg)] px-4 sm:px-6 flex items-center justify-between gap-3"
      >
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-line bg-panel-2 font-mono text-xs text-muted hover:text-ink hover:border-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>&lt; home</span>
        </Link>
        <ThemeToggle variant="inline" />
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        <PageHeader
          eyebrow="// legal.notices"
          title="Third-party licenses"
          description="Open-source 3D avatar assets and SDK notices distributed with Placement Saathi."
        />

        <div className="space-y-6">
          {LICENSES.map((entry) => (
            <Window
              key={entry.filename}
              filename={entry.filename}
              headerRight={<Scale className="w-4 h-4 text-accent" aria-hidden="true" />}
              padding="lg"
            >
              <div className="space-y-3">
                <div>
                  <h2 className="font-sans text-lg font-bold text-ink">{entry.project}</h2>
                  <p className="font-mono text-xs text-muted mt-0.5">{entry.models}</p>
                </div>
                <pre className="p-4 rounded-lg bg-panel-2 border border-line font-mono text-xs text-ink whitespace-pre-wrap leading-relaxed overflow-x-auto">
                  {entry.text}
                </pre>
              </div>
            </Window>
          ))}
        </div>
      </main>
    </div>
  );
}
