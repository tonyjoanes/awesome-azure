export default {
  id: 'apim-versioning',
  cluster: 'api-management',
  title: 'APIM Versioning & Revisions',
  subtitle: 'Version sets, the Swagger import trap, URL schemes, safe iteration',
  difficulty: 'intermediate',
  readingTime: '16 min',
  prerequisites: [],
  scenario: `Northwind has deployed Azure API Management in front of their microservices. The order API is at v1 and product teams are starting to call it. The platform team needs to ship breaking changes for v2 while keeping v1 alive. A new developer has just discovered that "Import from OpenAPI" in the portal is the fastest way to update APIs — and they're about to use it on the production APIM instance.`,
  sections: [
    {
      heading: 'Versions vs Revisions — Not the Same Thing',
      body: `APIM has two distinct mechanisms for managing API lifecycle. Confusing them leads to production incidents.

**Revisions** are non-breaking iterations of the same API version. They let you make changes safely before making them current. A revision is not publicly accessible by default — you test it via the revision query parameter (\`?api-version=rev2\` or a revision-specific URL). When you're happy, you "make current" and it becomes the live version. Revisions are for safe, iterative development of an API.

**Versions** are breaking changes exposed under different URLs or headers. Version 1 and Version 2 can coexist, with different consumers using each. Versions are organised into **Version Sets** — a Version Set is a container that groups related API versions under a shared name.

**Version scheme options:**
- **Path-based**: \`/api/v1/orders\` and \`/api/v2/orders\` — most common, most visible
- **Query string**: \`/api/orders?api-version=2024-01\` — Azure REST API style
- **Header-based**: \`api-version: 2024-01\` in request header — cleanest URLs, harder to test in browser

Choose one scheme and stick to it. Mixing schemes across APIs in the same APIM instance confuses consumers.`,
      callouts: [
        {
          type: 'tip',
          text: 'Use revisions during development iterations and switch to a new version only when you have a breaking change. Most API changes are non-breaking — adding fields, adding optional parameters, adding new endpoints. Reserve versioning for removals, renamed fields, or behaviour changes.',
        },
      ],
      codeBlocks: [],
    },
    {
      heading: 'The Swagger Import Trap',
      body: `This is the incident that has happened to almost every team using APIM.

The developer opens the APIM portal, finds the "Import from OpenAPI specification" option, uploads the updated \`openapi.yaml\` for their API — and watches as 90% of the API's policies disappear.

**What happened:** The "Import" operation in APIM is an **overwrite**, not a merge. When you import an OpenAPI spec, APIM replaces the API definition with the contents of the spec. Any policies that aren't represented in the spec (rate limiting, auth, transformation, logging) are wiped. Any manually-added operations not in the spec are deleted.

If your API only has v1 in the spec and you import it to update an endpoint, you may also accidentally delete the v2 endpoints that were added manually.

**The safe way to update an API definition:**
1. **Use a Revision** — create a new revision, make your changes, test, then make current
2. **Update via ARM/Bicep/Terraform** — use IaC to manage all APIM configuration, including policies
3. **Update individual operations** — use the portal to edit specific operations rather than re-importing the whole spec
4. **If you must import** — create a new revision first, import to the revision, verify all policies and operations are intact, then make current`,
      callouts: [
        {
          type: 'gotcha',
          text: 'The "Import from OpenAPI" button in the Azure portal does not warn you that it will overwrite existing policies. There is no confirmation dialog listing what will be lost. This is one of the most common APIM production incidents.',
        },
        {
          type: 'war_story',
          text: 'See war story — this happened to Northwind exactly.',
        },
      ],
      codeBlocks: [
        {
          language: 'bash',
          title: 'Update a single operation without import',
          code: `# Update a specific operation's request/response schema
# without touching other operations or policies
az apim api operation update \\
  --resource-group rg-northwind-prod \\
  --service-name apim-northwind-prod \\
  --api-id orders-api;rev=2 \\
  --operation-id CreateOrder \\
  --description "Creates a new order. Breaking change: orderLines is now required."`,
        },
      ],
    },
    {
      heading: 'Creating a Version Set',
      body: `A Version Set in APIM groups your versioned APIs. You create it once, then create individual API versions that belong to it.

The steps:
1. Create a Version Set (name, display name, versioning scheme)
2. Create API v1 as part of the version set
3. When ready for v2, create API v2 in the same version set
4. Both are accessible simultaneously

The Version Set controls the common URL prefix. For path-based versioning with version set \`/orders\`, APIM routes:
- \`/orders/v1/*\` → v1 API
- \`/orders/v2/*\` → v2 API

**Deprecating old versions:** APIM lets you mark an API version as deprecated. This shows a warning in the developer portal and can be surfaced in API headers (\`Sunset\` header via policy). It does not automatically disable the version — you must explicitly delete it when you want to stop serving it.`,
      callouts: [
        {
          type: 'tip',
          text: 'Even if you only have one version today, set up the Version Set from the start. Adding versioning to an existing API later requires recreating the API entity and updating all consumer subscriptions. Five minutes now saves hours later.',
        },
      ],
      codeBlocks: [
        {
          language: 'bicep',
          title: 'APIM API with version set',
          code: `resource apimService 'Microsoft.ApiManagement/service@2023-03-01-preview' existing = {
  name: 'apim-northwind-prod'
}

resource versionSet 'Microsoft.ApiManagement/service/apiVersionSets@2023-03-01-preview' = {
  parent: apimService
  name: 'orders-version-set'
  properties: {
    displayName: 'Orders API'
    versioningScheme: 'Segment'
  }
}

resource ordersApiV1 'Microsoft.ApiManagement/service/apis@2023-03-01-preview' = {
  parent: apimService
  name: 'orders-v1'
  properties: {
    displayName: 'Orders API'
    apiVersion: 'v1'
    apiVersionSetId: versionSet.id
    path: 'orders'
    protocols: ['https']
    serviceUrl: 'https://orders-service.internal.northwind.com'
  }
}`,
        },
      ],
    },
  ],
  warStories: [
    {
      title: 'The Import That Deleted v2',
      body: `Northwind's orders API had been running v1 for three months. v2 was released two weeks ago with breaking changes to the order line item schema. Both versions were live and being used by different product teams.

A developer was updating the v1 OpenAPI spec to document a new optional field. They opened APIM in the portal, clicked into the v1 API, and used "Import from OpenAPI specification" to upload the updated spec.

Within minutes, the platform Slack channel lit up. The mobile app team's v2 calls were returning 404.

**What happened:** The developer had imported the spec to the wrong API. Or rather, APIM's portal had been confusing about which entity was selected. The import replaced the v2 API definition (not v1) with the v1 spec. All v2 operations were replaced with v1 operations. The policies on v2 (rate limiting, JWT validation, custom routing) were also overwritten.

**The fix:** No APIM backup had been taken. The team spent two hours reconstructing v2 from the Bicep files in the repository — fortunately, most of the API config was in IaC. The custom policies that had been edited manually in the portal were lost and had to be recreated from memory and Slack messages.

**Total impact:** v2 of the orders API was unavailable for 2.5 hours. Three product teams were blocked.

**The lesson:** Never use "Import from OpenAPI" on a live API in production without a revision. Manage all APIM configuration in Bicep/Terraform. If you have manually-edited policies that aren't in IaC, they don't exist — until they're lost and you discover they do.`,
    },
  ],
  quiz: [
    {
      type: 'concept',
      question: 'What is the key difference between an APIM Revision and an APIM Version?',
      options: [
        'Revisions are for breaking changes; Versions are for non-breaking changes',
        'Revisions are non-breaking iterations tested before going live; Versions are for breaking changes with separate URLs',
        'Revisions require a new subscription key; Versions use the same key',
        'Revisions are only available in Premium tier; Versions are available in all tiers',
      ],
      correct: 1,
      explanation: 'Revisions allow safe, iterative changes to an API that aren\'t exposed to consumers until you "make current." They\'re for non-breaking changes you want to test first. Versions expose breaking changes under different URLs or headers, allowing old and new versions to coexist for different consumers. You can have multiple revisions of each version.',
    },
    {
      type: 'scenario',
      question: 'A developer runs "Import from OpenAPI" on a production APIM API to update the spec. What is the risk?',
      options: [
        'The import will fail if the API has active subscriptions',
        'The import will add a new revision automatically',
        'The import will overwrite the existing API definition, deleting any policies or operations not in the spec',
        'The import will only update the documentation and not change the runtime behaviour',
      ],
      correct: 2,
      explanation: 'Import from OpenAPI is an overwrite operation. All existing policies, operations not in the spec, and manual configuration changes are deleted and replaced with the spec content. No warning is shown about what will be lost. This is the most common APIM production incident.',
    },
    {
      type: 'concept',
      question: 'You\'re setting up versioning for a new API that should use URLs like `/api/v1/orders` and `/api/v2/orders`. Which versioning scheme should you select in the Version Set?',
      options: ['Header', 'Query', 'Segment', 'Path'],
      correct: 2,
      explanation: 'In APIM terminology, path-segment versioning (where the version is a URL path segment like `/v1/`) is called "Segment." "Header" puts the version in a request header. "Query" puts it in a query string parameter. There\'s no option called "Path" — the correct term in the APIM UI is "Segment."',
    },
    {
      type: 'scenario',
      question: "You need to add a new required field to the orders API response. Existing consumers don't use this field, but new consumers will require it. Is this a version change or a revision change?",
      options: [
        'Version change — any field addition is breaking',
        'Revision change — adding fields to a response is non-breaking; existing consumers ignore extra fields',
        'Neither — this requires a new API product',
        'Version change — you need to maintain the old response schema',
      ],
      correct: 1,
      explanation: 'Adding fields to a response is generally non-breaking under the robustness principle — consumers should ignore unknown fields. This is a candidate for a revision: iterate on the current API version, test via the revision, make it current. A version change is warranted when you remove or rename fields, change data types, or change behaviour in ways existing consumers would break.',
    },
    {
      type: 'scenario',
      question: "Northwind wants to safely test policy changes on their production APIM without affecting live traffic. What should they do?",
      options: [
        'Create a new APIM instance for testing',
        'Apply the policy change, monitor for 5 minutes, roll back if problems occur',
        'Create a new revision, apply changes to the revision, test via the revision URL, then make current',
        'Use the policy simulation feature in APIM',
      ],
      correct: 2,
      explanation: 'Creating a new revision is exactly what revisions are for. The revision is not publicly accessible until you make it current, so you can apply and test policy changes without affecting live traffic. Testing via the revision URL lets you validate the new policy in the real production environment with real backends. There\'s no "policy simulation" feature in APIM. Creating a new APIM instance for testing is expensive and won\'t have the same configuration.',
    },
  ],
  quickReference: [
    { label: 'Revision', value: 'Non-breaking iteration; not public until "make current"' },
    { label: 'Version', value: 'Breaking change; separate URL/header/query param' },
    { label: 'Version Set', value: 'Container grouping related versions under one name' },
    { label: 'Import from OpenAPI', value: 'OVERWRITES existing config — use revisions instead' },
    { label: 'Path versioning example', value: '/orders/v1/* and /orders/v2/*' },
    { label: 'Versioning schemes', value: 'Segment (path), Query, Header' },
    { label: 'Revision test URL', value: '?api-version=rev{n} appended to request' },
    { label: 'Safe policy update flow', value: 'Create revision → apply changes → test → make current' },
  ],
}
