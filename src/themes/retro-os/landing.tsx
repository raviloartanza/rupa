"use client";

// The landing page of an invented brand, Savepoint: every draft of your files, kept. It is a
// desktop whose sections are windows. What a window does with its own content is here; how
// windows are dragged, rolled up, and brought forward is in motion.js.

import { useRef, useState, type CSSProperties, type ReactNode } from "react";

const value = (amount: number) => ({ "--value": Number(amount.toFixed(3)) }) as CSSProperties;

const still = (width: number) => `/stills/retro-os/object-${width}.avif`;

const drafts = [
  { when: "Today 14:02", words: 2412, kept: "The harbour was quiet.", gone: "The harbour was very quiet." },
  { when: "Today 09:15", words: 2198, kept: "She left the key under the pot.", gone: "She left the key somewhere." },
  { when: "Yesterday 22:40", words: 1871, kept: "Nobody had told him about the boat.", gone: "He did not know." },
  { when: "Tuesday 17:05", words: 1640, kept: "It began, as most things did, with the post.", gone: "It began on a Monday." },
];

const rhythms = [
  { name: "Every save", size: 3 },
  { name: "Every ten minutes", size: 2 },
  { name: "Once a day", size: 1 },
];
const spans = [
  { name: "30 days", size: 70 },
  { name: "One year", size: 380 },
  { name: "For good", size: 640 },
];

const steps = ["Fetch the installer", "Choose a folder", "Start keeping"];

/** A window: a title bar that drags it and a button that rolls it up to that bar. */
function Window({ name, className = "", foot, children }: { name: string; className?: string; foot?: ReactNode; children: ReactNode }) {
  return (
    <div className={`window ${className}`} data-window data-rise>
      <div className="title-bar">
        <p className="title-text">{name}</p>
        <button className="window-button" type="button" data-roll aria-expanded="true" aria-label={`Roll up ${name}`} />
      </div>
      <div className="window-body">{children}</div>
      {foot && <div className="status-bar">{foot}</div>}
    </div>
  );
}

function Progress({ amount }: { amount: number }) {
  return (
    <span className="progress" aria-hidden="true">
      <span className="progress-fill" style={value(amount)} />
    </span>
  );
}

export function Landing() {
  const [chosen, setChosen] = useState(2);
  const [restore, setRestore] = useState<{ amount: number; said: string }>({ amount: 0, said: "" });
  const [rhythm, setRhythm] = useState(0);
  const [span, setSpan] = useState(1);
  const [deleted, setDeleted] = useState(true);
  const [step, setStep] = useState(0);
  const bar = useRef<HTMLDivElement>(null);

  const draft = drafts[chosen];
  const size = Math.round(rhythms[rhythm].size * spans[span].size * (deleted ? 1.3 : 1));
  const done = step === steps.length;

  const bring = () => {
    setRestore({ amount: 1, said: "Restoring…" });
    // The bar fills in steps; the sentence waits for the last one.
    requestAnimationFrame(async () => {
      await Promise.all(bar.current?.getAnimations({ subtree: true }).map((animation) => animation.finished) ?? []).catch(() => {});
      setRestore({ amount: 1, said: `Restored the draft from ${draft.when}.` });
    });
  };

  return (
    <div className="landing" id="top">
      <header className="task-bar">
        <a className="button site-brand" href="#top">
          <span className="brand-mark" aria-hidden="true" />
          <span className="brand-name">Savepoint</span>
        </a>
        <nav aria-label="Main">
          <ul className="tasks">
            <li>
              <a className="button task" href="#top">
                readme
              </a>
            </li>
            <li>
              <a className="button task" href="#history">
                History
              </a>
            </li>
            <li>
              <a className="button task" href="#settings">
                Settings
              </a>
            </li>
            <li>
              <a className="button task" href="#setup">
                Setup
              </a>
            </li>
          </ul>
        </nav>
        <time className="clock" data-clock>
          14:02
        </time>
      </header>

      <main>
        <section className="desk desk-welcome" aria-labelledby="title-welcome">
          <ul className="icons">
            <li>
              <a className="icon" href="#history">
                <span className="icon-folder" aria-hidden="true" />
                <span className="icon-name">Drafts</span>
              </a>
            </li>
            <li>
              <a className="icon" href="#settings">
                <span className="icon-folder" aria-hidden="true" />
                <span className="icon-name">Settings</span>
              </a>
            </li>
            <li>
              <a className="icon" href="#setup">
                <span className="icon-sheet" aria-hidden="true" />
                <span className="icon-name">Setup</span>
              </a>
            </li>
          </ul>
          <Window
            name="readme.txt"
            className="window-welcome"
            foot={
              <>
                <p>1,284 drafts kept</p>
                <p>since 3 March</p>
              </>
            }
          >
            <h1 className="display" id="title-welcome">
              Every draft you ever saved
            </h1>
            <p className="lead">Savepoint keeps a copy each time you press save, so last Tuesday’s version is one click away.</p>
            <div className="actions">
              <a className="button button-primary" href="#setup">
                Install Savepoint
              </a>
              <a className="button" href="#history">
                Try a restore
              </a>
            </div>
          </Window>
          <Window name="disk.3d" className="window-disk" foot={<p>Press the disk to turn it over</p>}>
            <button className="stage" type="button" data-object aria-label="Turn the disk over">
              {/* The object's own first frame, until the object runs. */}
              {/* eslint-disable-next-line @next/next/no-img-element -- a still of the object, at fixed sizes */}
              <img className="stage-still" src={still(960)} srcSet={`${still(480)} 480w, ${still(960)} 960w`} sizes="(min-width: 1024px) 28rem, 90vw" width={960} height={960} alt="" />
            </button>
          </Window>
          <Window name="Saving a copy" className="window-saving">
            <p>
              <strong>chapter-3.txt</strong>
            </p>
            <Progress amount={0.64} />
            <p className="small">Copy 118 of this file</p>
          </Window>
        </section>

        <section className="desk desk-history" id="history" aria-labelledby="title-history">
          <Window name="History: chapter-3.txt" className="window-history">
            <h2 className="title" id="title-history">
              Pick a day, get it back
            </h2>
            <div className="history">
              <ul className="well versions" aria-label="Drafts">
                {drafts.map((one, at) => (
                  <li key={one.when}>
                    <button
                      className="version"
                      type="button"
                      aria-pressed={at === chosen}
                      onClick={() => {
                        setChosen(at);
                        setRestore({ amount: 0, said: "" });
                      }}
                    >
                      <strong>{one.when}</strong> <span>{one.words.toLocaleString("en-US")} words</span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="well preview">
                <p>
                  <del>{draft.gone}</del>
                </p>
                <p>
                  <ins>{draft.kept}</ins>
                </p>
              </div>
            </div>
            <div className="restore" ref={bar}>
              <button className="button button-primary" type="button" onClick={bring}>
                Restore this draft
              </button>
              <Progress amount={restore.amount} />
              <p className="small" role="status">
                {restore.said}
              </p>
            </div>
          </Window>
          <Window name="why.txt" className="window-note">
            <p>Nothing is written over. Savepoint stores only what changed, so a year of drafts takes less room than one photo album.</p>
          </Window>
        </section>

        <section className="desk desk-settings" id="settings" aria-labelledby="title-settings">
          <Window name="Settings" className="window-settings">
            <h2 className="title" id="title-settings">
              Keep it your way
            </h2>
            <fieldset className="group">
              <legend>Save a copy</legend>
              {rhythms.map((one, at) => (
                <label className="check" key={one.name}>
                  <input className="radio" type="radio" name="rhythm" checked={at === rhythm} onChange={() => setRhythm(at)} />
                  <span>{one.name}</span>
                </label>
              ))}
            </fieldset>
            <fieldset className="group">
              <legend>Keep drafts</legend>
              {spans.map((one, at) => (
                <label className="check" key={one.name}>
                  <input className="radio" type="radio" name="span" checked={at === span} onChange={() => setSpan(at)} />
                  <span>{one.name}</span>
                </label>
              ))}
            </fieldset>
            <label className="check">
              <input className="check-box" type="checkbox" checked={deleted} onChange={(event) => setDeleted(event.target.checked)} />
              <span>Keep drafts of deleted files</span>
            </label>
          </Window>
          <Window name="Disk space" className="window-space">
            <p className="amount">
              <output>{size.toLocaleString("en-US")}</output> MB
            </p>
            <Progress amount={Math.min(1, size / 2500)} />
            <p className="small">What these settings would take after that long, on a folder of ordinary writing.</p>
          </Window>
        </section>

        <section className="desk desk-setup" id="setup" aria-labelledby="title-setup">
          <Window name="Setup" className="window-setup">
            <h2 className="title" id="title-setup">
              {done ? "Savepoint is on watch" : "Three steps, then forget it"}
            </h2>
            <ol className="well steps">
              {steps.map((name, at) => (
                <li key={name} aria-current={at === step ? "step" : undefined} data-done={at < step || undefined}>
                  {name}
                </li>
              ))}
            </ol>
            <Progress amount={step / steps.length} />
            <div className="actions">
              <button className="button" type="button" disabled={step === 0} onClick={() => setStep(step - 1)}>
                Back
              </button>
              <button className="button button-primary" type="button" onClick={() => setStep(done ? 0 : step + 1)}>
                {done ? "Run setup again" : step === steps.length - 1 ? "Finish" : "Next"}
              </button>
            </div>
          </Window>
          <Window name="price.txt" className="window-price">
            <p className="amount">$0</p>
            <p>on one computer. $4 a month covers every computer you own.</p>
          </Window>
        </section>
      </main>

      <footer className="status-bar site-footer">
        <p>Savepoint. Drafts for people who make things.</p>
        <a className="link" href="#top">
          Back to the top
        </a>
      </footer>
    </div>
  );
}
