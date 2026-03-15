export default {
  id: 'private-endpoints',
  cluster: 'networking',
  title: 'Private Endpoints Deep Dive',
  subtitle: 'vs service endpoints, DNS zones, the resolution chain',
  difficulty: 'intermediate',
  readingTime: '20 min',
  prerequisites: ['vnet-fundamentals'],
  scenario: `Northwind's security team has issued a mandate: no Azure PaaS services accessible from the public internet. Your Function Apps need to talk to Storage, Cosmos DB, and Service Bus — all of which must be locked down. You've heard about private endpoints but you also see "service endpoints" in the portal and you're not sure which to use. Your first private endpoint deployment "worked" but DNS resolution is broken and you don't know why.`,
  sections: [
    {
      heading: 'Private Endpoints vs Service Endpoints',
      body: `These are fundamentally different things and the naming is confusing.

**Service Endpoints** extend your VNet's identity to a PaaS service's public endpoint. Traffic still leaves Azure's network through the public endpoint, but Azure's firewall on the service side can then restrict access to "only from this VNet." The service still has a public IP — you're just filtering who can use it.

**Private Endpoints** give the PaaS service a private IP address inside your VNet. DNS resolves the service hostname (e.g. \`mystorageaccount.blob.core.windows.net\`) to a private IP. Traffic never touches the public internet, never leaves your VNet, and the public endpoint can be completely disabled.

**Choose Private Endpoints when:**
- The security mandate is "no public endpoints"
- You need to control traffic with NSG rules on the endpoint's subnet
- You need private access from on-premises via ExpressRoute/VPN

**Service Endpoints are still useful for:**
- Restricting which VNets can access a service without the DNS complexity
- Scenarios where Private Endpoint costs matter (each endpoint bills hourly)`,
      callouts: [
        {
          type: 'gotcha',
          text: 'Service Endpoints do not give the PaaS service a private IP. The traffic still goes to the public IP of the service. NSGs cannot block or inspect this traffic — service endpoint traffic bypasses NSGs on the subnet.',
        },
      ],
      codeBlocks: [],
    },
    {
      heading: 'How Private Endpoint DNS Actually Works',
      body: `This is where everyone gets confused. Here is the exact resolution chain:

1. Your app calls \`mystorageaccount.blob.core.windows.net\`
2. The DNS resolver looks up \`mystorageaccount.blob.core.windows.net\`
3. Azure's public DNS returns a CNAME: \`mystorageaccount.privatelink.blob.core.windows.net\`
4. If you have a Private DNS Zone named \`privatelink.blob.core.windows.net\` linked to your VNet, it returns the private IP (e.g. \`10.10.3.5\`)
5. If you do NOT have this zone linked, the resolver falls through to public DNS, which returns the public IP

**The critical insight:** The magic is in the CNAME redirect to the \`privatelink.*\` subdomain. The Private DNS Zone resolves that subdomain to the private IP. Without the zone link, you get the public IP — and your connection may fail if the public endpoint is disabled.

Private DNS Zone names per service:
- Blob Storage: \`privatelink.blob.core.windows.net\`
- Service Bus: \`privatelink.servicebus.windows.net\`
- Cosmos DB (SQL): \`privatelink.documents.azure.com\`
- Key Vault: \`privatelink.vaultcore.azure.net\`
- Azure SQL: \`privatelink.database.windows.net\``,
      callouts: [
        {
          type: 'tip',
          text: 'In a hub-and-spoke topology, create the Private DNS Zones in the hub VNet and link them there. Spoke VNets inherit DNS resolution via the peering. This is the standard pattern — one zone per service type, not one per spoke.',
        },
        {
          type: 'gotcha',
          text: 'If you create a Private Endpoint and the Azure portal offers to "integrate with private DNS zone" — accept it. But watch out: if you already have a DNS zone from a previous endpoint, it will add a new A record rather than creating a duplicate zone. Check the zone afterwards to confirm.',
        },
      ],
      codeBlocks: [
        {
          language: 'bicep',
          title: 'Private Endpoint for Storage with DNS zone link',
          code: `resource privateEndpoint 'Microsoft.Network/privateEndpoints@2023-05-01' = {
  name: 'pe-storage-blob-prod'
  location: location
  properties: {
    subnet: {
      id: peSubnet.id
    }
    privateLinkServiceConnections: [
      {
        name: 'plsc-storage-blob'
        properties: {
          privateLinkServiceId: storageAccount.id
          groupIds: ['blob']
        }
      }
    ]
  }
}

resource privateDnsZone 'Microsoft.Network/privateDnsZones@2020-06-01' = {
  name: 'privatelink.blob.core.windows.net'
  location: 'global'
}

resource dnsZoneLink 'Microsoft.Network/privateDnsZones/virtualNetworkLinks@2020-06-01' = {
  parent: privateDnsZone
  name: 'link-vnet-hub'
  location: 'global'
  properties: {
    virtualNetwork: { id: hubVnet.id }
    registrationEnabled: false
  }
}

resource dnsZoneGroup 'Microsoft.Network/privateEndpoints/privateDnsZoneGroups@2023-05-01' = {
  parent: privateEndpoint
  name: 'default'
  properties: {
    privateDnsZoneConfigs: [
      {
        name: 'config-blob'
        properties: {
          privateDnsZoneId: privateDnsZone.id
        }
      }
    ]
  }
}`,
        },
      ],
    },
    {
      heading: 'Diagnosing DNS Resolution Problems',
      body: `When a Private Endpoint "isn't working," DNS is the cause 80% of the time. Here is a systematic approach:

**Step 1: Check what IP you're resolving to.**
From inside the VNet (not your laptop):
\`\`\`
nslookup mystorageaccount.blob.core.windows.net
\`\`\`
If you get a public IP (e.g. \`52.x.x.x\`), the Private DNS Zone is not resolving. If you get a private IP (e.g. \`10.10.3.5\`), DNS is correct.

**Step 2: Check the Private DNS Zone.**
In the portal or CLI, verify:
- The zone exists with the correct name (\`privatelink.blob.core.windows.net\` not \`blob.core.windows.net\`)
- The zone has a VNet link to your VNet
- The zone has an A record matching the private endpoint NIC's IP

**Step 3: Check the Private Endpoint state.**
The endpoint must show "Approved" connection state. "Pending" means the resource owner hasn't approved it (relevant for cross-subscription).

**Step 4: Check subnet NSG.**
NSGs on the private endpoint subnet can block traffic. Private endpoints have their own NIC — NSGs apply to it like any other NIC.`,
      callouts: [
        {
          type: 'gotcha',
          text: 'You cannot test Private Endpoint DNS from your developer laptop using nslookup unless you\'re connected via VPN to the VNet. Your laptop uses your ISP\'s DNS or 8.8.8.8, which will return the public IP. Always test from a VM, App Service (with VNet Integration), or Azure Cloud Shell from within the VNet.',
        },
        {
          type: 'war_story',
          text: 'See the war story below — this exact scenario played out at Northwind.',
        },
      ],
      codeBlocks: [
        {
          language: 'bash',
          title: 'Diagnosing from Azure Cloud Shell (in-VNet)',
          code: `# Check DNS resolution
nslookup northwindstore.blob.core.windows.net

# Check the CNAME chain
dig northwindstore.blob.core.windows.net +trace

# List private DNS zones
az network private-dns zone list --output table

# Check zone records
az network private-dns record-set a list \\
  --resource-group rg-network-hub \\
  --zone-name privatelink.blob.core.windows.net

# Check VNet links for a zone
az network private-dns link vnet list \\
  --resource-group rg-network-hub \\
  --zone-name privatelink.blob.core.windows.net`,
        },
      ],
    },
  ],
  warStories: [
    {
      title: 'The Function App That Couldn\'t Reach Cosmos DB',
      body: `Northwind's order processing Function App was migrated to use a private endpoint for Cosmos DB. The endpoint was created, the portal confirmed "connection approved," and the developer tested the connection string in Azure Portal's data explorer (which uses the public endpoint) — it worked fine.

Deployed to production. The Function App returned \`SocketException: Connection refused\` on every invocation.

**Investigation:**

The on-call engineer SSHed into a VM in the same VNet and ran:
\`\`\`
nslookup northwind-cosmos.documents.azure.com
\`\`\`
Result: public IP \`40.x.x.x\`. The private endpoint was not resolving.

Checked the Private DNS Zones in the portal: the zone \`privatelink.documents.azure.com\` existed and had an A record with the correct private IP \`10.10.3.6\`. But the zone had no VNet links.

The developer had created the private endpoint without the "DNS integration" option and had manually created the zone and record — but forgotten the VNet link step.

**The fix:** Add a VNet link for the hub VNet to \`privatelink.documents.azure.com\`. DNS resolved correctly within 30 seconds. Function App recovered without a redeployment.

**Total downtime:** 47 minutes. All order processing events replayed from Service Bus dead-letter queue.

**The lesson:** Creating the Private DNS Zone and the A record is not enough. The zone must be *linked* to the VNet. This is the step everyone misses when not using auto-DNS integration.`,
    },
  ],
  quiz: [
    {
      type: 'scenario',
      question: "Northwind's Function App has VNet Integration enabled and a private endpoint for Storage is configured. The Function App can't connect to Storage. You run nslookup from inside the VNet and get a public IP for the storage account. What's the most likely cause?",
      options: [
        'The private endpoint connection is in Pending state',
        'The Private DNS Zone is not linked to the VNet',
        'The storage account firewall is blocking the VNet',
        'The Function App VNet Integration subnet has an incorrect NSG rule',
      ],
      correct: 1,
      explanation: 'If nslookup returns a public IP from inside the VNet, the Private DNS Zone is not being consulted — which means either the zone doesn\'t exist, has no VNet link, or has the wrong name. A pending connection would still resolve the IP. The storage firewall would cause a connection failure after DNS resolution. An NSG issue would also cause a connection failure, not a DNS resolution failure.',
    },
    {
      type: 'concept',
      question: 'What is the correct Private DNS Zone name for Azure Key Vault private endpoints?',
      options: [
        'privatelink.keyvault.azure.net',
        'privatelink.vault.azure.com',
        'privatelink.vaultcore.azure.net',
        'vault.privatelink.azure.com',
      ],
      correct: 2,
      explanation: '`privatelink.vaultcore.azure.net` is the correct zone name for Key Vault. The confusing part is that Key Vault\'s public hostname uses `vault.azure.net` but the CNAME redirects to `vaultcore.azure.net`. Option A is a common guess that misses the `core` part. Always check the Azure documentation for exact zone names — they don\'t always match the service\'s public hostname.',
    },
    {
      type: 'scenario',
      question: 'You create a private endpoint for your Service Bus namespace from the Azure portal and accept the "DNS integration" offer. Later you peer a new spoke VNet to your hub. Apps in the spoke VNet can\'t resolve the Service Bus private IP. Why?',
      options: [
        'You need to create a new private endpoint in the spoke VNet',
        'The Private DNS Zone VNet link needs to be added for the spoke VNet, or the zone should be linked to the hub and DNS queries routed via hub',
        'Private endpoints don\'t work across VNet peering',
        'You need to recreate the private endpoint after peering',
      ],
      correct: 1,
      explanation: 'Private DNS Zone resolution only works for VNets that have a link to the zone. When you created the endpoint, the portal linked the hub VNet. The new spoke VNet has no link. In a hub-and-spoke design, the recommended pattern is to link only the hub VNet and configure spoke VNets to use the hub\'s DNS server (Azure Firewall DNS proxy, or a custom DNS VM). Adding a direct link per spoke also works but doesn\'t scale.',
    },
    {
      type: 'concept',
      question: 'What is the key difference between a Service Endpoint and a Private Endpoint?',
      options: [
        'Service Endpoints are free; Private Endpoints cost money',
        'Service Endpoints give the PaaS service a private IP in your VNet; Private Endpoints do not',
        'Private Endpoints give the PaaS service a private IP in your VNet; Service Endpoints only extend VNet identity to the public endpoint',
        'Service Endpoints work with all Azure services; Private Endpoints only work with Storage',
      ],
      correct: 2,
      explanation: 'Private Endpoints assign a real private IP to the service inside your VNet — DNS resolves to this private IP and traffic stays entirely within your network. Service Endpoints extend your VNet\'s identity to the service\'s *public* endpoint — the service can then restrict access to your VNet, but the IP is still public and traffic still goes through Azure\'s public network fabric. Option A is true (Private Endpoints do cost more) but not the key architectural difference.',
    },
    {
      type: 'scenario',
      question: "Northwind needs Cosmos DB accessible from their on-premises network via ExpressRoute. Which approach do you recommend?",
      options: [
        'Service Endpoint — extend the on-premises VNet identity to Cosmos DB',
        'Private Endpoint in the Azure VNet connected to on-premises via ExpressRoute',
        'Service Endpoint on the GatewaySubnet',
        'Public endpoint with IP allowlist for on-premises NAT IP',
      ],
      correct: 1,
      explanation: 'Private Endpoints work over ExpressRoute and VPN because they assign a private IP to the service. On-premises traffic to the private IP routes over ExpressRoute into the VNet and reaches the endpoint. Service Endpoints cannot extend to on-premises networks — they work at the VNet level only. The GatewaySubnet option doesn\'t make sense (Service Endpoints on gateway subnets aren\'t supported for this purpose). An IP allowlist on the public endpoint violates the "no public endpoints" mandate and requires maintaining a NAT IP.',
    },
  ],
  quickReference: [
    { label: 'Blob Storage private DNS zone', value: 'privatelink.blob.core.windows.net' },
    { label: 'Service Bus private DNS zone', value: 'privatelink.servicebus.windows.net' },
    { label: 'Key Vault private DNS zone', value: 'privatelink.vaultcore.azure.net' },
    { label: 'Cosmos DB (SQL) private DNS zone', value: 'privatelink.documents.azure.com' },
    { label: 'Azure SQL private DNS zone', value: 'privatelink.database.windows.net' },
    { label: 'App Service private DNS zone', value: 'privatelink.azurewebsites.net' },
    { label: 'DNS resolution test', value: 'nslookup <hostname> — run from inside VNet' },
    { label: 'Service Endpoint behaviour', value: 'Public IP, VNet identity extended, bypasses NSGs' },
    { label: 'Private Endpoint behaviour', value: 'Private IP in VNet, NSGs apply, works over ExpressRoute' },
  ],
}
