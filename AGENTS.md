# AGENTS.md — Zori Games Web

Owner: Win Win Chit (Boss). Brand: Zori. Studio: Zori Studio. Site: Zori Games.
Communicate with Boss in Myanmar; write code, docs, comments, file names,
and commit messages in English.

## Rules for development agents

1. Read the agent documentation in `.agent_docs/` before scanning source code.
2. Read `features.md` and `state.md` first.
3. Read `decisions.md` before making architecture changes.
4. Preserve existing functionality; do not break working features.
5. Update documentation after every feature change.
6. Record completed work in `.agent_docs/worklog.md`.
7. Run applicable tests after source changes.
8. Report actual test results — never fabricate them. Distinguish passed,
   failed, not run, and needs-browser/device verification.
9. Preserve repository separation: this repo is only the Zori Games website.
   Do not mix in Thaton Valley, Laravel, Movie Recap Studio, or game repos.
10. Never expose credentials or embed tokens in files.
11. Never perform unauthorized Git pushes. Commit locally only when asked
    or when the task authorizes it; push only on Boss's explicit word.
12. Never claim unverified Unity compilation or WebGL execution.
13. Avoid unnecessary large downloads and dependencies. This site is
    vanilla HTML/CSS/JS with no build step — keep it that way.
14. Maintain WebGL and future mobile compatibility: relative paths only
    (GitHub Pages subdirectory safe), mobile-first responsive layout,
    no fake player counts, reviews, or ratings.
