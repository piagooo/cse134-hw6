# Sophia Gomez — Portfolio (CSE 134 HW6)

| Field | Value |
| --- | --- |
| Repository | https://github.com/piagooo/cse134-hw6 |
| Deployed site | https://YOUR-SITE.netlify.app/ |
| Collection index | https://YOUR-SITE.netlify.app/works/ |
| Web Component page | https://YOUR-SITE.netlify.app/works/ |

## Build and preview

Tested with **Node.js v22.23.5** and npm.

```bash
npm install          # install Eleventy from package-lock.json
npm run build        # build the site
npm start            # build and serve it at http://localhost:8080/
```

- **Generated output folder:** `_site/`
- **Hosting settings:** build command `npm run build`, publish directory `_site`

## Project structure

```
eleventy.config.js                  Eleventy settings (input src/, output _site/)
src/_data/site.json                 Site title, author and navigation links
src/_includes/layouts/base.html      Shared layout for every page (head, nav, main, footer)
src/_includes/partials/nav.html      Shared navigation
src/_includes/partials/footer.html   Shared footer
src/_includes/layouts/project.html   Shared template for every project detail page
src/projects/*.md                   Collection source: one Markdown file per project
src/projects/projects.json          Gives every project the layout, the "projects" tag and a /works/<file-name>/ URL
src/index.html, works.html, about.html, contact.html, experiments.html   Page content
src/js/github-repos.js              <github-repos> Web Component (Works page)
src/css/, src/js/, src/images/      Copied into the build unchanged
```

## Rebuild checks

### Part 1: shared layout

Every page uses `src/_includes/layouts/base.html`, which includes `src/_includes/partials/nav.html` and `src/_includes/partials/footer.html`. The nav links come from `src/_data/site.json`.

**To check:** edit the text in `src/_includes/partials/footer.html`, run `npm run build`, and the change appears on every page:

- https://YOUR-SITE.netlify.app/
- https://YOUR-SITE.netlify.app/works/
- https://YOUR-SITE.netlify.app/works/ersp-mudwatts/
- https://YOUR-SITE.netlify.app/works/virtual-space-internship/
- https://YOUR-SITE.netlify.app/works/portfolio-site/
- https://YOUR-SITE.netlify.app/about/
- https://YOUR-SITE.netlify.app/contact/
- https://YOUR-SITE.netlify.app/experiments/

### Part 2: collection

The collection source is the folder `src/projects/`. Each Markdown file supplies the `title` and `summary` shown on the index and the body shown on its detail page. `src/works.html` builds the index and `src/_includes/layouts/project.html` builds each detail page.

The third entry, `src/projects/portfolio-site.md`, was added through the content source alone. After rebuilding it appears on the index and at its own URL:

- Index: https://YOUR-SITE.netlify.app/works/
- New detail page: https://YOUR-SITE.netlify.app/works/portfolio-site/

**To add another entry**, create `src/projects/my-project.md`:

```markdown
---
title: My Project
summary: One sentence shown on the Works index.
order: 4
repo: piagooo/my-project
---
A few paragraphs for the detail page.
```

`title`, `summary` and `order` are required and `repo` is optional. Run `npm run build` and the project appears on `/works/` with its own page at `/works/my-project/`.

## Experiments

https://YOUR-SITE.netlify.app/experiments/ holds my HW5 random-dog Web Component (Dog CEO API). It demonstrates fetch, error handling, retry and a saved view preference. It is linked from the footer, not the main navigation.

## Portfolio Walkthrough

### 1. Visitor task and design decisions

**Who the site is for:** recruiters and internship coordinators who want to see what I've worked on and how to contact me.

**Visitor task:** see what I've built and whether I've been writing code recently.

**Route from the homepage:** the homepage links to "See my projects and work", which matches the **Works** link in the nav. On `/works/` the visitor sees my three projects, each linking to a detail page. Under "More of my code on GitHub", the `<github-repos>` component lists my most recently updated public repositories. The "Repositories to show" menu changes how many appear, and each repository name links to it on GitHub.

**Why the component is on the Works page:** a visitor on Works is already asking "what has she built?" The project entries tell the story, and the component backs it up with live code activity, including repositories I haven't written a project entry for. If I put it on the homepage it would compete with the introduction. On About it would be unrelated to the content around it.

**Files:**
- Shared layout: `src/_includes/layouts/base.html`, `src/_includes/partials/nav.html`, `src/_includes/partials/footer.html`, `src/_data/site.json`
- Page content: `src/index.html`, `src/works.html`, `src/about.html`, `src/contact.html`, `src/projects/*.md`
- Component: `src/js/github-repos.js`, with its markup in `src/works.html` (lines 19–35) and its styles in `src/css/main.css` (the `github-repos` block)

**Build time vs. browser:** at build time Eleventy turns every page into finished HTML in `_site/`. That includes the Works index, which loops over `collections.projects`, and one detail page per Markdown file. No network request happens at build time. In the browser, `github-repos.js` defines the custom element, sends one `fetch()` to `https://api.github.com/users/piagooo/repos`, and renders the list. The menu sets the `limit` attribute, which re-renders the list from data already loaded, without a new request.

### 2. Testing and failure recovery

TODO: fill in from tests on the deployed site.

- **Request succeeded:** (what you saw, e.g. "a green-bordered status reading 'Showing 3 of N recent repositories' and the list of repos")
- **Request blocked** (DevTools → Network → right-click the `api.github.com` request → Block request URL, then reload): (what you saw)
- **Unblocked and pressed Try again** (no page reload): (what you saw)
- **JavaScript disabled:** (what you could still read and navigate)

Code that handles these cases:
- Loading message: `setStatus("Loading repositories from GitHub…", "loading")` in `loadRepos()`, `src/js/github-repos.js`
- HTTP errors: `if (!response.ok)` throws (line 69), and so does a non-array response (line 76)
- Failure message and Try again button: the `catch` block (lines 87–96). If a list had already loaded, it stays on screen and the message says it couldn't refresh.
- Safe display: all GitHub text goes in with `textContent` (lines 111, 119), and links must start with `https://github.com/` (line 83)
- No-JS fallback: the link inside `<github-repos>` in `src/works.html` (line 33). The project index and detail pages are plain generated HTML, so they work without JavaScript.

### 3. Technical explanation — Option B: Fetch and error handling

`fetch()` only rejects its promise when the request can't complete at all, for example when the network is down, DNS fails or the request is blocked. A 404 or 500 is still a completed HTTP exchange, so `fetch()` resolves normally with a `Response` whose `ok` is `false`. That's why a 404 doesn't reach `catch` by itself.

My component checks this explicitly in `src/js/github-repos.js`:

```js
if (!response.ok) {
    throw new Error("GitHub responded with status " + response.status);
}
```

Throwing sends HTTP errors into the same `catch` block as network failures. If the GitHub username were wrong (a 404), or GitHub's unauthenticated rate limit were hit (a 403), the visitor would see the dashed red status "Sorry, GitHub couldn't be reached right now. You can try again or use the link below.", plus a **Try again** button and the link to my GitHub profile. Without the `response.ok` check, the code would try to read GitHub's error object as a list of repositories. Then `Array.isArray(data)` would fail and the visitor would still get the error message, but the reason would be logged wrongly.

### 4. Changed requirement — Option A: The API is frequently unavailable

**Design decision:** a visitor should never land on an empty box. If GitHub is down, they should see the last list that loaded, clearly marked as possibly out of date, rather than only an error.

**Technical approach (`src/js/github-repos.js`):**
- After a successful fetch, save the filtered list and a timestamp to localStorage, e.g. `{ savedAt: Date.now(), repos: [...] }` under a key like `github-repos-cache`.
- In `connectedCallback()`, render the cached list right away, with the status "Last updated Dec 11, 2026, checking for updates…", then fetch in the background.
- On success, replace the list and the timestamp. On failure, keep the cached list and change the status to "Couldn't reach GitHub. Showing results from Dec 11, 2026." with **Try again**. If there's no cache, show the current error and fallback link.
- Optionally, skip the network entirely when the cache is less than 10 minutes old. That also keeps visitors under GitHub's 60-requests-per-hour limit.

**Tradeoff:** visitors may see stale data, so the timestamp has to be visible and accurate. The code also gets more complex (cache validation, a corrupted or old cache format), and localStorage is per browser, so a first-time visitor still has no fallback. A build-time fetch would fix that, but it would only be as fresh as the last deploy.

**How I'd test it:** load the page once, then block `api.github.com` in DevTools and reload. The cached list should appear with the "Showing results from…" message. Clear localStorage with the request still blocked: the plain error and profile link should appear. Unblock, press **Try again**, and confirm the timestamp updates. Put invalid JSON in the cache key and confirm the component ignores it instead of crashing.

### 5. AI code review

TODO: add the screenshot and evaluation.

![AI code review response](docs/ai-review.png)

**What the AI recommended:** TODO

**Adopt, revise, or reject, and why:** TODO

**What I would test before changing it:** TODO
