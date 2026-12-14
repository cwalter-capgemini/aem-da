# AGENTS.md

Edge Delivery Services. Read a block first. Omissions are in the repo or known.

## Avoid
- `scripts/aem.js` is vendored. Never edit.
- Markup comes from the backend. `curl localhost:3000/x.plain.html` first.
- `buildAutoBlocks` rewrites content before your block runs.
- Authors omit and add cells. Decorate defensively.
- No build step; devDependencies only.
- Scope CSS to `.blockname`; `-wrapper`/`-container` are section classes.
- `fragment/fragment.js` is the only cross-block import. Otherwise use `/scripts/`.

## Style guide
- One page per block: `/library/blocks/{block}` in DA. Every variant and edge case gets its own section, headed by the case name.
- Index: sheet `/library/blocks` (`name`, `path`).
- A block change is tested on its page: `{branch}--aem-da--cwalter-capgemini.aem.page/library/blocks/{block}`.
- Done = the page shows every case the change touches. New case found: add a section. No page yet: create it before the code.
- Content lives in DA, not git. Without a DA tool, list the sections to add in the PR.
- Helper blocks (`block-list`) are not authorable: no library page, no sheet row.
- Preview only: never publish `/library/**`. Branch previews (`aem.page`) show it with the branch's code; pages carry `noindex`.

## Outdated
- `fstab.yaml`, `helix-query.yaml`, `paths.json` are retired. Config lives at tools.aem.live.

## Remember
- `npx -y @adobe/aem-cli up`: local code, previewed content.
- Merging `main` ships code; content publishes separately.
- A PR without a `{branch}--aem-da--cwalter-capgemini.aem.page/{path}` link is rejected.
- All committed files are served. Use `.hlxignore`.
- Skills: `/plugin marketplace add adobe/skills`, then `aem-edge-delivery-services` (23 skills). For docs, search `site:www.aem.live <terms>`.
