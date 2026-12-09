import { Sidebar } from './components/Sidebar'
import { Toast } from './components/Toast'
import { StoreProvider, useRoute } from './lib/store'
import { AiPage } from './pages/AiPage'
import { CaseDetail } from './pages/CaseDetail'
import { Notes } from './pages/Notes'
import { Queue } from './pages/Queue'

function Shell() {
  const route = useRoute()
  if (route.path[0] === 'notes') return <Notes />
  return (
    <div className="flex min-h-screen">
      <Sidebar route={route} />
      <main className="min-w-0 flex-1">{route.path[0] === 'ai' ? <AiPage /> : route.path[0] === 'case' ? <CaseDetail route={route} /> : <Queue key={route.query.toString()} route={route} />}</main>
      <Toast />
    </div>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  )
}
