# Top Pop Ville

Read `docs/game-notes.md` first: it holds the decisions, the proposals still to approve and the next step.

- Names: the game is "Top Pop Ville"; the project and repository are `top-pop`. In the logo, "ville" is in script lettering under "TOP POP". Never shorten the name to "Popville" (an existing children's book).
- Phase: superpowers:brainstorming. No product code until the user approves the design doc in `docs/superpowers/specs/`.
- `mockup/` is a throwaway prototype: no tests or build. Run it with `node mockup/serve.mjs` on http://localhost:4173.
- Game texts and answers to the user are in Italian. Code and identifiers are in English.
- Names, characters and drawings must be original. Polly Pocket is a Mattel trademark.
- `reference/` holds third-party images: keep it out of git and do not copy the drawings.
- `window.mockup` in the page exposes `frame`, `use` and `place` for checks by script. The desktop app's browser pane throttles animation frames, so low fps there is not a mockup problem.
