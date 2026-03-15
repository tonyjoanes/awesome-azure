export default {
  id: 'kql-for-practitioners',
  cluster: 'observability',
  title: 'KQL for Practitioners',
  subtitle: 'Queries you\'ll actually use — failures, latency percentiles, dependency tracking',
  difficulty: 'intermediate',
  readingTime: '20 min',
  prerequisites: [],
  scenario: `Northwind's Function Apps and App Services are all sending telemetry to Application Insights. At 2am the on-call engineer gets a PagerDuty alert: error rate spiked. They open Log Analytics and stare at a blank query editor. They know what they want to find but can't remember the KQL syntax. This module is the reference they wish they'd had.`,
  sections: [
    {
      heading: 'KQL Fundamentals in 5 Minutes',
      body: `Kusto Query Language (KQL) is a read-only query language for Azure Monitor and Application Insights. It's similar to SQL but processes data left-to-right through a pipeline of operators.

**Basic structure:**
\`\`\`
TableName
| operator1 arguments
| operator2 arguments
| operator3 arguments
\`\`\`

**Core operators you'll use most:**
- \`where\` — filter rows (like SQL WHERE)
- \`project\` — select/rename columns (like SQL SELECT)
- \`extend\` — add computed columns
- \`summarize\` — aggregate with group by
- \`order by\` / \`sort by\` — sort results
- \`take\` / \`limit\` — return N rows
- \`join\` — join two tables
- \`union\` — combine two tables
- \`render\` — visualise as chart

**Key Application Insights tables:**
- \`requests\` — incoming HTTP requests to your app
- \`exceptions\` — unhandled exceptions
- \`traces\` — custom log messages
- \`dependencies\` — outbound calls (HTTP, SQL, Service Bus, etc.)
- \`customEvents\` — custom events you track
- \`availabilityResults\` — availability test results
- \`pageViews\` — browser page views`,
      callouts: [
        {
          type: 'tip',
          text: 'KQL is case-sensitive for column names and string comparisons by default. `where name == "OrderCreated"` is not the same as `where name == "ordercreated"`. Use `=~` for case-insensitive comparison.',
        },
      ],
      codeBlocks: [
        {
          language: 'kql',
          title: 'First query — errors in the last hour',
          code: `requests
| where timestamp > ago(1h)
| where success == false
| project timestamp, name, resultCode, duration, cloud_RoleInstance
| order by timestamp desc`,
        },
      ],
    },
    {
      heading: 'Queries for Failure Investigation',
      body: `These are the queries you run at 2am when something is wrong.`,
      callouts: [],
      codeBlocks: [
        {
          language: 'kql',
          title: 'Error rate by operation in the last hour',
          code: `requests
| where timestamp > ago(1h)
| summarize
    total = count(),
    failures = countif(success == false),
    errorRate = round(100.0 * countif(success == false) / count(), 2)
  by name
| where failures > 0
| order by errorRate desc`,
        },
        {
          language: 'kql',
          title: 'Top exceptions with stack traces',
          code: `exceptions
| where timestamp > ago(1h)
| summarize count() by type, outerMessage, innermostMessage
| order by count_ desc
| take 20`,
        },
        {
          language: 'kql',
          title: 'Exceptions with full details for a specific error type',
          code: `exceptions
| where timestamp > ago(6h)
| where type contains "NullReferenceException"
| project timestamp, type, outerMessage, innermostMessage,
          operation_Name, cloud_RoleInstance,
          details = tostring(details)
| order by timestamp desc
| take 50`,
        },
        {
          language: 'kql',
          title: 'Correlate request failures with exceptions via operation ID',
          code: `let failedOps = requests
| where timestamp > ago(1h)
| where success == false
| project operation_Id, requestName = name, resultCode, requestDuration = duration;
exceptions
| where timestamp > ago(1h)
| join kind=inner failedOps on operation_Id
| project timestamp, requestName, resultCode, requestDuration,
          exceptionType = type, exceptionMessage = outerMessage
| order by timestamp desc`,
        },
      ],
    },
    {
      heading: 'Latency and Performance Queries',
      body: `Understanding p50, p95, and p99 latency matters more than averages. A slow outlier causing p99 to be 10x p50 affects real users.`,
      callouts: [
        {
          type: 'tip',
          text: 'Never trust averages for latency. A function that runs in 100ms 95% of the time and 10,000ms 5% of the time has an average of 595ms — which suggests "mostly fine" when users are experiencing 10-second waits. Always look at percentiles.',
        },
      ],
      codeBlocks: [
        {
          language: 'kql',
          title: 'Latency percentiles by operation',
          code: `requests
| where timestamp > ago(24h)
| summarize
    p50 = percentile(duration, 50),
    p95 = percentile(duration, 95),
    p99 = percentile(duration, 99),
    requestCount = count()
  by name
| order by p95 desc`,
        },
        {
          language: 'kql',
          title: 'Latency trend over time (for a specific operation)',
          code: `requests
| where timestamp > ago(24h)
| where name == "POST /api/orders"
| summarize
    p95 = percentile(duration, 95),
    p50 = percentile(duration, 50)
  by bin(timestamp, 15m)
| render timechart`,
        },
        {
          language: 'kql',
          title: 'Slow dependency calls',
          code: `dependencies
| where timestamp > ago(1h)
| where duration > 2000  // more than 2 seconds
| project timestamp, name, target, duration, success,
          resultCode, operation_Name, cloud_RoleInstance
| order by duration desc
| take 50`,
        },
      ],
    },
    {
      heading: 'Distributed Tracing Queries',
      body: `Application Insights links telemetry across services via \`operation_Id\`. A single user request that flows through APIM → Function App → Service Bus → another Function App will have the same \`operation_Id\` across all telemetry — if instrumentation is set up correctly.`,
      callouts: [
        {
          type: 'gotcha',
          text: 'Service Bus message processing breaks the operation chain by default in Azure Functions. Use the `Diagnostic-Id` message property to propagate the operation ID if you need end-to-end tracing through message queues. The Azure Functions Service Bus trigger does support this automatically in recent SDK versions.',
        },
      ],
      codeBlocks: [
        {
          language: 'kql',
          title: 'Full trace for a single operation ID',
          code: `let opId = "abc123def456";  // paste the operation_Id here
union requests, dependencies, exceptions, traces
| where operation_Id == opId
| project timestamp, itemType, name, duration, success,
          message, cloud_RoleName, cloud_RoleInstance
| order by timestamp asc`,
        },
        {
          language: 'kql',
          title: 'Find the operation ID for a failed order',
          code: `// First find the operation ID
requests
| where timestamp > ago(2h)
| where name contains "orders"
| where success == false
| where customDimensions.orderId == "ORD-12345"
| project operation_Id, timestamp, resultCode, duration
| take 5`,
        },
      ],
    },
  ],
  warStories: [
    {
      title: 'The Query That Found the Memory Leak',
      body: `Northwind's order processing Function App was randomly crashing every 6-8 hours with OutOfMemoryException. The team had been restarting it manually as a workaround for two weeks, thinking it was an Azure platform issue.

**The query that found it:**

\`\`\`kql
exceptions
| where timestamp > ago(7d)
| where type == "System.OutOfMemoryException"
| extend hourOfDay = datetime_part("Hour", timestamp)
| summarize count() by bin(timestamp, 1h)
| render timechart
\`\`\`

This showed the crashes were happening at regular 6-8 hour intervals and gradually getting more frequent — classic memory leak behaviour, not a platform issue.

Next query — what was running just before each crash:

\`\`\`kql
let crashTimes = exceptions
| where timestamp > ago(7d)
| where type == "System.OutOfMemoryException"
| project crashTime = timestamp;
requests
| join kind=inner (crashTimes) on $left.timestamp between (ago(10m)..crashTime)
| summarize count() by name
| order by count_ desc
\`\`\`

One operation — \`ProcessLargeOrderBatch\` — was always in the window before crashes. The operation loaded entire order history into memory for batch reconciliation, and the list was growing unbounded as the business grew. Six months ago the dataset was 10MB. Now it was 2GB.

**The fix:** Add pagination to the batch operation, loading orders in chunks of 1,000.

**The lesson:** KQL makes it possible to investigate patterns across days of telemetry in seconds. The team had been restarting the app for two weeks. A 10-minute KQL investigation found the root cause.`,
    },
  ],
  quiz: [
    {
      type: 'concept',
      question: 'Which KQL operator would you use to calculate the 95th percentile latency grouped by operation name?',
      options: [
        'where with a percentile filter',
        'summarize with percentile() aggregate function',
        'extend with percentile() function',
        'project with percentile() function',
      ],
      correct: 1,
      explanation: '`summarize` is the aggregation operator in KQL, equivalent to GROUP BY with aggregate functions in SQL. `percentile(duration, 95)` is the aggregate function. `where` filters rows, it doesn\'t compute aggregates. `extend` adds computed columns per row (not across rows). `project` selects/renames existing columns.',
    },
    {
      type: 'scenario',
      question: "You're investigating a failed order and have the operation_Id. Which query approach gets you all related telemetry (requests, exceptions, dependencies) in one result?",
      options: [
        'Query each table separately and compare timestamps',
        'Use `union requests, dependencies, exceptions` filtered by operation_Id',
        'Use `join` on all three tables',
        'Query the `traces` table which contains all telemetry types',
      ],
      correct: 1,
      explanation: '`union` combines rows from multiple tables with matching schemas. `union requests, dependencies, exceptions | where operation_Id == "..."` gives you all telemetry for that operation in one result set, ordered by timestamp. Each table has different columns but they share common ones like `timestamp`, `operation_Id`, `cloud_RoleName`. Joining all three tables would require complex multi-join syntax.',
    },
    {
      type: 'concept',
      question: 'What does `ago(1h)` return in KQL?',
      options: [
        'The string "1 hour ago"',
        'A datetime value representing 1 hour before the current query execution time',
        'A timespan of 1 hour for use in duration calculations',
        'The timestamp of the first record in the last hour',
      ],
      correct: 1,
      explanation: '`ago(1h)` returns a datetime value that is 1 hour before the current query execution time. It\'s commonly used in `where timestamp > ago(1h)` to filter to the last hour of data. The argument uses timespan literals: `1h` (1 hour), `1d` (1 day), `30m` (30 minutes), `7d` (7 days).',
    },
    {
      type: 'scenario',
      question: "You want to see the error rate trend over the last 24 hours in 15-minute buckets. Which function buckets timestamps into fixed intervals?",
      options: ['round()', 'bucket()', 'bin()', 'floor()'],
      correct: 2,
      explanation: '`bin(timestamp, 15m)` rounds timestamps down to the nearest 15-minute boundary, allowing you to group records into time buckets with `summarize ... by bin(timestamp, 15m)`. `bin()` is the standard KQL function for time bucketing. `floor()` works on numbers, not timestamps in this context. `bucket()` is not a KQL function. `round()` rounds numbers.',
    },
    {
      type: 'concept',
      question: 'Why should you use `percentile(duration, 95)` instead of `avg(duration)` for latency analysis?',
      options: [
        'percentile() is faster to compute than avg()',
        'avg() is not available in Application Insights tables',
        'Averages are skewed by outliers and can hide tail latency that affects real users',
        'percentile() works on both successful and failed requests; avg() does not',
      ],
      correct: 2,
      explanation: 'Averages can be misleading for latency. If 95% of requests take 100ms and 5% take 10,000ms, the average is 595ms — suggesting "mostly fine" when 5% of users experience 10-second waits. p95 tells you the worst latency that 95% of users experience. p99 shows the tail. This gives a much more accurate picture of real user experience.',
    },
  ],
  quickReference: [
    { label: 'Filter to last hour', value: 'where timestamp > ago(1h)' },
    { label: 'Count errors', value: 'summarize failures = countif(success == false)' },
    { label: 'Latency percentiles', value: 'summarize p95 = percentile(duration, 95) by name' },
    { label: 'Time buckets', value: 'by bin(timestamp, 15m)' },
    { label: 'Combine tables', value: 'union requests, dependencies, exceptions' },
    { label: 'Top N rows', value: 'take 50 (or limit 50)' },
    { label: 'Case-insensitive string match', value: 'where name =~ "ordercreated"' },
    { label: 'Substring match', value: 'where message contains "timeout"' },
    { label: 'Visualise as chart', value: 'render timechart (or barchart, piechart)' },
    { label: 'Trace a request end-to-end', value: 'union all tables | where operation_Id == "..."' },
  ],
}
