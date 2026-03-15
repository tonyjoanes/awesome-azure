import vnetFundamentals from './networking/vnet-fundamentals'
import privateEndpoints from './networking/private-endpoints'
import azureFunctions from './compute/azure-functions'
import serviceBusFundamentals from './messaging/service-bus-fundamentals'
import apimVersioning from './api-management/apim-versioning'
import managedIdentities from './identity/managed-identities'
import kqlPractitioners from './observability/kql-for-practitioners'
import namingConventions from './governance/naming-conventions'

const clusters = [
  {
    id: 'networking',
    title: 'Networking & Connectivity',
    icon: '🌐',
    colour: '#4da6ff',
    description: 'VNets, private endpoints, hub-and-spoke, DNS. The foundation everything else sits on.',
    modules: [vnetFundamentals, privateEndpoints],
  },
  {
    id: 'compute',
    title: 'Compute',
    icon: '⚙️',
    colour: '#00ff9f',
    description: 'App Services, Functions, Container Apps — when to use what and how not to shoot yourself.',
    modules: [azureFunctions],
  },
  {
    id: 'messaging',
    title: 'Messaging & Events',
    icon: '📨',
    colour: '#a78bfa',
    description: 'Service Bus, Event Grid, Event Hubs — reliable async patterns and how they fail.',
    modules: [serviceBusFundamentals],
  },
  {
    id: 'api-management',
    title: 'API Management',
    icon: '🔀',
    colour: '#ffb800',
    description: 'APIM policies, versioning, revisions, and the traps that catch everyone once.',
    modules: [apimVersioning],
  },
  {
    id: 'identity',
    title: 'Identity & Security',
    icon: '🔐',
    colour: '#ff6b6b',
    description: 'Managed identities, RBAC, Key Vault — credential-free auth done properly.',
    modules: [managedIdentities],
  },
  {
    id: 'observability',
    title: 'Observability & Monitoring',
    icon: '📊',
    colour: '#00d9ff',
    description: 'App Insights, KQL, distributed tracing — knowing what your system is actually doing.',
    modules: [kqlPractitioners],
  },
  {
    id: 'governance',
    title: 'Governance & Organisation',
    icon: '🏛️',
    colour: '#ffd700',
    description: 'Naming, tagging, policy, subscription design — the boring stuff that saves you later.',
    modules: [namingConventions],
  },
  {
    id: 'iac',
    title: 'Infrastructure as Code',
    icon: '📝',
    colour: '#98fb98',
    description: 'Bicep modules, deployment pipelines, state management — repeatable infrastructure.',
    modules: [],
  },
]

export default clusters

export function getModuleById(moduleId) {
  for (const cluster of clusters) {
    const mod = cluster.modules.find(m => m.id === moduleId)
    if (mod) return { module: mod, cluster }
  }
  return null
}
