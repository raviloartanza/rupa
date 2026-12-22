"use client";

// The landing page of an invented brand, Stillwake: it notices the scheduled job that did
// not run. It is a terminal session: a status line of windows, one screen to a command, and
// a command line at the foot. Typed commands, printing, and the status line are in
// motion.js; what a pane does with its own content is here.

import { useState, type ReactNode } from "react";

const still = (width: number) => `/stills/terminal/object-${width}.avif`;

const jobs = [
  { at: "02:00", name: "backup-db", runs: "..............", state: "ok", took: "4m 12s", said: ["dumping 14 tables", "upload done, checksum matches", "exit 0"] },
  { at: "02:30", name: "rotate-logs", runs: "..............", state: "ok", took: "0m 03s", said: ["rotated 6 files", "exit 0"] },
  { at: "03:00", name: "send-invoices", runs: ".............?", state: "late", took: "running", said: ["connecting to the mail relay", "no answer from the mail relay", "nothing more printed since 03:00"] },
  { at: "03:15", name: "sync-photos", runs: ".....F........", state: "ok", took: "1m 40s", said: ["312 new files", "exit 0"] },
  { at: "04:00", name: "renew-certs", runs: ".............F", state: "failed", took: "0m 21s", said: ["challenge for www was refused", "exit 1"] },
  { at: "05:30", name: "prune-cache", runs: "..............", state: "ok", took: "0m 09s", said: ["freed 1.2 GB", "exit 0"] },
];

const shows = ["all", "late", "failed"];

const schedules = [
  { name: "every hour", cron: "0 * * * *", starts: "on the hour" },
  { name: "every night", cron: "0 2 * * *", starts: "at 02:00" },
  { name: "every Monday", cron: "0 6 * * 1", starts: "Mondays at 06:00" },
];

const graces = [
  { name: "5 minutes", flag: "5m" },
  { name: "30 minutes", flag: "30m" },
  { name: "2 hours", flag: "2h" },
];

const plans = [
  { name: "solo", holds: "10 jobs, 7 days of output", price: "$0" },
  { name: "team", holds: "200 jobs, 90 days of output", price: "$12" },
  { name: "fleet", holds: "no limit, a year of output", price: "$40" },
];

const windows = ["readme", "jobs", "add", "man", "plans"];

/** A screen's heading: the command that printed it, then what it says. */
function Head({ command, id, children }: { command: string; id: string; children: ReactNode }) {
  return (
    <div className="screen-head">
      <p className="prompt" data-type>
        {command}
      </p>
      <h2 className="title" id={id}>
        {children}
      </h2>
    </div>
  );
}

export function Landing() {
  const [show, setShow] = useState("all");
  const [open, setOpen] = useState("");
  const [name, setName] = useState("backup-db");
  const [schedule, setSchedule] = useState(1);
  const [grace, setGrace] = useState(1);
  const [plan, setPlan] = useState(0);

  const shown = jobs.filter((job) => show === "all" || job.state === show);
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "job";

  return (
    <div className="landing">
      <header className="tmux">
        <a className="tmux-session" href="#readme">
          stillwake
        </a>
        <nav aria-label="Main">
          <ul className="tmux-windows">
            {windows.map((window, at) => (
              <li key={window}>
                <a className="tmux-window" href={`#${window}`} data-window aria-current={at === 0 ? "true" : undefined}>
                  {window}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <time className="clock" data-clock>
          14:02
        </time>
      </header>

      <main>
        <section className="screen screen-hero" id="readme" data-command="readme" data-about="what Stillwake does" aria-labelledby="title-readme">
          <div className="pane pane-readme">
            <p className="prompt" data-type>
              stillwake status
            </p>
            <h1 className="display" id="title-readme">
              Know which job did not run
              <span className="caret" aria-hidden="true" />
            </h1>
            <p className="lead">Stillwake waits for each scheduled job to check in. When one stays silent past its time, you hear about it, with the last lines it printed.</p>
            <div className="actions">
              <a className="button button-primary" href="#add">
                Add a job
              </a>
              <a className="button" href="#jobs">
                Read last night
              </a>
            </div>
            <ul className="beat" data-print>
              {jobs.slice(0, 4).map((job) => (
                <li key={job.name}>
                  <span className="dim">{job.at}</span>
                  <span>{job.name}</span>
                  <span className="state" data-state={job.state}>
                    {job.state}
                  </span>
                  <span className="dim took">{job.took}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="pane pane-torus">
            <p className="pane-title">heartbeat: press to hold</p>
            <button className="stage" type="button" data-object aria-pressed="false" aria-label="Hold the turning torus still">
              {/* The object's own first frame, until the object runs. */}
              {/* eslint-disable-next-line @next/next/no-img-element -- a still of the object, at fixed sizes */}
              <img className="stage-still" src={still(960)} srcSet={`${still(480)} 480w, ${still(960)} 960w`} sizes="(min-width: 1024px) 34rem, 90vw" width={960} height={960} alt="" />
            </button>
          </div>
        </section>

        <section className="screen screen-jobs" id="jobs" data-command="jobs" data-about="last night, job by job" aria-labelledby="title-jobs">
          <Head command="stillwake log --since yesterday" id="title-jobs">
            Last night, job by job
          </Head>
          <div className="tabs" role="group" aria-label="Show">
            {shows.map((one) => (
              <button className="tab" type="button" key={one} aria-pressed={one === show} onClick={() => setShow(one)}>
                {one} <span className="count">{jobs.filter((job) => one === "all" || job.state === one).length}</span>
              </button>
            ))}
          </div>
          <ul className="log" data-print>
            {shown.map((job) => (
              <li key={job.name}>
                <button className="job" type="button" aria-expanded={open === job.name} onClick={() => setOpen(open === job.name ? "" : job.name)}>
                  <span>{job.at}</span>
                  <span className="job-name">{job.name}</span>
                  <span className="job-runs" aria-hidden="true">
                    {job.runs}
                  </span>
                  <span className="state" data-state={job.state}>
                    {job.state}
                  </span>
                  <span className="took">{job.took}</span>
                </button>
                <pre className="job-out" hidden={open !== job.name}>
                  {job.said.join("\n")}
                </pre>
              </li>
            ))}
          </ul>
          <p className="dim">Fourteen nights to a row, F for a failed one. Press a row to read what it printed.</p>
        </section>

        <section className="screen screen-add" id="add" data-command="add" data-about="put a job under watch" aria-labelledby="title-add">
          <Head command="stillwake add" id="title-add">
            Put a job under watch
          </Head>
          <div className="split">
            <form className="pane wizard" onSubmit={(event) => event.preventDefault()}>
              <p className="pane-title">answer three questions</p>
              <div className="field field-input">
                <label className="field-label" htmlFor="job">
                  Job name
                </label>
                <input className="input" id="job" value={name} autoComplete="off" spellCheck={false} onChange={(event) => setName(event.target.value)} />
              </div>
              <fieldset className="group">
                <legend>It runs</legend>
                {schedules.map((one, at) => (
                  <label className="check" key={one.name}>
                    <input className="radio" type="radio" name="schedule" checked={at === schedule} onChange={() => setSchedule(at)} />
                    <span>{one.name}</span>
                  </label>
                ))}
              </fieldset>
              <div className="field field-select">
                <label className="field-label" htmlFor="grace">
                  Wait before telling me
                </label>
                <select className="select" id="grace" value={grace} onChange={(event) => setGrace(Number(event.target.value))}>
                  {graces.map((one, at) => (
                    <option key={one.flag} value={at}>
                      {one.name}
                    </option>
                  ))}
                </select>
              </div>
            </form>
            <div className="pane crontab">
              <p className="pane-title">paste into crontab -e</p>
              <output>
                {schedules[schedule].cron} stillwake run {slug} --grace {graces[grace].flag} -- ./{slug}.sh
              </output>
              <ol className="timeline">
                <li>
                  {slug} starts {schedules[schedule].starts}
                </li>
                <li>no word for {graces[grace].name}: you get a message</li>
                <li>the message carries its last 20 lines</li>
              </ol>
            </div>
          </div>
        </section>

        <section className="screen screen-man" id="man" data-command="man" data-about="the whole manual" aria-labelledby="title-man">
          <div className="man">
            <p className="prompt" data-type>
              man stillwake
            </p>
            <p className="man-head" aria-hidden="true">
              <span>STILLWAKE(1)</span>
              <span>STILLWAKE(1)</span>
            </p>
            <h2 className="title" id="title-man">
              The whole manual fits on one screen
            </h2>
            <div className="man-part" data-print>
              <h3>NAME</h3>
              <p>stillwake, notices the job that did not run</p>
            </div>
            <div className="man-part" data-print>
              <h3>SYNOPSIS</h3>
              <p>
                <strong>stillwake run</strong> NAME [--grace TIME] -- COMMAND
              </p>
              <p>
                <strong>stillwake log</strong> [--since WHEN]
              </p>
              <p>
                <strong>stillwake mute</strong> NAME --for TIME
              </p>
            </div>
            <div className="man-part" data-print>
              <h3>DESCRIPTION</h3>
              <p>Put it in front of any command. It runs the command, keeps what it prints, and reports how it ended. The schedule is learned from the runs themselves, so nothing is written twice.</p>
              <dl>
                <dt>--grace TIME</dt>
                <dd>How long past its usual start a job may stay silent.</dd>
                <dt>--quiet</dt>
                <dd>Keep the output, and tell nobody.</dd>
              </dl>
            </div>
            <div className="man-part" data-print>
              <h3>EXIT STATUS</h3>
              <p>That of COMMAND, always. Stillwake never changes how your job ends.</p>
            </div>
          </div>
        </section>

        <section className="screen screen-plans" id="plans" data-command="plans" data-about="what it costs" aria-labelledby="title-plans">
          <Head command="stillwake plans" id="title-plans">
            Pay by the number of jobs
          </Head>
          <fieldset className="plans">
            <legend className="visually-hidden">Plan</legend>
            {plans.map((one, at) => (
              <label className="plan" key={one.name}>
                <input className="radio" type="radio" name="plan" checked={at === plan} onChange={() => setPlan(at)} />
                <strong>{one.name}</strong>
                <span>{one.holds}</span>
                <span className="price">{one.price}</span>
              </label>
            ))}
          </fieldset>
          <div className="plan-chosen">
            <p className="prompt">
              <output>
                stillwake plan --use {plans[plan].name} # {plans[plan].price} a month
              </output>
            </p>
            <a className="button button-primary" href="#add">
              Start with one job
            </a>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <p className="prompt">exit</p>
        <p>Stillwake. For the jobs that run while you sleep.</p>
        <a className="link" href="#readme">
          Back to the first screen
        </a>
      </footer>

      <form className="shell" data-shell aria-label="Commands" onSubmit={(event) => event.preventDefault()}>
        <div className="shell-out" data-shell-out role="status" />
        <div className="chips">
          <button className="chip" type="button" data-run="help">
            help
          </button>
          {windows.map((window) => (
            <a className="chip" key={window} href={`#${window}`}>
              {window}
            </a>
          ))}
        </div>
        <div className="shell-line">
          <label htmlFor="command">
            <span className="host">guest@stillwake</span>$<span className="visually-hidden">Command line</span>
          </label>
          <input id="command" data-shell-input autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="type help" enterKeyHint="go" />
        </div>
      </form>
    </div>
  );
}
