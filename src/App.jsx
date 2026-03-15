import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout/Layout'
import Dashboard from './components/Dashboard/Dashboard'
import ClusterView from './components/ClusterView/ClusterView'
import ModuleView from './components/ModuleView/ModuleView'
import Quiz from './components/Quiz/Quiz'
import Search from './components/Search/Search'
import { useProgress } from './hooks/useProgress'

export default function App() {
  const progressApi = useProgress()

  return (
    <Layout progressApi={progressApi}>
      <Routes>
        <Route path="/" element={<Dashboard progressApi={progressApi} />} />
        <Route path="/cluster/:clusterId" element={<ClusterView progressApi={progressApi} />} />
        <Route path="/module/:moduleId" element={<ModuleView progressApi={progressApi} />} />
        <Route path="/module/:moduleId/quiz" element={<Quiz progressApi={progressApi} />} />
        <Route path="/search" element={<Search />} />
      </Routes>
    </Layout>
  )
}
