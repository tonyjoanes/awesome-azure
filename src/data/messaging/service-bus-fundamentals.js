export default {
  id: 'service-bus-fundamentals',
  cluster: 'messaging',
  title: 'Service Bus Fundamentals',
  subtitle: 'Queues vs topics vs subscriptions, dead-lettering, sessions, lock duration',
  difficulty: 'fundamentals',
  readingTime: '18 min',
  prerequisites: [],
  scenario: `Northwind's monolith is being broken up. The order service needs to notify the warehouse service when an order is placed, and separately notify the accounts service for invoicing. These services run on different deployment schedules and the team can't have the order service wait synchronously for both. They've been told to "use Service Bus" but need to understand what they're actually getting and how to not lose messages.`,
  sections: [
    {
      heading: 'Queues vs Topics vs Subscriptions',
      body: `**Queue** — point-to-point. One sender, one receiver. Messages sit in the queue until a consumer picks them up. Competing consumers (multiple instances reading the same queue) automatically distribute the load — only one instance processes each message.

**Topic** — one sender, multiple receivers. Producers publish to the topic. Each subscriber gets its own independent copy of every message via a **subscription** (a named, filtered view of the topic).

**Subscription** — a named cursor on a topic. Has its own dead-letter queue. Can have filter rules to only receive certain messages.

**When to use which:**
- Use a **queue** when only one thing should process the message (e.g. one warehouse service processes each order)
- Use a **topic** when multiple different things need to react to the same event (e.g. warehouse AND accounts both need to know about the order)

Northwind's case: topic \`orders\` with subscriptions \`warehouse\` and \`accounts\`.

**SKU differences:**
- **Basic** — queues only, no topics, 256KB message size, no dead-letter
- **Standard** — queues + topics, 256KB, shared capacity
- **Premium** — queues + topics, 100MB messages, dedicated capacity, private endpoints, predictable performance`,
      callouts: [
        {
          type: 'gotcha',
          text: 'Service Bus Basic SKU does not support topics or dead-letter queues. If you need either, you need Standard or Premium. Premium is required for private endpoints — if you\'re locking down your network, you need Premium.',
        },
      ],
      codeBlocks: [
        {
          language: 'bicep',
          title: 'Service Bus namespace with topic and subscriptions',
          code: `resource serviceBus 'Microsoft.ServiceBus/namespaces@2022-10-01-preview' = {
  name: 'sb-northwind-prod'
  location: location
  sku: {
    name: 'Premium'
    tier: 'Premium'
    capacity: 1
  }
  properties: {
    publicNetworkAccess: 'Disabled'
  }
}

resource ordersTopic 'Microsoft.ServiceBus/namespaces/topics@2022-10-01-preview' = {
  parent: serviceBus
  name: 'orders'
  properties: {
    defaultMessageTimeToLive: 'P7D'
    requiresDuplicateDetection: true
    duplicateDetectionHistoryTimeWindow: 'PT10M'
  }
}

resource warehouseSubscription 'Microsoft.ServiceBus/namespaces/topics/subscriptions@2022-10-01-preview' = {
  parent: ordersTopic
  name: 'warehouse'
  properties: {
    lockDuration: 'PT5M'
    maxDeliveryCount: 10
    deadLetteringOnMessageExpiration: true
  }
}`,
        },
      ],
    },
    {
      heading: 'Dead-Letter Queues',
      body: `Every queue and subscription has a dead-letter sub-queue (DLQ). Messages end up here when:

1. **Max delivery count exceeded** — the message has been picked up and abandoned (or the lock expired) more times than \`MaxDeliveryCount\` allows (default 10)
2. **Message TTL expired** — and \`DeadLetteringOnMessageExpiration\` is enabled
3. **Filter evaluation failed** — subscription filter rule threw an exception
4. **Explicitly dead-lettered** — your code called \`DeadLetterMessageAsync()\`

The DLQ address is: \`{queue-or-topic-name}/$deadletterqueue\` or for subscriptions: \`{topic}/{subscription}/$deadletterqueue\`

**Why you must monitor the DLQ:**
Messages in the DLQ sit there forever (until TTL) and do nothing. They will not be retried automatically. If your warehouse service is dead-lettering orders, orders are being lost silently.

**What to do with DLQ messages:**
- Alert when DLQ count > 0 (use a Service Bus metric alert)
- Build a DLQ reprocessing mechanism for recoverable failures
- Investigate dead-lettered messages — they contain the \`DeadLetterReason\` and \`DeadLetterErrorDescription\` in the message properties`,
      callouts: [
        {
          type: 'tip',
          text: 'Set up an Azure Monitor alert on the `DeadLetteredMessageCount` metric for every queue and subscription in production. A DLQ count above zero should page someone — it means messages are being permanently lost from your processing pipeline.',
        },
        {
          type: 'gotcha',
          text: 'The DLQ has its own message count, TTL, and lock duration. Messages can expire from the DLQ too if you don\'t have `deadLetteringOnMessageExpiration` enabled and the original TTL is still ticking. Check DLQ message properties to understand why a message was dead-lettered.',
        },
      ],
      codeBlocks: [
        {
          language: 'bash',
          title: 'Inspecting dead-letter queue messages via CLI',
          code: `# Peek at DLQ messages (non-destructive)
az servicebus topic subscription message peek \\
  --resource-group rg-northwind-prod \\
  --namespace-name sb-northwind-prod \\
  --topic-name orders \\
  --subscription-name warehouse \\
  --count 10 \\
  --dead-letter-path

# Get DLQ message count
az servicebus topic subscription show \\
  --resource-group rg-northwind-prod \\
  --namespace-name sb-northwind-prod \\
  --topic-name orders \\
  --subscription-name warehouse \\
  --query "deadLetterMessageCount"`,
        },
      ],
    },
    {
      heading: 'Sessions',
      body: `Sessions provide guaranteed ordered processing of related messages. When you enable sessions on a queue or subscription, each message can have a \`SessionId\`. The broker groups messages by session ID and delivers them to a single consumer in order.

**When you need sessions:**
- Processing bank transactions for an account (must be in order)
- Processing events for a specific entity (e.g. all events for Order #12345 in sequence)
- Maintaining processing state per entity without a database

**How it works:**
A consumer "accepts" a session — it locks all messages with that session ID to itself. Other consumers cannot steal messages from an accepted session. When the consumer finishes (or the session lock renews fail), the session is released.

**The catch:** If sessions are enabled, **all** messages must have a session ID. Messages without a session ID will not be delivered. This is a breaking change to add to an existing queue.

Northwind uses sessions for their refund processing queue — all refunds for a given order must process in order (request, approved, processed) or the accounting entries are corrupted.`,
      callouts: [
        {
          type: 'gotcha',
          text: 'Enabling sessions on a queue is not reversible without recreating the queue. Plan this before you deploy. If you might need sessions later, enable them now — you can send messages without a SessionId even on a sessions-enabled queue, as long as you\'re prepared to handle sessionless messages explicitly.',
        },
      ],
      codeBlocks: [],
    },
  ],
  warStories: [
    {
      title: 'The Queue That Silently Swallowed Orders',
      body: `Northwind launched their new order processing pipeline on a Monday. By Wednesday, the warehouse team noticed that some orders were never being picked for despatch. Support tickets came in. The order service showed the orders as "submitted." The warehouse service showed them as "never received."

**Investigation:**

Checking the Service Bus namespace in the portal: the \`warehouse\` subscription on the \`orders\` topic had a dead-letter count of 847. Nobody had set up monitoring on the DLQ.

Inspecting the dead-lettered messages: every message had \`DeadLetterReason: MaxDeliveryCountExceeded\`. Delivery count was 10/10.

Checking the warehouse consumer logs: the consumer was throwing \`NullReferenceException\` on every message. The \`ProductCode\` field in the order message schema had been renamed to \`Sku\` in a schema change deployed that morning — the warehouse service hadn't been updated. The deserialisation was returning null for \`ProductCode\`, the consumer threw, and Service Bus kept retrying until the delivery count hit 10 and dead-lettered.

**The fix:**
1. Deploy the updated warehouse consumer with the new schema field name
2. Write a DLQ reprocessing job to re-enqueue all 847 dead-lettered messages
3. Add a DLQ metric alert in Azure Monitor — threshold: 1 message

**Total impact:** 847 orders not fulfilled for up to 12 hours.

**The lesson:** Schema changes must be coordinated with all consumers, or handled with schema versioning. And DLQ monitoring is non-negotiable. If you don't alert on DLQ count, you will find out about lost messages from customers.`,
    },
  ],
  quiz: [
    {
      type: 'scenario',
      question: 'Northwind needs the order service to notify both the warehouse service and accounts service when a new order is placed. Each service processes independently. What Service Bus entity should you use?',
      options: [
        'Two separate queues — one for warehouse, one for accounts',
        'One queue with competing consumers (one warehouse, one accounts)',
        'A topic with two subscriptions (warehouse and accounts)',
        'A queue with sessions enabled (session per service)',
      ],
      correct: 2,
      explanation: 'A topic with two subscriptions is the right pattern for fan-out — one event triggers multiple independent processors. Each subscription receives its own complete copy of every message. Two separate queues would require the order service to send two messages per order, coupling it to the number of consumers. Competing consumers on one queue means only one service gets each message. Sessions are for ordering related messages, not fan-out.',
    },
    {
      type: 'concept',
      question: 'A message has been picked up and abandoned by a consumer 10 times (the default max delivery count). What happens next?',
      options: [
        'The message is deleted',
        'The message stays in the queue for manual processing',
        'The message is moved to the dead-letter queue',
        'The message is retried indefinitely',
      ],
      correct: 2,
      explanation: 'When the delivery count reaches MaxDeliveryCount, Service Bus automatically moves the message to the dead-letter sub-queue with reason `MaxDeliveryCountExceeded`. It will not be retried further unless you explicitly read from the DLQ and re-enqueue. The message is not deleted — it stays in the DLQ until its TTL expires.',
    },
    {
      type: 'scenario',
      question: "Northwind's Function App processes Service Bus messages and needs to call a private endpoint-enabled Cosmos DB. The security team also requires no public endpoints on Service Bus. Which Service Bus SKU is required?",
      options: ['Basic', 'Standard', 'Premium', 'Standard with VNet rules'],
      correct: 2,
      explanation: 'Premium SKU is required for private endpoints on Service Bus. Basic has no private endpoint support and no topics. Standard supports private endpoints via service endpoint rules (not private endpoints). Private endpoints require Premium. As a bonus, Premium gives dedicated capacity for predictable performance.',
    },
    {
      type: 'concept',
      question: 'You enable sessions on a Service Bus queue. What happens to messages sent to the queue without a SessionId?',
      options: [
        'They are processed normally, as if sessions were disabled',
        'They are automatically assigned a random SessionId',
        'They are sent to the dead-letter queue immediately',
        'They sit in the queue undelivered — sessions-enabled queues require a SessionId',
      ],
      correct: 3,
      explanation: 'On a sessions-enabled queue, messages without a SessionId are not delivered to consumers. They wait in the queue until they expire (TTL). This is a common gotcha when adding sessions to an existing queue — existing publishers that don\'t set SessionId will have their messages permanently stuck. All publishers must set SessionId when sessions are enabled.',
    },
    {
      type: 'scenario',
      question: "Northwind's DLQ monitoring alert fires — 50 messages in the warehouse subscription DLQ. The DeadLetterReason is MaxDeliveryCountExceeded. What is the correct immediate action?",
      options: [
        'Delete the dead-lettered messages and ask publishers to resend',
        'Increase MaxDeliveryCount to prevent future dead-lettering',
        'Investigate why the consumer is failing, fix the root cause, then re-enqueue messages from DLQ',
        'Restart the warehouse consumer service',
      ],
      correct: 2,
      explanation: 'Dead-lettered messages represent business data that failed processing. The correct action is: (1) understand why the consumer is failing (check logs, check DeadLetterErrorDescription), (2) fix the consumer, (3) re-enqueue messages from DLQ to be reprocessed. Deleting messages loses the data. Increasing MaxDeliveryCount just delays the problem. Restarting the consumer doesn\'t fix the underlying failure.',
    },
  ],
  quickReference: [
    { label: 'Queue', value: 'Point-to-point; one consumer per message' },
    { label: 'Topic + Subscriptions', value: 'Fan-out; each subscription gets every message' },
    { label: 'Dead-letter queue address', value: '{entity}/$deadletterqueue' },
    { label: 'Default max delivery count', value: '10' },
    { label: 'DLQ trigger', value: 'MaxDeliveryCountExceeded, TTL expired, explicit dead-letter' },
    { label: 'Sessions', value: 'Ordered per-entity processing; all messages need SessionId' },
    { label: 'Private endpoints', value: 'Premium SKU only' },
    { label: 'Topics', value: 'Standard or Premium SKU (not Basic)' },
    { label: 'Lock duration', value: 'Must exceed worst-case processing time' },
    { label: 'DLQ monitoring', value: 'Alert on DeadLetteredMessageCount > 0' },
  ],
}
