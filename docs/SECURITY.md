# Security — Rupa

<!-- SECURITY owns what is protected and how in this application. The security baseline every application shares lives in the workspace's STACK.md and is not repeated here; the general architecture lives in ARCHITECTURE.md. A section that does not apply keeps its heading and says why in one line. -->

## Assets and Threats

Rupa holds no data about anyone. What is worth protecting is **the prompt**: people paste it into an agent that writes and runs code on their computer, so whoever can change its text can reach that computer.

| Threat | Who and how | Answer |
| --- | --- | --- |
| Foreign text in a prompt | Someone shares a link whose settings carry instructions for the agent | A setting is an id from the theme's own list or a colour made of numbers. No text from an address, a message, or storage ever reaches a prompt (Input Validation) |
| Script in the page | The same link, aimed at the page | The same rule; text is rendered as text; Content Security Policy |
| A changed dependency or theme source | A compromised package, or a careless change to a file the prompt carries | The baseline's lockfile, audit, and scan; the theme contract tests (`docs/ARCHITECTURE.md`, Testing Strategy) |
| The page inside someone else's | A foreign site frames Rupa to steal a click or pass off its own prompt | `frame-ancestors 'self'` |

## Trust Boundaries

| Boundary | Check |
| --- | --- |
| Address to shell, address to frame | `parseSettings`, and the gallery's own parser |
| `localStorage` to shell | The same parser: storage is as untrusted as an address |
| `sessionStorage` (`rupa.left`) to shell | The search is read by the gallery's parser, and the scroll must be a finite number above zero |
| Shell to frame, frame to shell | `postMessage` names the shell's own origin as target; the receiver checks `event.origin` and `event.source`, then the shape; the frame parses the settings again |
| Shell to clipboard and file | Only the text `prompt()` and `designDocument()` made |

## Authentication and Authorization

None: every page is public and there is nothing to sign in to. Staging is closed by the host's password.

## Data Protection

No personal data is collected, sent, or kept on a server, and no cookie is set. The mode, the arrangement, and the fittings stay in the visitor's own `localStorage`, and where they left the rail in their `sessionStorage`. Typefaces are self-hosted, so no visit is reported to another party.

## Secrets Management

None: the application has no key and no environment variable. A need for one is a change of architecture.

## Input Validation

| Input | Rule |
| --- | --- |
| `accent` | Exactly 6 hexadecimal digits, turned into numbers at once; only numbers go on, and the engine writes them out again |
| `base`, `type`, `corners`, `density`, `motion` | One of the ids the theme lists for that setting; a locked setting is ignored |
| `mood`, `tone`, `for` | One of the known values |
| `q` | Cut at 60 characters; compared with the themes' words; shown in its field as text and nowhere else |
| `<slug>` | One of the known themes, else the not-found page |

A value that fails becomes the default. It is not repeated in a message, and it is never evaluated.

## Dependencies

- `three` and `gsap` run on every gallery visit: a major version is taken only as a change of its own.
- A theme may import nothing but `three`, and a prompt tells the user's agent to install nothing else.

**Content Security Policy**, set in the Next.js configuration: `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; frame-src 'self'; frame-ancestors 'self'; object-src 'none'; base-uri 'none'; form-action 'none'`. Inline scripts are allowed because the pages are static, so there is no server to give each one a fresh nonce; what makes that acceptable is that no visitor's text is ever written into a page as markup. `Permissions-Policy` turns off camera, microphone, geolocation, and payment. `next dev` alone adds `'unsafe-eval'` to `script-src`, because React needs it there; no build carries it.

## Logging and Audit

The application logs nothing about visitors. The host's own request log is outside it.

## Review Checklist

- [ ] No text from an address, storage, or a message can reach a prompt, a style, or the markup.
- [ ] Every new setting or parameter passes through its parser and has a test with hostile values.
- [ ] Every `message` listener checks origin, source, and shape.
- [ ] No `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or `new Function`, except the one inline script that sets the mode before the first paint, which has no input but the stored mode, compared with the known values.
- [ ] A theme's files import only `three` and make no request.
- [ ] The Content Security Policy is as written above, no looser.
