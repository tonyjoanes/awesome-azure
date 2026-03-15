export default {
  id: 'azure-functions',
  cluster: 'compute',
  title: 'Azure Functions Deep Dive',
  subtitle: 'Triggers, isolated worker model, cold starts, Durable Functions, retry patterns',
  difficulty: 'intermediate',
  readingTime: '25 min',
  prerequisites: ['vnet-fundamentals'],
  scenario: `Northwind's order processing team wants to move from a scheduled .NET console app running on a VM to Azure Functions. They have event-driven workloads (Service Bus triggers), scheduled jobs, and an HTTP API that product teams call. The senior developer has heard horror stories about cold starts killing SLAs and dead-lettered messages piling up over the weekend. You need to understand Functions deeply enough to architect this correctly.`,
  sections: [
    {
      heading: 'The Isolated Worker Model — and Why It Matters',
      body: `Azure Functions has two execution models for .NET: **in-process** (legacy) and **isolated worker** (current). If you're starting a new Function App in .NET today, use isolated worker. Always.

**In-process** runs your code inside the Functions host process. You're coupled to the host's runtime version, you share the same dependency tree, and you cannot use newer .NET versions independently of the host.

**Isolated worker** runs your code in a separate worker process. The host and your code communicate over gRPC. This means:
- You can use any .NET version independently
- Full dependency isolation — no conflicts with the host
- Cleaner startup and middleware pipeline
- Required for .NET 8 and beyond

The migration from in-process to isolated is not trivial — the binding model is different, the startup code is different, and some extension packages have separate isolated-worker versions. Budget time for this if you're migrating.`,
      callouts: [
        {
          type: 'gotcha',
          text: 'In-process .NET Functions are deprecated. Microsoft has set an end-of-support date. If you\'re deploying new Functions today in .NET, use isolated worker. If you have existing in-process Functions, plan the migration.',
        },
      ],
      codeBlocks: [
        {
          language: 'csharp',
          title: 'Isolated Worker — Program.cs',
          code: `var host = new HostBuilder()
    .ConfigureFunctionsWorkerDefaults()
    .ConfigureServices(services =>
    {
        services.AddApplicationInsightsTelemetryWorkerService();
        services.ConfigureFunctionsApplicationInsights();
        services.AddSingleton<IOrderService, OrderService>();
    })
    .Build();

host.Run();`,
        },
      ],
    },
    {
      heading: 'Triggers and Bindings',
      body: `Triggers define what starts your function. Each function has exactly one trigger. Bindings are optional input/output connectors — they save you writing boilerplate connection code.

**Common triggers:**
- **HTTP** — REST endpoints, webhooks
- **Timer** — CRON expressions (\`0 */5 * * * *\` = every 5 minutes)
- **Service Bus** — queue or topic subscription messages
- **Event Hub** — high-throughput event streams
- **Blob** — new or modified blobs
- **Queue** — Azure Storage queue messages
- **Cosmos DB change feed** — document changes

**Connection strings vs App Configuration:**
Never hardcode connection strings. Use App Settings (environment variables) that reference Key Vault secrets. The Functions runtime reads these at startup.

For Service Bus, use a managed identity connection instead of a connection string:
\`\`\`json
"ServiceBusConnection__fullyQualifiedNamespace": "northwind-sb.servicebus.windows.net"
\`\`\`
The double-underscore \`__\` is the configuration hierarchy separator. The runtime detects the absence of \`ServiceBusConnection\` as a full connection string and uses managed identity instead.`,
      callouts: [
        {
          type: 'tip',
          text: 'Use the `__fullyQualifiedNamespace` pattern for Service Bus and `__blobServiceUri` for Storage to enable managed identity authentication. This eliminates connection string management entirely.',
        },
        {
          type: 'gotcha',
          text: 'Timer triggers use CRON expressions with 6 fields (including seconds), not the standard 5-field CRON. `0 */5 * * * *` runs every 5 minutes. `*/5 * * * * *` runs every 5 seconds. Forgetting the seconds field leads to unexpected schedules.',
        },
      ],
      codeBlocks: [
        {
          language: 'csharp',
          title: 'Service Bus trigger with managed identity',
          code: `[Function("ProcessOrder")]
public async Task RunAsync(
    [ServiceBusTrigger("orders", Connection = "ServiceBusConnection")]
    ServiceBusReceivedMessage message,
    ServiceBusMessageActions messageActions)
{
    var order = JsonSerializer.Deserialize<Order>(message.Body);

    try
    {
        await _orderService.ProcessAsync(order);
        await messageActions.CompleteMessageAsync(message);
    }
    catch (TransientException ex)
    {
        _logger.LogWarning(ex, "Transient failure for order {OrderId}", order.Id);
        // Abandon — message returns to queue for retry
        await messageActions.AbandonMessageAsync(message);
    }
    catch (PoisonMessageException ex)
    {
        _logger.LogError(ex, "Poison message for order {OrderId}", order.Id);
        // Dead-letter with reason
        await messageActions.DeadLetterMessageAsync(message, "PoisonMessage", ex.Message);
    }
}`,
        },
      ],
    },
    {
      heading: 'Cold Starts and How to Manage Them',
      body: `Cold starts happen when your Function App hasn't handled traffic recently and Azure needs to spin up a new host process. The first request pays the startup cost — which for .NET can be 2–10 seconds depending on your dependencies.

**What causes slow cold starts:**
- Loading many NuGet dependencies at startup
- Slow dependency injection configuration
- Connecting to databases or secrets on first request

**Mitigation options:**

**1. Premium Plan** — keeps instances warm ("always ready instances"). The most reliable option for latency-sensitive HTTP functions. Costs significantly more than Consumption.

**2. Consumption Plan with "Always On"** — not available on Consumption. "Always On" is an App Service feature for Dedicated plans.

**3. Warm-up trigger** — a special trigger that runs when a new instance starts, before it receives traffic. Use it to pre-load dependencies:

**4. Smaller startup footprint** — lazy-load expensive services, avoid loading everything at startup.

**5. Durable Functions** — if cold starts are killing your orchestrations, consider whether the orchestration trigger (HTTP) needs the low-latency, or whether the work itself can be done async.

For Northwind's order processing (Service Bus trigger), cold starts matter less — the trigger picks up messages regardless. For the HTTP API they're calling, Premium Plan is the right answer.`,
      callouts: [
        {
          type: 'tip',
          text: 'Measure your actual cold start time before reaching for Premium Plan. For many workloads, cold starts happen rarely enough that Consumption is fine. Use Application Insights to track the `cloud_RoleInstance` dimension and identify first-request latency spikes.',
        },
        {
          type: 'gotcha',
          text: 'The "warmup trigger" only fires on Elastic Premium and Dedicated plans — not Consumption. On Consumption, there\'s no pre-warming mechanism.',
        },
      ],
      codeBlocks: [],
    },
    {
      heading: 'Retry Policies and Poison Messages',
      body: `Azure Functions has built-in retry policies. For Service Bus and Storage Queue triggers, the underlying service also has its own retry behaviour — these interact in ways that bite people.

**Function-level retry policy:**
\`\`\`json
// host.json
{
  "extensions": {
    "serviceBus": {
      "messageHandlerOptions": {
        "maxConcurrentCalls": 16,
        "autoComplete": false
      }
    }
  },
  "retry": {
    "strategy": "exponentialBackoff",
    "maxRetryCount": 3,
    "minimumInterval": "00:00:02",
    "maximumInterval": "00:00:30"
  }
}
\`\`\`

**Service Bus's own retry:** Service Bus has a delivery count per message. When delivery count exceeds \`MaxDeliveryCount\` (default 10), the message is dead-lettered. The Functions retry policy retries within a single delivery attempt — if your function throws and the retry policy exhausts, the message is abandoned (delivery count increments). Understand this interaction.

**The lock duration trap:** Service Bus messages have a lock duration (default 60 seconds). If your function takes longer than the lock duration, the lock expires and the message is available for redelivery — even if your function is still processing it. Two instances can process the same message. Always set lock duration to be longer than your worst-case processing time.`,
      callouts: [
        {
          type: 'gotcha',
          text: 'Setting `autoComplete: false` in host.json means you must manually call `CompleteMessageAsync` or `AbandonMessageAsync`. If your function throws an unhandled exception with `autoComplete: false`, the message lock expires and the message is redelivered. With `autoComplete: true`, any exception auto-abandons. Choose explicitly rather than accepting the default.',
        },
      ],
      codeBlocks: [
        {
          language: 'json',
          title: 'host.json — Service Bus configuration',
          code: `{
  "version": "2.0",
  "extensions": {
    "serviceBus": {
      "messageHandlerOptions": {
        "maxConcurrentCalls": 8,
        "autoComplete": false,
        "maxAutoLockRenewalDuration": "00:10:00"
      }
    }
  },
  "retry": {
    "strategy": "exponentialBackoff",
    "maxRetryCount": 3,
    "minimumInterval": "00:00:05",
    "maximumInterval": "00:01:00"
  }
}`,
        },
      ],
    },
  ],
  warStories: [
    {
      title: 'The Service Bus That Stopped Processing at 3am',
      body: `Northwind's order fulfilment function processes Service Bus messages to update warehouse stock. Worked perfectly in testing. In production, messages started piling up every night around 2–3am and the dead-letter queue was filling up.

**Investigation:**

Looking at Application Insights, the function was succeeding — no exceptions logged. But the lock duration on the Service Bus queue was 60 seconds, and warehouse stock updates were taking 90 seconds during off-peak batch reconciliation jobs.

At 3am, the warehouse system ran a nightly reconciliation. SQL queries slowed to 90 seconds. The Service Bus message lock expired at 60 seconds. The Functions host re-received the same message, started processing it again — and now there were two concurrent executions for the same order. The warehouse stock was being double-decremented.

The successful completion of the first execution was completing a message that the host no longer held the lock for — silently failing. The second execution was also completing successfully. Both executions wrote to the database. Orders were showing negative stock levels.

**The fix:**
1. Increase lock duration to 5 minutes on the Service Bus queue
2. Enable \`maxAutoLockRenewalDuration\` in host.json to renew locks automatically
3. Add idempotency check in the function: skip processing if order already fulfilled

**Total impact:** 3 nights of corrupted stock data, 4 hours of manual reconciliation.

**The lesson:** Service Bus lock duration must exceed your worst-case processing time. And every message processor must be idempotent — messages can and will be processed more than once.`,
    },
  ],
  quiz: [
    {
      type: 'concept',
      question: 'You want your .NET 8 Azure Function to authenticate to Service Bus using managed identity instead of a connection string. Which App Setting key should you use?',
      options: [
        'ServiceBusConnection (with managed identity in the connection string)',
        'ServiceBusConnection__fullyQualifiedNamespace',
        'ServiceBus__ConnectionString',
        'ServiceBusConnection:ManagedIdentity',
      ],
      correct: 1,
      explanation: 'The `__fullyQualifiedNamespace` suffix (double underscore) tells the Functions runtime to use managed identity authentication to the specified Service Bus namespace. The runtime detects the absence of a full connection string and switches to token-based auth. Single colon separators are used in ASP.NET Core configuration hierarchy but not for this Functions-specific pattern.',
    },
    {
      type: 'scenario',
      question: "Northwind's Function App is processing Service Bus messages but the same message keeps being processed twice during busy periods. What is the most likely cause?",
      options: [
        'The Service Bus queue has duplicate detection enabled',
        'The function is not idempotent',
        'The message lock duration is shorter than the function execution time',
        'The maxConcurrentCalls setting is too high',
      ],
      correct: 2,
      explanation: 'When the lock duration expires before the function completes, Service Bus makes the message available again. A second function instance picks it up and processes it. The function may not be idempotent (Option B) but that\'s a consequence of the root cause, not the cause itself. Duplicate detection prevents duplicate sends, not duplicate processing. Concurrent calls affect throughput, not duplicate processing of the same message.',
    },
    {
      type: 'concept',
      question: 'What is the CRON expression for a Timer trigger that runs at midnight every day?',
      options: ['0 0 * * *', '0 0 0 * * *', '0 * * * * *', '0 0 0 * * 0'],
      correct: 1,
      explanation: 'Azure Functions Timer triggers use a 6-field CRON expression: `{seconds} {minutes} {hours} {day} {month} {day-of-week}`. `0 0 0 * * *` = second 0, minute 0, hour 0, every day, every month, any day of week = midnight daily. Option A is standard 5-field CRON (would fail or be misinterpreted). Option C runs every second at minute 0. Option D adds a day-of-week constraint (Sundays only).',
    },
    {
      type: 'scenario',
      question: "Northwind's HTTP Function API has a 3-second cold start that's causing SLA failures. Which is the most appropriate solution?",
      options: [
        'Increase the function timeout in host.json',
        'Switch to Premium Plan with always-ready instances',
        'Add a warmup trigger',
        'Enable Application Insights sampling',
      ],
      correct: 1,
      explanation: 'Premium Plan\'s always-ready instances keep at least one instance warm at all times, eliminating cold starts for the first request. A warmup trigger only works on Premium/Dedicated plans and runs before traffic arrives, but you still need Premium Plan. Timeout configuration has no effect on cold start duration. Application Insights sampling affects telemetry collection, not execution speed.',
    },
    {
      type: 'concept',
      question: 'What is the key architectural difference between the in-process and isolated worker .NET execution models?',
      options: [
        'Isolated worker only works on Linux; in-process only works on Windows',
        'In-process runs in the Functions host process; isolated worker runs in a separate process communicating over gRPC',
        'Isolated worker does not support bindings; in-process supports all bindings',
        'In-process is faster; isolated worker is more reliable',
      ],
      correct: 1,
      explanation: 'The defining difference is process isolation. Isolated worker runs your code in its own process, giving you independent .NET version selection and full dependency isolation from the Functions host. In-process shares the host process and its dependency tree. Option A is incorrect (both support Windows and Linux). Option C is incorrect (isolated worker supports all bindings via separate packages). Option D is a generalisation with no consistent basis.',
    },
  ],
  quickReference: [
    { label: 'Managed identity Service Bus setting', value: 'ServiceBusConnection__fullyQualifiedNamespace' },
    { label: 'Managed identity Storage setting', value: 'AzureWebJobsStorage__blobServiceUri' },
    { label: 'Timer CRON format', value: '{sec} {min} {hr} {day} {month} {dow} — 6 fields' },
    { label: 'Midnight daily CRON', value: '0 0 0 * * *' },
    { label: 'Every 5 minutes CRON', value: '0 */5 * * * *' },
    { label: 'Default Service Bus lock duration', value: '60 seconds (increase for slow processors)' },
    { label: 'Max delivery count default', value: '10 (then dead-lettered)' },
    { label: 'Cold start mitigation', value: 'Premium Plan with always-ready instances' },
    { label: 'Current .NET model', value: 'Isolated worker (in-process deprecated)' },
    { label: 'autoComplete: false', value: 'Must call CompleteMessageAsync / AbandonMessageAsync manually' },
  ],
}
