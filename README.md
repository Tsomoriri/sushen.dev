# sushen.dev

Personal research and portfolio website built with [Eleventy](https://www.11ty.dev/), with a searchable [Zensical](https://zensical.org/) wiki for Field Notes, and deployed as static files on Vercel.

## Local development

Requirements: Node.js 26.15.1 (see `.nvmrc`), npm and [uv](https://docs.astral.sh/uv/).

```sh
nvm use
npm ci
uv sync
npm run dev
```

Open <http://localhost:4173>. The development server watches content and templates and rebuilds automatically.

To preview the Zensical notes wiki with live reload, run this in a second terminal:

```sh
npm run dev:wiki
```

Open <http://localhost:8000>. The production build combines Eleventy and Zensical into the same `_site/` output.

Before pushing a change, run the production build:

```sh
npm run build
```

The generated site is written to `_site/`. That directory is build output and is not committed.

## Writing a Field Note

Create a Markdown file in `src/content/notes/`. Its filename becomes its public URL:

```text
src/content/notes/physics-informed-nowcasting.md
                         ↓
https://sushen.dev/notes/physics-informed-nowcasting/
```

Start with this front matter:

````markdown
---
title: A clear article title
date: 2026-12-01
tags: [machine-learning, research]
readingTime: 5 min
summary: One sentence shown beneath the article title.
sourceUrl: https://www.linkedin.com/posts/...
---

Write the article here using Markdown.

## A section heading

Inline code looks like `context.Context`.

```go
func main() {
    fmt.Println("Fenced code blocks are formatted automatically")
}
```
````

Front-matter fields:

| Field | Required | Purpose |
| --- | --- | --- |
| `title` | Yes | Homepage link and article heading. |
| `date` | Yes | Sort order and published date, in `YYYY-MM-DD`. |
| `tags` | Recommended | Topics associated with the note. |
| `readingTime` | Optional | Human-readable estimate such as `5 min`. |
| `kind` | Optional | Set to `note` for shorter entries; otherwise it is a post. |
| `summary` | Recommended | Short article introduction. |
| `sourceUrl` | Optional | Original LinkedIn post or external source. |
After creating the file, add it to the appropriate section of `nav` in `zensical.toml`. Eleventy adds the note to the homepage and sorts notes newest-first; Zensical creates `/notes/<filename>/` with sidebar navigation, client-side search, a table of contents, syntax highlighting and code-copy controls.

For unpublished work, place the file under `src/content/notes/drafts/`. Zensical excludes that directory from production builds.

## Other editable content

- Homepage identity and email: `src/_data/site.json`
- Desk/current-work cards: `src/content/desk/*.md`
- Credentials and badge cards: `src/_data/credentials.json`
- Credential images and logos: `assets/`
- Homepage structure and visual styling: `src/index.njk`
- Shareable contact card at `/card/`: `src/card.njk`
- Article layout: `src/_includes/layouts/note.njk`
- Notes wiki configuration: `zensical.toml`
- Notes wiki theme overrides: `src/content/notes/stylesheets/extra.css`

## CI flow

GitHub Actions runs `.github/workflows/ci.yml` for every pull request and every push to `main`.

```text
push or pull request
        ↓
checkout repository
        ↓
Node.js from .nvmrc + npm cache
        ↓
uv + npm ci
        ↓
npm run build (Eleventy → Zensical)
```

A failed dependency installation, Eleventy build or Zensical build makes CI fail. Keep a pull request unmerged until this check passes.

## Vercel deployment flow

Import the GitHub repository into Vercel using:

- Framework preset: **Other**
- Build command: `npm run build`
- Output directory: `_site`
- Production branch: `main`

The build and output values are also declared in `vercel.json`.

```text
feature branch / pull request
        ↓
GitHub Actions build check
        ↓
Vercel preview deployment
        ↓
review preview URL
        ↓
merge to main
        ↓
GitHub Actions build + Vercel production deployment
        ↓
sushen.dev
```

Vercel serves the generated HTML, CSS, JavaScript and images from its CDN. There is no database, server function or runtime CMS.

## Recommended publishing workflow

1. Create a branch: `git switch -c post/article-slug`.
2. Add the Markdown file, update `zensical.toml`, and preview the homepage with `npm run dev` and the wiki with `npm run dev:wiki`.
3. Validate with `npm run build`.
4. Commit and push the branch.
5. Open a pull request and review its Vercel preview.
6. Merge only after CI passes and the preview looks correct.
7. Vercel deploys the merged `main` commit to production.
