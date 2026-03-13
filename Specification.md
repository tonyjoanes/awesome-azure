Azure Mastery — Product Specification
Overview
Azure Mastery is a free, interactive learning platform for Azure practitioners who learn best through real-world scenarios rather than abstract documentation. It follows a fictional company — Northwind Industries — as they migrate to and operate on Azure, grounding every concept in practical decisions, mistakes, and war stories.
Hosted on GitHub Pages. Built with React. No backend required.
Target User
Mid-level developers and DevOps/platform engineers who already use Azure but don't deeply understand the "why" behind services, networking, identity, and architecture. They can deploy a Function App but couldn't explain why their private endpoint isn't resolving, or why their Service Bus messages are dead-lettering.
Design & Aesthetic
Developer terminal aesthetic:
Dark theme throughout — dark background (#0a0a0f or similar), monospace fonts for code and UI chrome
Primary accent colour: a bright terminal green (#00ff9f or similar) for highlights, progress, active states
Secondary accent: amber/orange (#ffb800) for warnings, tips, and quiz feedback
Error/incorrect: red (#ff4444)
Typography: monospace display font (e.g. JetBrains Mono, IBM Plex Mono, or Fira Code) for headings and navigation. A clean readable mono or sans-serif for body content — readability matters for long-form learning
Subtle scanline or CRT effects on headers/hero areas (don't overdo it — atmospheric, not distracting)
Terminal-style UI elements: command prompt cursors on section titles, bracket-delimited labels like [MODULE], [QUIZ], [WAR STORY], blinking cursor on loading states
Code blocks styled to look like actual terminal output
Minimal borders — use spacing and colour to separate sections
Progress bars styled as terminal loading bars: [████████░░░░] 67%
Animations: subtle typewriter effect on first load of module titles, fade-in for content sections
Key principle: It should feel like a beautifully designed developer tool, not a corporate LMS. Think "what if Vercel designed a learning platform for terminal lovers."
Content Structure
The Northwind Industries Story
Every module is grounded in a shared fictional scenario. Northwind Industries is a mid-sized UK logistics company migrating from on-prem to Azure. They have:
A .NET monolith being broken into microservices
A platform engineering team (2-3 people) building the foundations
Product teams who want to ship fast and don't care about infrastructure
A security team who wants everything locked down
A CTO who reads Azure blog posts and asks "why aren't we using this?"
Legacy integrations that can't be easily changed
Budget pressure — they can't just throw money at Premium SKUs
This creates natural tension and realistic scenarios. Every module references Northwind's journey so concepts connect across topics.
Topic Clusters
Content is organised into topic clusters. Users can pick their own path — no enforced linear order. However, each cluster shows recommended prerequisites (e.g. "Networking" is recommended before "Private Endpoints Deep Dive").
Cluster 1: Networking & Connectivity
VNet Fundamentals (subnets, NSGs, address space planning, ASGs)
Private Endpoints Deep Dive (vs service endpoints, DNS zones, the resolution chain)
Hub-and-Spoke Topology (peering, centralised DNS, shared services)
Front Door, Application Gateway & Traffic Manager (decision tree, WAF, routing)
DNS in Azure (Private DNS Zones, Azure DNS, custom domains, split-horizon)
Cluster 2: Compute
The Compute Decision Tree (App Services vs Functions vs Container Apps vs AKS vs VMs — when and why)
App Services Deep Dive (service plans, SKUs, deployment slots, scaling, VNet integration)
Azure Functions Deep Dive (trigger types, connection strings vs App Config, isolated worker model, cold starts, Durable Functions patterns, retry and poison messages)
Container Apps (vs AKS, Dapr integration, scaling rules, revisions, ingress)
Container Registries (builds, geo-replication, private access, image scanning)
Cluster 3: Messaging & Events
Service Bus Fundamentals (queues vs topics vs subscriptions, dead-lettering, sessions)
Event Grid vs Event Hubs vs Service Bus (decision tree with real scenarios)
Designing Reliable Messaging (at-least-once, idempotency, poison message handling, DLQ monitoring)
Event-Driven Architecture Patterns (saga, choreography vs orchestration, outbox pattern)
Cluster 4: API Management
APIM Fundamentals (products, subscriptions, policies, developer portal)
API Versioning & Revisions (version sets, the Swagger import trap, URL schemes)
APIM Policies Deep Dive (rate limiting, transformation, caching, mock responses, error handling)
APIM with Private Backends (VNet integration, internal mode, private endpoints behind APIM)
Cluster 5: Identity & Security
Managed Identities (system vs user-assigned, when to use which, token acquisition)
RBAC in Practice (scope hierarchy, built-in vs custom roles, common role assignments by scenario)
Key Vault Patterns (secret rotation, Key Vault references in App Settings, certificate management)
Workload Identity for Containers (federated credentials, AKS workload identity)
Zero Trust Networking (combining NSGs, private endpoints, managed identities, and conditional access)
Cluster 6: Observability & Monitoring
App Insights Fundamentals (instrumentation, telemetry types, sampling, costs)
KQL for Practitioners (queries you'll actually use — failures, latency percentiles, dependency tracking)
Azure Workbooks (building dashboards, parameterised queries, linking workbooks)
Alerting That Works (action groups, dynamic thresholds, alert fatigue, escalation patterns)
Distributed Tracing (correlation across Functions, APIM, Service Bus — following a request end to end)
Cluster 7: Governance & Organisation
Naming Conventions That Scale (a practical naming standard with real examples)
Tagging Strategy (cost centre, environment, owner, automation tags, enforcement via Policy)
Resource Group Design (lifecycle boundaries, what goes together, what doesn't)
Azure Policy (built-in vs custom, audit vs deny, initiative definitions)
Subscription & Management Group Design (when you need multiple subs, hierarchy patterns)
Cost Management (budgets, cost analysis, reserved instances, right-sizing)
Cluster 8: Infrastructure as Code
Bicep Fundamentals (modules, parameters, variables, outputs, what-if)
Bicep Module Patterns (shared modules, module registries, versioning)
Environment Configuration (parameter files, Key Vault parameter references, conditional resources)
Deployment Pipelines (Azure DevOps vs GitHub Actions, environments, approvals, what-if gates)
State and Drift (how ARM tracks state, dealing with manual portal changes, import)
Cluster 9: Deployments & DevOps Patterns
Deployment Slots & Blue-Green (slot settings, swap behaviour, warming, auto-swap)
Container Deployments (ACR builds, image tagging strategies, rollback)
Feature Flags & Progressive Rollout (App Configuration feature flags, percentage rollout)
GitOps for Azure (Flux, ArgoCD concepts applied to Azure, reconciliation)
Cluster 10: Portal Power User & Tips
Customising the Azure Portal (dashboards, pinning, favourites, keyboard shortcuts)
Resource Graph Explorer (cross-subscription queries, finding orphaned resources)
Azure CLI Tips & Tricks (queries, output formatting, scripting patterns)
Cost Analysis & Budgets (the views that actually help, anomaly detection)
Module Format
Each module follows a consistent structure:
1. Header
Module title
Cluster name
Estimated reading time
Difficulty indicator: [FUNDAMENTALS], [INTERMEDIATE], [ADVANCED]
Prerequisites (links to other modules)
2. Scenario Setup
A 2-3 paragraph Northwind Industries scenario that sets up why this topic matters right now. Written in second person — "You're the platform engineer and the security team has just mandated..."
3. Content Sections
3-6 sections per module. Each section has:
A clear heading
Explanation in plain language — no Microsoft docs copy-paste, no marketing speak
Real-world context: when you'd use this, when you wouldn't, what goes wrong
Code snippets where relevant (Bicep, KQL, C#, CLI commands) in terminal-styled blocks
Diagrams where helpful (use Mermaid or simple ASCII art in terminal style)
Callout blocks:
[TIP] — practical advice
[GOTCHA] — common mistake or surprising behaviour
[WAR STORY] — a Northwind scenario showing a real failure and resolution
4. War Story
Every module has at least one detailed war story — a realistic production incident or architectural mistake at Northwind, how it manifested, how it was diagnosed, and how it was fixed. These should feel like genuine post-mortems. Examples:
"The Function App that couldn't reach Cosmos DB" (DNS resolution with private endpoints)
"The APIM import that deleted v2" (Swagger import only referencing one version)
"The Service Bus that stopped processing at 3am" (lock duration expiry under load)
"The deployment slot swap that took down production" (slot settings vs non-slot settings)
"The managed identity that worked in staging but not production" (scope/role assignment per environment)
5. Quiz
4-6 questions per module. Mix of:
Scenario questions (60%): "Northwind's Function App can't connect to Storage via private endpoint. The connection string is correct. What's the first thing you check?" — multiple choice, with detailed explanation for each answer (including why wrong answers are wrong)
Concept checks (40%): "How many usable IPs in a /27 subnet in Azure?" — reinforcing key facts
Quiz design principles:
Every wrong answer should be a plausible mistake someone would actually make
Explanations should teach, not just confirm — "B is correct because... A is wrong because although it seems right, in practice..."
Reference Northwind scenarios in explanations to reinforce the story
6. Quick Reference
A condensed cheat-sheet at the end of each module. Key commands, decision trees, or comparison tables that someone would want to bookmark. Styled as a terminal reference card.
App Features
Progress Tracking
Track which modules are completed (quiz passed with 80%+ score)
Per-cluster progress bar in terminal style
Overall completion percentage on the home/dashboard screen
State persisted in the app's storage (the app uses a persistent storage API — see technical notes)
Home / Dashboard
Overview of all clusters with progress
A "recommended next" suggestion based on what's been completed and what prerequisites are met
Total modules completed / total modules
Last accessed module for quick resume
Navigation
Sidebar or top nav showing all clusters
Within a cluster, list of modules with completion state
Breadcrumb: Cluster > Module > Section
Keyboard navigation friendly
Quiz Interaction
One question at a time
Select answer, then reveal explanation (don't show explanation until answered)
Show correct/incorrect with colour coding (green/red)
Running score within the quiz
End-of-quiz summary with score and option to retry
Must score 80%+ to mark module as complete
Search
Full-text search across all module content
Results show module name, section, and a snippet
Useful for "I know I read about DNS zones somewhere" moments
Technical Architecture
Stack
React (JSX) — single page application
Tailwind CSS (utility classes only, no compiler — use pre-defined classes)
GitHub Pages hosting — static files only, no server
Persistent storage API — for progress tracking across sessions (the app has access to a window.storage API for key-value persistence)
Content Storage
All learning content is stored as structured data within the React app (JSON or JS modules). No external CMS or API calls needed. Content structure:
src/
  data/
    clusters.js          — cluster metadata (name, icon, colour, description)
    networking/
      vnet-fundamentals.js
      private-endpoints.js
      ...
    compute/
      compute-decision-tree.js
      app-services.js
      ...
  components/
    Layout/              — shell, sidebar, nav
    Dashboard/           — home screen, progress overview
    ClusterView/         — list modules in a cluster
    ModuleView/          — render module content
    Quiz/                — quiz interaction
    Search/              — full-text search
    ProgressBar/         — terminal-style progress
    CodeBlock/           — syntax-highlighted code display
    Callout/             — tip, gotcha, war-story blocks
Content Module Schema
Each module JS file exports:
export default {
  id: "vnet-fundamentals",
  cluster: "networking",
  title: "VNet Fundamentals",
  subtitle: "Subnets, NSGs, address space planning",
  difficulty: "fundamentals",       // fundamentals | intermediate | advanced
  readingTime: "15 min",
  prerequisites: [],                // array of module IDs
  scenario: "Northwind Industries is moving their on-prem .NET monolith to Azure...",
  sections: [
    {
      heading: "What is a VNet, really?",
      body: "Think of a VNet as...",   // Markdown-ish content with support for inline code
      callouts: [
        { type: "tip", text: "Plan address space bigger than you think..." },
        { type: "gotcha", text: "A VNet is scoped to a single region..." }
      ],
      codeBlocks: [
        { language: "bicep", title: "Creating a VNet", code: "resource vnet..." }
      ]
    }
  ],
  warStories: [
    {
      title: "The DNS Resolution Mystery",
      body: "Northwind deployed a Function App with VNet integration..."
    }
  ],
  quiz: [
    {
      type: "scenario",              // scenario | concept
      question: "Northwind's Function App can't connect to Storage...",
      options: ["Option A", "Option B", "Option C", "Option D"],
      correct: 1,                    // zero-indexed
      explanation: "DNS resolution is almost always the culprit..."
    }
  ],
  quickReference: [
    { label: "Azure reserves per subnet", value: "5 IPs (first 4 + broadcast)" },
    { label: "Private DNS Zone for Blob", value: "privatelink.blob.core.windows.net" }
  ]
}
Progress State Schema
// Stored via window.storage API
{
  completedModules: ["vnet-fundamentals", "private-endpoints"],
  quizScores: {
    "vnet-fundamentals": { score: 5, total: 6, lastAttempt: "2026-03-13" },
    "private-endpoints": { score: 4, total: 5, lastAttempt: "2026-03-14" }
  },
  lastAccessedModule: "service-bus-fundamentals",
  lastAccessedCluster: "messaging"
}
Routing
Use hash-based routing for GitHub Pages compatibility:
#/ — Dashboard
#/cluster/:clusterId — Cluster view (list modules)
#/module/:moduleId — Module content
#/module/:moduleId/quiz — Quiz for a module
#/search?q=term — Search results
Content Priorities for MVP
Build these modules first to prove the concept with a meaningful cross-section:
VNet Fundamentals (Networking) — foundational, everyone needs this
Private Endpoints Deep Dive (Networking) — the thing that confuses everyone
Azure Functions Deep Dive (Compute) — directly relevant, lots of gotchas
Service Bus Fundamentals (Messaging) — common and poorly understood
APIM Versioning & Revisions (API Management) — real pain point
Managed Identities (Identity) — essential for everything
KQL for Practitioners (Observability) — practical daily use
Naming Conventions That Scale (Governance) — quick win, universally useful
This gives at least one module per cluster for the major clusters, plus enough depth in Networking to show how modules connect.
Content Tone
Second person, present tense: "You need to..." not "One should..."
Direct and opinionated — state best practices clearly, don't hedge everything
Conversational but technical — like a senior engineer explaining to a competent mid-level
Acknowledge complexity honestly — "This is genuinely confusing and here's why..."
Use humour sparingly and naturally — not forced jokes, but wry observations about Azure's quirks
Never copy Microsoft docs phrasing — always explain in fresh, plain language
British English spelling (colour, organisation, etc.)
Future Enhancements (Post-MVP)
Interactive architecture diagrams (click to explore components)
"Build along" challenges — Bicep templates to deploy and explore
Comparison mode — side by side comparison of similar services
Bookmarking sections
Dark/light theme toggle (start dark-only for MVP)
Export progress report
Community war stories — submit your own via GitHub Issues/PRs
Spaced repetition quiz review of past modules
Deployment
Static React build deployed to GitHub Pages
GitHub Actions workflow for build and deploy on push to main
Custom domain optional (e.g. azure-mastery.dev)
Success Criteria
The app is successful if:
A developer can open it, pick a topic they're fuzzy on, and within 20 minutes understand the concept well enough to make better decisions at work
The quizzes catch genuine knowledge gaps (not trivial recall)
The war stories make people think "oh, that's happened to me"
It feels like a tool a developer would actually bookmark, not another abandoned tutorial
