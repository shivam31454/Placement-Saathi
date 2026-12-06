import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import TerminalPreview from '../components/landing/TerminalPreview';
import VoiceWaveform from '../components/landing/VoiceWaveform';
import '../styles/ide-tokens.css';
import '../styles/landing-ide.css';

const getIsLightMode = () => {
  if (typeof window === 'undefined') return false;
  return (
    localStorage.getItem('theme') === 'light' &&
    !document.documentElement.classList.contains('dark')
  );
};

export default function LandingPage() {
  const [isLight, setIsLight] = useState(getIsLightMode);

  useEffect(() => {
    const syncTheme = () => setIsLight(getIsLightMode());
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    window.addEventListener('storage', syncTheme);
    return () => {
      observer.disconnect();
      window.removeEventListener('storage', syncTheme);
    };
  }, []);

  return (
    <div className={`ide-scope${isLight ? ' ide-light' : ''}`}>
      <header className="ide-header">
        <div className="ide-wrap">
          <a className="ide-logo" href="#top">
            <b>&gt;_</b>placement-saathi
          </a>
          <nav className="ide-nav" aria-label="Main">
            <a href="#interview">mock interview</a>
            <a href="#analysis">problem analysis</a>
            <a href="#ats">ats scanner</a>
          </nav>
          <div className="ide-header-actions">
            <Link className="ide-btn" to="/login">
              sign in
            </Link>
            <Link className="ide-btn go" to="/signup">
              start free
            </Link>
          </div>
        </div>
      </header>

      <main id="top">
        <div className="ide-wrap ide-hero">
          <div>
            <h1 className="ide-h1">
              Rehearse the interview. Practise what you’re <em>weak</em> at.
            </h1>
            <p className="ide-lead">
              An AI interviewer you can talk to, and a problem list built from your own LeetCode
              history, so every hour of practice goes where you’re losing marks.
            </p>
            <div className="ide-cta">
              <Link className="ide-btn go" to="/signup">
                Start practising free
              </Link>
              <a className="ide-btn" href="#interview">
                See how it works
              </a>
            </div>
          </div>
          <TerminalPreview />
        </div>

        <section className="ide-section" id="interview">
          <div className="ide-wrap ide-two">
            <div className="ide-txt">
              <p className="ide-tag">// ai mock interview</p>
              <h2 className="ide-h2">Talk to an interviewer that talks back.</h2>
              <p>
                Choose an interviewer, answer out loud or by typing, and get follow-up questions
                based on what you actually said. Your session is recorded so you can watch it back.
              </p>
              <ul>
                <li>
                  <Check className="ide-check-icon" aria-hidden="true" />
                  <span>Voice in, voice out, with a live transcript</span>
                </li>
                <li>
                  <Check className="ide-check-icon" aria-hidden="true" />
                  <span>Two interviewer styles: technical and senior HR</span>
                </li>
                <li>
                  <Check className="ide-check-icon" aria-hidden="true" />
                  <span>Replay and download your recording</span>
                </li>
              </ul>
            </div>
            <div className="ide-win">
              <div className="ide-wbar">
                <i aria-hidden="true" />
                <i aria-hidden="true" />
                <i aria-hidden="true" />
                <span>interview.session</span>
              </div>
              <div className="ide-body">
                <div className="ide-msg">
                  <small>sarah, senior hr</small>
                  Tell me about a project you’re proud of.
                </div>
                <VoiceWaveform />
                <div className="ide-msg me">
                  <small>you</small>
                  I built a placement prep app with the MERN stack and added JWT authentication…
                </div>
                <div className="ide-msg">
                  <small>sarah, senior hr</small>
                  How did you keep user sessions secure?
                </div>
                <div className="ide-fb">
                  <div>
                    clarity<b>8/10</b>
                  </div>
                  <div>
                    depth<b>6/10</b>
                  </div>
                  <div>
                    structure<b>7/10</b>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="ide-section" id="analysis">
          <div className="ide-wrap ide-two flip">
            <div className="ide-txt">
              <p className="ide-tag">// problem practice</p>
              <h2 className="ide-h2">We read your LeetCode history, then pick your next problems.</h2>
              <p>
                Link your account once. Placement Saathi scores every topic, finds the ones you’re
                weakest in, and recommends problems there, so you stop re-solving what you already
                know.
              </p>
              <ul>
                <li>
                  <Check className="ide-check-icon" aria-hidden="true" />
                  <span>Strength score for each topic, from strong to weak</span>
                </li>
                <li>
                  <Check className="ide-check-icon" aria-hidden="true" />
                  <span>Problems chosen from your weak topics</span>
                </li>
                <li>
                  <Check className="ide-check-icon" aria-hidden="true" />
                  <span>Progress chart over time, next to your test scores</span>
                </li>
              </ul>
            </div>
            <div className="ide-win">
              <div className="ide-wbar">
                <i aria-hidden="true" />
                <i aria-hidden="true" />
                <i aria-hidden="true" />
                <span>analysis.report</span>
              </div>
              <div className="ide-body">
                <div className="ide-row">
                  <span>Arrays</span>
                  <span className="ide-ok">8/10 strong</span>
                </div>
                <div className="ide-bar">
                  <i className="ide-bar-green" style={{ width: '80%' }} />
                </div>
                <div className="ide-row">
                  <span>Trees</span>
                  <span className="ide-w">5/10 average</span>
                </div>
                <div className="ide-bar">
                  <i className="ide-bar-amber" style={{ width: '50%' }} />
                </div>
                <div className="ide-row">
                  <span>Dynamic programming</span>
                  <span className="ide-bad">2/10 weak</span>
                </div>
                <div className="ide-bar">
                  <i className="ide-bar-pink" style={{ width: '20%' }} />
                </div>
                <div className="ide-sep" />
                <div className="ide-sublabel">recommended for dynamic programming</div>
                <div className="ide-prob">
                  Climbing Stairs <span className="ide-ok">Easy</span>
                </div>
                <div className="ide-prob">
                  Coin Change <span className="ide-w">Medium</span>
                </div>
                <div className="ide-prob">
                  Longest Increasing Subsequence <span className="ide-w">Medium</span>
                </div>
              </div>
            </div>
          </div>
          <div className="ide-wrap ide-steps">
            <div>
              <b>step 1</b>
              <p>Enter your LeetCode username.</p>
            </div>
            <div>
              <b>step 2</b>
              <p>Paste the code we give you into your LeetCode profile to prove it’s yours.</p>
            </div>
            <div>
              <b>step 3</b>
              <p>Verify. Your analysis appears on your dashboard.</p>
            </div>
          </div>
        </section>

        <section className="ide-section" id="ats">
          <div className="ide-wrap ide-two">
            <div className="ide-txt">
              <p className="ide-tag">// ats resume scanner</p>
              <h2 className="ide-h2">Find out what the ATS sees before the recruiter does.</h2>
              <p>
                Upload your resume as a PDF and paste a job description. You get a match score, the
                keywords you hit, and the ones you’re missing.
              </p>
            </div>
            <div className="ide-win">
              <div className="ide-wbar">
                <i aria-hidden="true" />
                <i aria-hidden="true" />
                <i aria-hidden="true" />
                <span>resume.scan</span>
              </div>
              <div className="ide-body">
                <div className="ide-row ide-row-top">
                  <span>match score</span>
                  <span className="ide-ok">78%</span>
                </div>
                <div className="ide-bar">
                  <i className="ide-bar-green" style={{ width: '78%' }} />
                </div>
                <div className="ide-sublabel ide-sublabel-spaced">matched</div>
                <div className="ide-keywords ide-ok">Python · SQL · React · Node.js</div>
                <div className="ide-sublabel ide-sublabel-spaced">missing</div>
                <div className="ide-keywords ide-bad">Docker · REST · CI/CD</div>
              </div>
            </div>
          </div>
        </section>

        <section className="ide-section">
          <div className="ide-wrap">
            <h2 className="ide-h2">And the rest of your prep.</h2>
            <div className="ide-more">
              <div>
                <h3>Timed mock tests</h3>
                <p>MCQ and coding rounds with a countdown and question palette.</p>
              </div>
              <div>
                <h3>Study roadmap</h3>
                <p>A weekly plan with tasks you can tick off.</p>
              </div>
              <div>
                <h3>Notes and practice</h3>
                <p>DBMS, OS, networks and DSA, with practice sets.</p>
              </div>
              <div>
                <h3>Interview stories</h3>
                <p>Read how other students cleared their rounds.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="ide-section ide-end">
          <div className="ide-wrap">
            <h2 className="ide-h2">Your first mock interview is one click away.</h2>
            <p>Create a free account, link your LeetCode and see where to practise first.</p>
            <Link className="ide-btn go" to="/signup">
              Create free account
            </Link>
          </div>
        </section>
      </main>

      <footer className="ide-footer">
        <div className="ide-wrap">
          <span>© 2026 placement-saathi</span>
          <nav aria-label="Footer">
            <a href="#interview">mock interview</a>
            <a href="#analysis">problem analysis</a>
            <Link to="/login">sign in</Link>
            <Link to="/signup">sign up</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
