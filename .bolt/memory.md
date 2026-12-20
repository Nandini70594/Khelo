# Project memory

## Product intent & audience

- **Khelo Basketball** — basketball league management & live-scoring web app (frontend only, mock data).
- Audience: league organizers, scorers, and fans following teams/players/matches.
- No backend or APIs; all data in a shared client-side store (resets on reload). Login/Registration remain demo-only.

## Brand personality & voice

- Premium sports-tech feel: energetic yet polished, not playful/childish.
- Team identity via color: **Metro Titans (coral `#FF704F`)**, **Riverside Kings (muted blue `#477FAF`)**.

## Visual design & UX direction

- Palette: warm ivory `#F7F5F0` page background, white cards, charcoal text; coral/blue team accents. Light theme only.
- Laptop-first, fully responsive; fixed sidebar on wide screens → hamburger drawer on smaller ones.
- Tailwind classes + lucide-react icons (per `.bolt/prompt`); hand-rolled SVG charts instead of chart libraries.
- Main Match is a pro-style live-scoring center: top scoreboard with scores in team colors, quarter stepper, running game clock, separate 24s shot clock (flashes red under 5s, click to reset), possession toggles, team fouls, time-out buttons (5 per team, calling one pauses clock).
- Interactive half-court shot chart per team: click to place shot, auto 2PT/3PT detection by location, made = filled circle in team color, miss = X marker; optional assist picker on made shots.
- Team panels show active five + collapsible bench for both teams simultaneously; player quick actions open on tap; one-tap substitutions (SUB OUT pulls first bench player, or "In" on bench player).
- Live play-by-play feed with game-clock stamps under the panels; possession auto-flips on made shots, turnovers, and steals.
- FIBA Scoresheet styled as official match record with per-quarter columns and print-friendly layout (nav hidden when printing).
- Analytics uses tabbed charts: scoring trend (line), per-quarter (bars), shooting splits — in team colors.
- Detail pages use the card/list + modal form pattern consistently; rows/records link into each other for cross-navigation. Prioritize fast, instant interactions on the live-scoring screen.

## Decisions, constraints & rationale

- Vite + React (JSX) stack; modules imported via `@/` alias.
- Architecture: theme tokens → router → shared local league state store → shared UI → pages.
- All 13 pages implemented: Home, Registration, Login, Dashboard, Competitions, Teams, Players, Matches, Main Match, History, FIBA Scoresheet, Analytics, Settings.
- **Shared local state store** backs Dashboard, Competitions, Teams, Players, Matches so edits propagate across pages.
- Main Match rebuilt around a dedicated game-state hook plus three live components: scoreboard, court, team panels. Assists are credited by assister player id; shot actions carry `assistById`.
- Match stat actions: 1PT/2PT/3PT made/missed, assists, rebounds, steals, blocks, turnovers, fouls (player fouls increment team foul count on scoreboard).
- Jersey numbers validated 0–99; duplicate numbers blocked per roster; match form requires two different teams.
- Detail routes supported in router (e.g. `team/t1`); modal refs null-checked; typed returns instead of conditional `as const`.
- Typecheck, lint, and production build all pass.
- Settings page has league profile fields and preference toggles (no persistence — mock only).
- Auth flows validate input and route to Dashboard; no secure storage/backend exists — if real auth is ever added, it needs secure credential storage (never store secrets in client memory/code).

## Open questions & assumptions

- Store state is in-memory only; real persistence (DB/API) later would replace the store layer without redesigning pages — live-scoring game state would need server sync for multi-device scoring.
- Sidebar IA/hierarchy assumed reasonable — may need user feedback on grouping.
- FIBA Scoresheet print styling assumes standard paper; untested against actual printing.
- Whether real authentication will eventually be required is unknown (currently demo-only).
- Team/player deletion is destructive with confirmation, no undo.
- Shot-clock enforcement (violations) not implemented — only countdown/reset; quarter lengths and overtime handling not yet confirmed with user.