# CLAUDE.md

## Publishing

- Always push finished changes straight to `main`, without asking first. The site is served from `main` by GitHub Pages, so pushing there is how a change goes live.
- If the session has a working branch, commit there as well, then push the same commits to `main` (fast-forward only; never force-push `main`).
- After pushing, say the change is live once GitHub Pages rebuilds (usually a few minutes).

## Project notes

- Plain HTML, CSS and JavaScript, no build step. See README.md for where things live.
- The domain is not connected yet: the site is on GitHub Pages at https://ethan0c.github.io/axdflicks/. `python3 tools/live.py on|off` switches every address between that and axdflicks.com.
- After editing photo descriptions in `js/frames.js` or the studio summary in `tools/build_seo.py`, run `python3 tools/build_seo.py`.
- Check mobile as well as desktop: touch screens get their own start screen (flip grid), Book placement and closeup layout.
