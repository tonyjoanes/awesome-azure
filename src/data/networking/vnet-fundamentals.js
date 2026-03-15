export default {
  id: 'vnet-fundamentals',
  cluster: 'networking',
  title: 'VNet Fundamentals',
  subtitle: 'Subnets, NSGs, address space planning, ASGs',
  difficulty: 'fundamentals',
  readingTime: '15 min',
  prerequisites: [],
  scenario: `You've just joined Northwind Industries as the second person on the platform engineering team. The CTO has signed off on migrating the .NET monolith to Azure and your first job is to design the network. The security team has already told you "everything must be private" and the product team has told you "we need this deployed by Friday." You need to understand VNets properly before you lay a single subnet.`,
  sections: [
    {
      heading: 'What is a VNet, really?',
      body: `A Virtual Network (VNet) is Azure's software-defined networking layer. Think of it as your own private data centre network inside Azure — you control the IP address space, you control the subnets, and you control what can talk to what.

Unlike on-premises networking, there is no physical hardware to configure. The "router" between subnets is implicit — Azure handles it. What you configure instead is **what to block** via Network Security Groups (NSGs).

A VNet exists in a single Azure region and a single subscription. If you need to connect VNets across regions or subscriptions, you use peering.

Every VNet has an **address space** — one or more CIDR blocks that define the IP range. Resources deployed into the VNet get IPs from this range. Plan this carefully. You cannot easily change it later.`,
      callouts: [
        {
          type: 'tip',
          text: 'Plan your address space bigger than you think you need. A /16 gives you 65,536 addresses and costs nothing extra. Northwind started with a /24 and spent three days re-IPing when they added a second workload.',
        },
        {
          type: 'gotcha',
          text: 'A VNet is scoped to a single Azure region. "Multi-region VNet" is not a thing. You create separate VNets per region and connect them via peering. This surprises people coming from other clouds.',
        },
      ],
      codeBlocks: [
        {
          language: 'bicep',
          title: 'Creating a VNet with subnets',
          code: `resource vnet 'Microsoft.Network/virtualNetworks@2023-05-01' = {
  name: 'vnet-northwind-prod-uksouth'
  location: location
  properties: {
    addressSpace: {
      addressPrefixes: ['10.10.0.0/16']
    }
    subnets: [
      {
        name: 'snet-app'
        properties: {
          addressPrefix: '10.10.1.0/24'
          networkSecurityGroup: { id: nsgApp.id }
        }
      }
      {
        name: 'snet-data'
        properties: {
          addressPrefix: '10.10.2.0/24'
          networkSecurityGroup: { id: nsgData.id }
        }
      }
    ]
  }
}`,
        },
      ],
    },
    {
      heading: 'Subnets and the 5-IP tax',
      body: `Every subnet in Azure loses 5 IP addresses to Azure's own use:

- **.0** — Network address
- **.1** — Default gateway
- **.2 and .3** — Azure DNS mapping
- **.255** — Broadcast address

So a /27 subnet (32 addresses) gives you **27 usable IPs**, not 32. A /29 gives you only 3 usable IPs. This matters when you're sizing subnets for services with dedicated IPs like VPN Gateways or Azure Firewall.

**Subnet sizing rules of thumb:**
- App subnets for App Services VNet Integration: minimum /26 (Azure recommends /27 but leaves little headroom)
- Private Endpoint subnets: /27 or larger
- Azure Firewall: requires a dedicated /26 subnet named \`AzureFirewallSubnet\`
- VPN Gateway: requires a dedicated subnet named \`GatewaySubnet\`, minimum /27`,
      callouts: [
        {
          type: 'gotcha',
          text: 'You cannot deploy resources from different service types into the same subnet if one requires a subnet delegation. For example, App Service VNet Integration requires the subnet to be delegated to `Microsoft.Web/serverFarms`. Once delegated, nothing else can use that subnet.',
        },
      ],
      codeBlocks: [],
    },
    {
      heading: 'Network Security Groups',
      body: `NSGs are stateful packet filters. You attach them to subnets (or individual NICs, but prefer subnets). They evaluate inbound and outbound rules in priority order — lowest number wins.

Each rule has:
- **Priority**: 100–4096 (lower = evaluated first)
- **Source/Destination**: IP, CIDR, service tag, or ASG
- **Port and protocol**
- **Action**: Allow or Deny

Azure adds three default rules you cannot delete:
- Allow VNet-to-VNet inbound (priority 65000)
- Allow Azure Load Balancer inbound (priority 65001)
- Deny all inbound (priority 65500)

The deny-all default means you must explicitly allow what you want. This is the right default.

**Service tags** are managed CIDR lists maintained by Azure. \`AzureCloud\`, \`Storage\`, \`Sql\`, \`AppService\` — use these instead of hardcoding IP ranges. Azure updates them automatically.`,
      callouts: [
        {
          type: 'tip',
          text: 'Leave gaps in your priority numbering. Rules at 100, 200, 300 are much easier to manage than 100, 101, 102 when you need to insert something between existing rules.',
        },
        {
          type: 'gotcha',
          text: 'NSGs are stateful — if you allow TCP inbound on port 443, the return traffic is automatically allowed. You do not need a corresponding outbound rule. New engineers often create "allow established" rules that do nothing.',
        },
      ],
      codeBlocks: [
        {
          language: 'bicep',
          title: 'NSG with typical app rules',
          code: `resource nsgApp 'Microsoft.Network/networkSecurityGroups@2023-05-01' = {
  name: 'nsg-app-prod'
  location: location
  properties: {
    securityRules: [
      {
        name: 'Allow-HTTPS-Inbound'
        properties: {
          priority: 100
          direction: 'Inbound'
          access: 'Allow'
          protocol: 'Tcp'
          sourceAddressPrefix: 'AzureFrontDoor.Backend'
          sourcePortRange: '*'
          destinationAddressPrefix: '*'
          destinationPortRange: '443'
        }
      }
      {
        name: 'Deny-All-Inbound'
        properties: {
          priority: 4000
          direction: 'Inbound'
          access: 'Deny'
          protocol: '*'
          sourceAddressPrefix: '*'
          sourcePortRange: '*'
          destinationAddressPrefix: '*'
          destinationPortRange: '*'
        }
      }
    ]
  }
}`,
        },
      ],
    },
    {
      heading: 'Application Security Groups',
      body: `Application Security Groups (ASGs) let you group VMs/NICs by logical role and use those groups in NSG rules instead of IP addresses. This matters at scale — when you have 20 VMs that are all "app servers", maintaining IP-based NSG rules becomes a nightmare.

With ASGs you define \`asg-app-servers\` and \`asg-database-servers\`, assign NICs to them, and write rules like "allow asg-app-servers to connect to asg-database-servers on 1433." When you add or remove VMs, the rules stay correct automatically.

**Limitations:**
- ASGs only work within the same VNet
- You cannot mix IP addresses and ASGs in the same rule
- ASGs do not work with subnets — only individual NICs`,
      callouts: [
        {
          type: 'tip',
          text: 'Even if you only have one VM today, use ASGs. They cost nothing and make your NSG rules readable when you scale. Northwind skipped this in staging and spent a day refactoring rules when the app tier scaled to 8 instances.',
        },
      ],
      codeBlocks: [],
    },
  ],
  warStories: [
    {
      title: 'The Subnet That Ran Out',
      body: `Northwind's platform team allocated a /28 for the App Service VNet Integration subnet — 16 addresses, minus 5 for Azure, leaving 11. Seemed fine for a small Function App.

Six months later, the product team wanted to scale the Function App to 15 instances during peak load. The scale-out event failed with an opaque error: "Subnet delegation has insufficient addresses."

Azure App Service VNet Integration allocates one IP per instance. With 11 usable IPs and 11 existing instances, there was no room.

**The fix:** Create a new /26 subnet, migrate the VNet Integration to it, update the NSG rules, and update Bicep. This took a morning — not catastrophic, but entirely avoidable.

**The lesson:** For App Service and Function App VNet Integration subnets, always use /26 minimum. The extra addresses cost nothing. The migration cost something.`,
    },
  ],
  quiz: [
    {
      type: 'concept',
      question: 'How many usable IP addresses are available in a /27 subnet deployed in Azure?',
      options: ['32', '30', '27', '25'],
      correct: 2,
      explanation: 'A /27 has 32 total addresses. Azure reserves 5 (network, gateway, two DNS, broadcast), leaving 27 usable. Option A is the total before Azure reservation. Option B is the total minus broadcast only (Linux convention). Option D would be for a /27 minus Azure\'s 5 plus an extra subtraction that doesn\'t exist.',
    },
    {
      type: 'scenario',
      question: "Northwind's security team asks you to allow traffic from the internet to port 443 on the app subnet, but only from Azure Front Door. Which NSG source should you use?",
      options: ['Any (*)', 'The public IP ranges of Front Door (manually maintained)', 'The AzureFrontDoor.Backend service tag', 'The AzureFrontDoor.FirstParty service tag'],
      correct: 2,
      explanation: '`AzureFrontDoor.Backend` is the service tag representing the IP ranges that Front Door uses when forwarding traffic to your origin. It\'s maintained by Azure and updates automatically. `Any` exposes you to direct internet access bypassing Front Door. Manual IP ranges will drift. `AzureFrontDoor.FirstParty` is used for internal Microsoft traffic, not customer origins.',
    },
    {
      type: 'concept',
      question: 'You need to deploy Azure Firewall. What is the exact name the subnet must have?',
      options: ['AzureFirewall', 'AzureFirewallSubnet', 'firewall', 'snet-firewall'],
      correct: 1,
      explanation: 'Azure Firewall requires a subnet named exactly `AzureFirewallSubnet` — this is a hard requirement enforced by Azure. Any other name will fail deployment. The subnet also needs to be at least a /26.',
    },
    {
      type: 'scenario',
      question: 'Your NSG has a rule at priority 200 that denies all inbound traffic. A rule at priority 300 allows HTTPS from the internet. Does HTTPS traffic get through?',
      options: [
        'Yes — the allow rule overrides the deny',
        'No — the deny rule is evaluated first because it has a lower priority number',
        'Yes — Azure processes all rules and the last matching rule wins',
        'No — you need to delete the deny rule entirely',
      ],
      correct: 1,
      explanation: 'NSG rules are evaluated in priority order — lowest number first. Priority 200 (deny all) is evaluated before priority 300 (allow HTTPS). The deny rule matches all traffic including HTTPS, so it wins. To allow HTTPS you need the allow rule to have a lower priority number than the deny rule — e.g. allow at 100, deny all at 200.',
    },
    {
      type: 'concept',
      question: 'A VNet spans which scope boundary?',
      options: [
        'A single subscription across multiple regions',
        'Multiple subscriptions in a single region',
        'A single region in a single subscription',
        'A single availability zone',
      ],
      correct: 2,
      explanation: 'A VNet exists in exactly one Azure region and one subscription. Cross-region and cross-subscription connectivity requires VNet peering. This is a fundamental constraint that affects your network topology design — you need separate VNets for separate regions.',
    },
  ],
  quickReference: [
    { label: 'Azure reserved IPs per subnet', value: '5 (network, gateway, DNS×2, broadcast)' },
    { label: '/27 usable IPs', value: '27' },
    { label: '/26 usable IPs', value: '59' },
    { label: '/24 usable IPs', value: '251' },
    { label: 'Azure Firewall subnet name', value: 'AzureFirewallSubnet (min /26)' },
    { label: 'VPN Gateway subnet name', value: 'GatewaySubnet (min /27)' },
    { label: 'App Service VNet Integration', value: 'Min /26 recommended, /27 absolute minimum' },
    { label: 'Front Door backend service tag', value: 'AzureFrontDoor.Backend' },
    { label: 'NSG priority range', value: '100–4096 (lower = evaluated first)' },
    { label: 'VNet scope', value: 'Single region, single subscription' },
  ],
}
