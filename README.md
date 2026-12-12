# Sophia Gomez — Portfolio (CSE 134 HW6)

| Field | Value |
| --- | --- |
| Repository | https://github.com/piagooo/cse134-hw6 |
| Deployed site | https://mellow-semolina-4eee50.netlify.app/ |
| Collection index | https://mellow-semolina-4eee50.netlify.app/works/ |
| Web Component page | https://mellow-semolina-4eee50.netlify.app/works/ |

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

- https://mellow-semolina-4eee50.netlify.app/
- https://mellow-semolina-4eee50.netlify.app/works/
- https://mellow-semolina-4eee50.netlify.app/works/ersp-mudwatts/
- https://mellow-semolina-4eee50.netlify.app/works/virtual-space-internship/
- https://mellow-semolina-4eee50.netlify.app/works/portfolio-site/
- https://mellow-semolina-4eee50.netlify.app/about/
- https://mellow-semolina-4eee50.netlify.app/contact/
- https://mellow-semolina-4eee50.netlify.app/experiments/

### Part 2: collection

The collection source is the folder `src/projects/`. Each Markdown file supplies the `title` and `summary` shown on the index and the body shown on its detail page. `src/works.html` builds the index and `src/_includes/layouts/project.html` builds each detail page.

The third entry, `src/projects/portfolio-site.md`, was added through the content source alone. After rebuilding it appears on the index and at its own URL:

- Index: https://mellow-semolina-4eee50.netlify.app/works/
- New detail page: https://mellow-semolina-4eee50.netlify.app/works/portfolio-site/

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

https://mellow-semolina-4eee50.netlify.app/experiments/ holds my HW5 random-dog Web Component (Dog CEO API). It demonstrates fetch, error handling, retry and a saved view preference. It is linked from the footer, not the main navigation.

## Portfolio Walkthrough

### 1. Visitor task and design decisions

The site is for recruiters. Their task is to see what I've built and whether I've been coding recently. From the homepage they click **Works** (`/works/`), browse the three projects, and use the "More of my code on GitHub" component to see my latest repositories. The "Repositories to show" menu changes how many appear.

I put the component on Works because that's where a visitor is already looking at my work, and it adds live evidence beyond the three written projects.

- Shared layout: `src/_includes/layouts/base.html`, `src/_includes/partials/nav.html`, `src/_includes/partials/footer.html`
- Page content: `src/*.html` and `src/projects/*.md`
- Component: `src/js/github-repos.js`

At build time Eleventy generates every page as static HTML in `_site/`, including the Works index and one page per project. In the browser, the component fetches `https://api.github.com/users/piagooo/repos` and renders the list.

### 2. Testing and failure recovery

Tested on https://mellow-semolina-4eee50.netlify.app/works/

- **Success:** the box showed "Loading repositories from GitHub…", then a list of repos with the green status "Showing 3 of 10 recent repositories."
- **Blocked** (DevTools → Network → Block request URL, then reload): a red dashed message, "Sorry, GitHub couldn't be reached right now…", plus a **Try again** button.
- **Unblocked and pressed Try again:** the list loaded without reloading the page.
- **JavaScript disabled:** the nav, project list and project pages all still worked. The component showed its fallback link, "See all of my repositories on GitHub".

Code: `response.ok` check (line 69) and the `catch` block with the Try again button (lines 87–96) in `src/js/github-repos.js`. The fallback link is inside `<github-repos>` in `src/works.html`.

### 3. Technical explanation — Option B: Fetch and error handling

`fetch()` only rejects on network failures. A 404 is still a completed response, so it resolves with `response.ok === false` and never reaches `catch` by itself. My component checks for this on line 69 of `src/js/github-repos.js`:

```js
if (!response.ok) {
    throw new Error("GitHub responded with status " + response.status);
}
```

The `throw` sends it to `catch`, so the visitor sees the red error message and the **Try again** button.

### 4. Changed requirement — Option A: The API is frequently unavailable

I'd keep the page useful by showing the last list that loaded instead of only an error. In `src/js/github-repos.js`, after a successful fetch I'd save the repos and a timestamp to localStorage. On the next visit, the component would show the cached list right away with "Last updated [date]", then fetch fresh data. If the fetch fails, it keeps the cached list and says it may be out of date.

**Tradeoff:** visitors might see stale data, and first-time visitors still have no cache.

**Test:** load the page once, block `api.github.com` and reload. The cached list should appear with its date. Then clear localStorage and reload while still blocked: the normal error should appear.

### 5. AI code review

![AI review, part 1](docs/ai-review-1.png)

![AI review, part 2](docs/ai-review-2.png)

![AI review, part 3](docs/ai-review-3.png)

**What it recommended:** move the fetch and validation out of `loadRepos()` into a separate `fetchUserRepos()` method, so `loadRepos()` only handles the UI.

**Checking it against my code:** the suggestion is fair, since `loadRepos()` does mix fetching (line 66), validation (lines 69–84) and UI updates. But its code has a bug: the URL `https://github.com{encodeURIComponent(user)}/repos` uses the wrong domain and drops `/users/`, so every request would fail. My line 66 uses `https://api.github.com/users/...`. It also says the page shows "up to 10 repositories", but my component shows 3, 5 or 10 depending on the menu (line 103).

**Decision: revise.** I'd do the split but keep my working URL.

**Test before changing:** confirm in the Network tab that the request still goes to `api.github.com/users/piagooo/repos` and returns 200, and repeat the blocked-request and Try again checks from Q2.
