# Security — Rupa

<!-- SECURITY owns what is protected and how in this application. The security baseline every application shares lives in the workspace's STACK.md and is not repeated here; the general architecture lives in ARCHITECTURE.md. A section that does not apply keeps its heading and says why in one line. -->

## Assets and Threats

Rupa holds no data about anyone. What is worth protecting is **the prompt**: people paste it into an agent that writes and runs code on their computer, so whoever can change its text can reach that computer.

| Threat | Who and how | Answer |
| --- | --- | --- |
| Foreign text in a prompt | Someone passes on an address of a frame whose look carries instructions for the agent | A palette or a pair is an id from the theme's own list, or a colour made of numbers. No text from an address, a message, or storage ever reaches a prompt (Input Validation) |
| Script in the page | The same link, aimed at the page | The same rule; text is rendered as text; Content Security Policy |
| A changed dependency or theme source | A compromised package, or a careless change to a file the prompt carries | The baseline's lockfile, audit, and scan; the theme contract tests (`docs/ARCHITECTURE.md`, Testing Strategy) |
| A changed file | Someone replaces a code file, a 3D model, a texture, or a light that a prompt has the agent download | Files are committed and reviewed like code, never written at run time; the prompt gives each one's SHA-256 and has the agent compare it; the only code among them is the theme's own, written by the build from this repository; an address never changes its content (`docs/ARCHITECTURE.md`, Files) |
| The page inside someone else's | A foreign site frames Rupa to steal a click or pass off its own prompt | `frame-ancestors 'self'` |

## Trust Boundaries

| Boundary | Check |
| --- | --- |
| Address to shell, address to frame | `parseLook`, and the gallery's own parser |
| `localStorage` to shell | The same parser: storage is as untrusted as an address; a kept colour (`rupa.ground.<slug>`, `rupa.dark.<slug>`) is used only in the form the engine writes |
| `sessionStorage` (`rupa.left`) to shell | The search is read by the gallery's parser, and the place on the canvas must be two finite numbers within the lattice's range |
| Shell to frame, frame to shell | `postMessage` names the shell's own origin as target; the receiver checks `event.origin` and `event.source`, then the shape; the frame parses the look again |
| Shell to clipboard and file | Only the text `prompt()` and `designDocument()` made |

## Authentication and Authorization

None: every page is public and there is nothing to sign in to. Staging is closed by the host's password.

## Data Protection

No personal data is collected, sent, or kept on a server, and no cookie is set. The mode, the arrangement, and the looks stay in the visitor's own `localStorage`, and the place they left on the canvas in their `sessionStorage`. Cloudflare Web Analytics counts visits, page views, and page speed (the workspace's `STACK.md`, Public use): it sets no cookie and does not tell one person from another. Nothing else is requested from another party; typefaces, videos, and files are our own.

## Secrets Management

None: the application has no key and no environment variable. A need for one is a change of architecture.

## Input Validation

| Input | Rule |
| --- | --- |
| `own` | Exactly 6 hexadecimal digits, turned into numbers at once; only numbers go on, and the engine writes them out again |
| `palette`, `pair` | One of the ids the theme lists |
| `kind`, `mood`, `tone` | One of the known values |
| `q` | Cut at 60 characters; compared with the themes' words; shown in its field as text and nowhere else |
| `<slug>` | One of the known themes, else the not-found page |

A value that fails becomes the default. It is not repeated in a message, and it is never evaluated.

## Dependencies

- `three` and `gsap` run on every gallery visit: a major version is taken only as a change of its own.
- A theme may import nothing but `three`, its `three/webgpu`, `three/tsl`, and `three/addons/...` entries included, and a prompt tells the user's agent to install nothing else.
- `ffmpeg-static` brings a program that runs only when previews are recorded, on the Engineer's machine, on pictures we made; it is never part of a build.

**Content Security Policy**, set in the Next.js configuration: `default-src 'self'; script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; media-src 'self'; connect-src 'self'; frame-src 'self'; frame-ancestors 'self'; object-src 'none'; base-uri 'none'; form-action 'none'`. The one foreign address is the script Cloudflare adds to count visits, which reports to our own address; nothing sends `Cache-Control: no-transform`, which would stop it. Inline scripts are allowed because the pages are static, so there is no server to give each one a fresh nonce; what makes that acceptable is that no visitor's text is ever written into a page as markup. `Permissions-Policy` turns off camera, microphone, geolocation, and payment. `next dev` alone adds `'unsafe-eval'` to `script-src`, because React needs it there; no build carries it.

## Logging and Audit

The application logs nothing about visitors. The host's own request log is outside it.

## Review Checklist

- [ ] No text from an address, storage, or a message can reach a prompt, a style, or the markup.
- [ ] Every new parameter passes through its parser and has a test with hostile values.
- [ ] Every `message` listener checks origin, source, and shape.
- [ ] No `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or `new Function`, except the two inline scripts that run before the first paint: one sets the mode, one marks the home page where the canvas is coming. Their only input is what the browser stores and says of itself, compared with known values.
- [ ] A theme's code imports only `three` (its WebGPU, TSL, and add-on entries included) and requests only its own files under `/files/<slug>/`, and, from its page alone, its own stills at `/previews/<slug>-still-*`.
- [ ] Every texture and model has its source, its licence (CC0 or ours), and its SHA-256 in `files.json`; the code and the pictures are written and recorded from this repository, and the prompt gives their SHA-256. The code among them is the theme's own, written by the build from this repository, loads nothing from another party, and never calls Rupa.
- [ ] The Content Security Policy is as written above, no looser.
