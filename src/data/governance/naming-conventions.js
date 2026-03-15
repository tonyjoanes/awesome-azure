export default {
  id: 'naming-conventions',
  cluster: 'governance',
  title: 'Naming Conventions That Scale',
  subtitle: 'A practical naming standard with real examples, abbreviations, and enforcement',
  difficulty: 'fundamentals',
  readingTime: '12 min',
  prerequisites: [],
  scenario: `Northwind's Azure estate has grown organically over 18 months. There are resources named "test-storage", "new-function-app", "mykeyvault2", and "ProductionServiceBus-FINAL". Nobody can find anything. The security team can't tell which resources are production without clicking into each one. Cost management is impossible because you can't tell which department owns what. It's time to define a naming standard before the mess gets worse.`,
  sections: [
    {
      heading: 'The Anatomy of a Good Azure Resource Name',
      body: `A good resource name communicates: **what is it, what does it do, which environment, and where**.

The recommended pattern:

\`\`\`
{resource-type}-{workload}-{environment}-{region}-{instance}
\`\`\`

**Component breakdown:**
- **resource-type** — abbreviated type prefix (see below)
- **workload** — the application or service name
- **environment** — prod, staging, dev, test
- **region** — short region code (uksouth → uks, eastus → eus)
- **instance** — number suffix when you have multiples (001, 002)

**Examples:**
- \`func-orders-prod-uks-001\` — Function App, orders workload, production, UK South, first instance
- \`st-northwind-prod-uks\` — Storage account (note: no hyphens allowed in storage names)
- \`kv-northwind-prod-uks\` — Key Vault
- \`sb-northwind-prod\` — Service Bus namespace
- \`rg-orders-prod-uks\` — Resource Group

**Why abbreviate the resource type?** Because the full name is already in the resource type in Azure. You don't need to call it \`functionapp-orders-prod\` — the resource type icon and column already tell you it's a Function App. The abbreviation is just enough to differentiate in names and logs.`,
      callouts: [
        {
          type: 'tip',
          text: 'Microsoft publishes recommended abbreviations for Azure resource types. Use their list as your starting point and only deviate where you have a good reason. Consistency across the industry means new team members can guess your naming.',
        },
        {
          type: 'gotcha',
          text: 'Storage account names have a 24-character limit and allow only lowercase letters and numbers — no hyphens. This forces you to abbreviate: `stnorthwindprod` or `stnwprod` rather than `st-northwind-prod`. Plan for this constraint when defining your naming standard.',
        },
      ],
      codeBlocks: [],
    },
    {
      heading: 'Resource Type Abbreviations',
      body: `Establish these once and document them somewhere everyone can find them (a wiki, a README in your IaC repo, a pinned Slack message).

Common abbreviations for Northwind's stack:

| Resource | Abbreviation | Example |
|----------|-------------|---------|
| Resource Group | rg | rg-orders-prod-uks |
| Virtual Network | vnet | vnet-northwind-prod-uks |
| Subnet | snet | snet-app, snet-data |
| Network Security Group | nsg | nsg-app-prod |
| App Service | app | app-portal-prod-uks |
| Function App | func | func-orders-prod-uks |
| App Service Plan | asp | asp-northwind-prod-uks |
| Storage Account | st | stnorthwindprod (no hyphens) |
| Key Vault | kv | kv-northwind-prod-uks |
| Service Bus | sb | sb-northwind-prod |
| API Management | apim | apim-northwind-prod |
| Container Registry | cr | crnorthwindprod (no hyphens) |
| Managed Identity | id | id-northwind-functions-prod |
| Log Analytics Workspace | log | log-northwind-prod-uks |
| Application Insights | appi | appi-orders-prod-uks |
| Cosmos DB Account | cosmos | cosmos-northwind-prod |
| Azure SQL Server | sql | sql-northwind-prod-uks |
| Azure SQL Database | sqldb | sqldb-orders-prod |`,
      callouts: [
        {
          type: 'tip',
          text: 'For subnets, name them by purpose, not by IP range: `snet-app`, `snet-data`, `snet-pe` (private endpoints). You\'ll forget what `snet-10-10-1-0` means. You\'ll never forget what `snet-app` means.',
        },
      ],
      codeBlocks: [],
    },
    {
      heading: 'Environment and Region Codes',
      body: `Keep environment codes short and unambiguous:

| Environment | Code |
|-------------|------|
| Production | prod |
| Staging | staging (not stg — too similar to storage) |
| Development | dev |
| Test | test |
| Demo | demo |

For region codes, use recognisable short codes:

| Region | Code |
|--------|------|
| UK South | uks |
| UK West | ukw |
| West Europe | weu |
| North Europe | neu |
| East US | eus |
| West US 2 | wus2 |

**Should every resource name include the region?**

Yes — for regional resources (Function Apps, Storage, VNets). No — for global resources (Resource Groups you're using as logical containers, global services like Front Door).

Region in the name is invaluable when you have multi-region deployments and you're debugging at 3am trying to figure out which Log Analytics workspace to query.`,
      callouts: [
        {
          type: 'gotcha',
          text: 'Avoid "prod" as a suffix — the convention is "prefix with type, workload in middle, environment near end." `orders-prod-func` violates the convention and breaks alphabetical grouping in the portal. `func-orders-prod` groups all Function Apps together when sorted.',
        },
      ],
      codeBlocks: [
        {
          language: 'bicep',
          title: 'Naming in Bicep using parameters',
          code: `param workloadName string = 'orders'
param environment string = 'prod'
param location string = 'uksouth'

var regionCode = {
  uksouth: 'uks'
  ukwest: 'ukw'
  westeurope: 'weu'
  eastus: 'eus'
}[location]

var namingPrefix = '${workloadName}-${environment}-${regionCode}'

resource functionApp 'Microsoft.Web/sites@2023-01-01' = {
  name: 'func-${namingPrefix}'
  // ...
}

resource keyVault 'Microsoft.KeyVault/vaults@2023-07-01' = {
  name: 'kv-${namingPrefix}'
  // ...
}`,
        },
      ],
    },
    {
      heading: 'Enforcing Naming via Azure Policy',
      body: `Documentation without enforcement is just a wish. Once you have a naming standard, enforce it with Azure Policy.

**Pattern enforcement with Policy:**

The built-in policy "Require a tag on resources" can be combined with custom policies that use the \`match\` condition to enforce naming patterns.

Example: enforce that all Function Apps must start with \`func-\`:
\`\`\`json
{
  "if": {
    "allOf": [
      { "field": "type", "equals": "Microsoft.Web/sites" },
      { "field": "kind", "contains": "functionapp" },
      { "field": "name", "notMatch": "func-*" }
    ]
  },
  "then": { "effect": "deny" }
}
\`\`\`

**Practical approach for existing environments:**
Don't start with \`deny\` mode on an existing environment — you'll block all deployments. Start with \`audit\` mode to identify non-compliant resources, then plan a remediation, then switch to \`deny\` for new resources.

Rename existing resources where possible (most Azure resources support rename via ARM). Where they don't (Storage accounts, Key Vaults), plan a migration and document the legacy names.`,
      callouts: [
        {
          type: 'tip',
          text: 'Azure Policy with audit mode generates compliance reports in the Policy blade. Run these monthly and track the compliance percentage. Make it a team metric — "we\'re at 73% naming compliance and improving by 5% per sprint" is actionable. "everyone should use the naming standard" is not.',
        },
      ],
      codeBlocks: [],
    },
  ],
  warStories: [
    {
      title: 'The Three-Hour Incident That Was Thirty Seconds Without Naming',
      body: `Northwind had an incident. The order processing Function App was failing. The on-call engineer opened the Azure portal and searched for the Function App. There were 47 resources with "function" in the name across 3 subscriptions. Eight were plausibly related to order processing.

The engineer spent 20 minutes clicking through resources trying to identify the right one. They looked at App Insights — there were 12 Application Insights instances with names like "app-insights-orders", "orders-ai", "ai-orders-prod", and "ApplicationInsights1".

They found the right one by checking the resource group, which was named "OrderProcessingResources-PROD-V2". Once in the right Application Insights, the error was immediately obvious.

**Total time to identify root cause:** 3 minutes.
**Total time to find the right resources:** 47 minutes.

If resources had been named \`func-orders-prod-uks\`, \`appi-orders-prod-uks\`, \`rg-orders-prod-uks\`, the identification would have taken 30 seconds. Everything with "orders-prod" would have appeared together in search results.

**The lesson:** Naming conventions have no impact on normal operations. They have enormous impact on incident response, when cognitive load is highest and time is shortest. This is exactly when you need them most.`,
    },
  ],
  quiz: [
    {
      type: 'concept',
      question: 'Following the pattern `{type}-{workload}-{environment}-{region}`, what is the correct name for a Key Vault used by the payments workload in production in UK South?',
      options: [
        'keyvault-payments-prod-uksouth',
        'payments-kv-prod',
        'kv-payments-prod-uks',
        'kv-prod-payments-uks',
      ],
      correct: 2,
      explanation: '`kv-payments-prod-uks` follows the pattern: type abbreviation (kv), workload (payments), environment (prod), region code (uks). Option A uses the full resource type name and full region name. Option B puts the type in the middle, breaking alphabetical grouping. Option D puts environment before workload, making sorting less useful.',
    },
    {
      type: 'concept',
      question: 'Why can\'t you name an Azure Storage account `st-northwind-prod-uks`?',
      options: [
        'Storage account names cannot contain the word "northwind"',
        'Storage accounts are global resources and don\'t need a region suffix',
        'Storage account names only allow lowercase letters and numbers — no hyphens — and have a 24-character limit',
        'Storage account names must start with "storage"',
      ],
      correct: 2,
      explanation: 'Azure Storage account names have strict constraints: only lowercase alphanumeric characters, 3–24 characters, no hyphens or special characters, globally unique. `st-northwind-prod-uks` contains hyphens which are not allowed. You\'d use `stnorthwindproduks` or abbreviate: `stnwprod`.',
    },
    {
      type: 'scenario',
      question: "Northwind wants to enforce naming conventions across their subscription. They have existing resources with non-compliant names. What Azure Policy effect should they start with?",
      options: [
        'Deny — immediately enforce the standard',
        'Audit — identify non-compliant resources without blocking deployments',
        'Modify — automatically rename non-compliant resources',
        'Append — add the correct prefix to existing names',
      ],
      correct: 1,
      explanation: 'Start with `audit` mode on existing environments. Audit reports non-compliance without blocking anything. This lets you inventory the problem, plan remediation, and communicate to teams before enforcing. Starting with `deny` on an existing environment would block all new deployments that use old names — including legitimate infrastructure updates. `Modify` can change tags, not resource names. `Append` adds to tag values, not names.',
    },
    {
      type: 'concept',
      question: 'Why is including the environment code (prod/dev/test) in resource names valuable?',
      options: [
        'Azure requires it for billing purposes',
        'It allows resources to be automatically moved between environments',
        'It immediately communicates blast radius during incidents and makes accidental cross-environment access obvious',
        'It is required for Azure Policy compliance',
      ],
      correct: 2,
      explanation: 'Including environment in the name provides immediate visual context. During an incident, "I\'m looking at func-orders-prod" vs "func-orders-dev" prevents accidentally debugging the wrong environment. It also makes cross-environment mistakes obvious — a script that accidentally runs against "kv-payments-prod" when you meant "kv-payments-dev" is visually jarring rather than silently dangerous.',
    },
  ],
  quickReference: [
    { label: 'Naming pattern', value: '{type}-{workload}-{environment}-{region}' },
    { label: 'Function App abbreviation', value: 'func' },
    { label: 'Storage account abbreviation', value: 'st (no hyphens: stnorthwindprod)' },
    { label: 'Key Vault abbreviation', value: 'kv' },
    { label: 'Resource Group abbreviation', value: 'rg' },
    { label: 'Virtual Network abbreviation', value: 'vnet' },
    { label: 'Subnet abbreviation', value: 'snet' },
    { label: 'Service Bus abbreviation', value: 'sb' },
    { label: 'Application Insights abbreviation', value: 'appi' },
    { label: 'Managed Identity abbreviation', value: 'id' },
    { label: 'UK South region code', value: 'uks' },
    { label: 'Enforcement approach', value: 'Start with audit, then deny for new resources' },
  ],
}
