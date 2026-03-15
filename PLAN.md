# Azure Mastery — Implementation Plan

## Overview

Build a static React SPA hosted on GitHub Pages that teaches Azure concepts through the fictional Northwind Industries narrative. Terminal aesthetic, hash-based routing, progress tracking via `window.storage`.

---

## Stack

- **Vite** — build tooling (fast dev + static output for GitHub Pages)
- **React 18** — JSX component model
- **Tailwind CSS v3** — utility classes; minimal custom config
- **React Router (hash mode)** — `#/` routes for GitHub Pages compatibility
- **GitHub Actions** — build and deploy to `gh-pages` branch

---

## Phase 1 — Project Scaffold

1. `npm create vite@latest . -- --template react`
2. Install deps: `react-router-dom`, `tailwindcss`, `autoprefixer`, `postcss`
3. Configure Tailwind with terminal colour palette:
   - `bg-terminal`: `#0a0a0f`
   - `green-neon`: `#00ff9f`
   - `amber-warn`: `#ffb800`
   - `red-error`: `#ff4444`
   - Font families: JetBrains Mono (via Google Fonts CDN)
4. Set `base: './'` in `vite.config.js` for GitHub Pages asset paths
5. Configure `HashRouter` in `main.jsx`

---

## Phase 2 — Project Structure

```
src/
  data/
    clusters.js                  ← cluster metadata array
    networking/
      vnet-fundamentals.js
      private-endpoints.js
    compute/
      azure-functions.js
    messaging/
      service-bus-fundamentals.js
    api-management/
      apim-versioning.js
    identity/
      managed-identities.js
    observability/
      kql-for-practitioners.js
    governance/
      naming-conventions.js
  components/
    Layout/
      Layout.jsx                 ← shell: sidebar + main area
      Sidebar.jsx                ← cluster nav + progress
      TopNav.jsx                 ← breadcrumb + search icon
    Dashboard/
      Dashboard.jsx              ← overview, progress, recommended next
      ClusterCard.jsx
    ClusterView/
      ClusterView.jsx            ← module list for a cluster
      ModuleCard.jsx
    ModuleView/
      ModuleView.jsx             ← orchestrates sections, callouts, war stories
      SectionBlock.jsx
      CalloutBlock.jsx           ← [TIP] / [GOTCHA] / [WAR STORY]
      CodeBlock.jsx              ← terminal-styled syntax highlight
      QuickReference.jsx         ← cheat-sheet table
    Quiz/
      Quiz.jsx                   ← one question at a time, score tracking
      QuizQuestion.jsx
      QuizResult.jsx
    Search/
      Search.jsx                 ← full-text search over all module content
      SearchResult.jsx
    ProgressBar/
      ProgressBar.jsx            ← terminal [████░░░] style
  hooks/
    useProgress.js               ← read/write window.storage progress state
    useSearch.js                 ← search index builder + query
  App.jsx                        ← route definitions
  main.jsx                       ← HashRouter entry point
  index.css                      ← Tailwind directives + global terminal styles
```

---

## Phase 3 — Routing

| Route | Component |
|---|---|
| `#/` | Dashboard |
| `#/cluster/:clusterId` | ClusterView |
| `#/module/:moduleId` | ModuleView |
| `#/module/:moduleId/quiz` | Quiz |
| `#/search?q=term` | Search |

---

## Phase 4 — Progress State

Stored via `window.storage` (key-value persistence API):

```js
{
  completedModules: [],
  quizScores: { "<moduleId>": { score, total, lastAttempt } },
  lastAccessedModule: null,
  lastAccessedCluster: null
}
```

`useProgress` hook wraps `window.storage` reads/writes and exposes:
- `markComplete(moduleId)`
- `saveQuizScore(moduleId, score, total)`
- `setLastAccessed(moduleId, clusterId)`
- `isComplete(moduleId)`
- `getClusterProgress(clusterId)` → `{ done, total }`

---

## Phase 5 — Content (8 MVP Modules)

Each file exports a module object matching the Content Module Schema in the spec.

| Module | Cluster | Difficulty |
|---|---|---|
| `vnet-fundamentals` | networking | FUNDAMENTALS |
| `private-endpoints` | networking | INTERMEDIATE |
| `azure-functions` | compute | INTERMEDIATE |
| `service-bus-fundamentals` | messaging | FUNDAMENTALS |
| `apim-versioning` | api-management | INTERMEDIATE |
| `managed-identities` | identity | INTERMEDIATE |
| `kql-for-practitioners` | observability | INTERMEDIATE |
| `naming-conventions` | governance | FUNDAMENTALS |

Each module includes:
- Scenario setup (Northwind context)
- 3–6 content sections with callouts and code blocks
- 1+ war story
- 4–6 quiz questions (60% scenario / 40% concept)
- Quick reference cheat sheet

---

## Phase 6 — UI Polish

- Typewriter effect on module title load (CSS animation + JS)
- Scanline overlay on hero/header areas (CSS pseudo-element)
- Blinking cursor (`█`) on loading states
- Terminal progress bars: `[████████░░░░] 67%`
- Bracket labels: `[MODULE]`, `[QUIZ]`, `[WAR STORY]`, `[TIP]`, `[GOTCHA]`
- Code blocks: dark terminal background, green text, language label

---

## Phase 7 — Search

`useSearch` hook builds a flat index at startup:
- For each module: index `title`, `subtitle`, section `heading` + `body` text
- Simple substring / word match (no external lib needed for MVP)
- Returns `{ moduleId, title, sectionHeading, snippet }` results

---

## Phase 8 — GitHub Actions Deployment

`.github/workflows/deploy.yml`:
- Trigger: push to `main`
- Steps: checkout → Node setup → `npm ci` → `npm run build` → deploy `dist/` to `gh-pages` branch

---

## Build Order (sequential)

1. **Scaffold** — Vite + React + Tailwind configured, dev server running
2. **Shell** — Layout, Sidebar, TopNav, routing wired up
3. **Data** — `clusters.js` + all 8 module data files
4. **Dashboard** — progress overview rendering from data
5. **ClusterView** — module list
6. **ModuleView** — sections, callouts, code blocks, war stories, quick reference
7. **Quiz** — full interaction loop, scoring, completion marking
8. **Search** — index + results page
9. **Progress hook** — `window.storage` integration throughout
10. **Polish** — terminal animations, scanlines, accessibility pass
11. **Deploy** — GitHub Actions workflow, verify on GitHub Pages

---

## Decisions / Constraints

- **No external UI library** — hand-rolled components only (fits the "tool" aesthetic)
- **No syntax highlight library** — code blocks get terminal styling; language labels added manually (keep deps minimal)
- **No external search lib** — simple in-memory substring search sufficient for 8 modules
- **British English** throughout all content copy
- **Tailwind CDN not used** — full Tailwind build via PostCSS for tree-shaking and custom palette
