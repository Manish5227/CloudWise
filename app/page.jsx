import Dashboard from '../components/Dashboard'
import { storageMode } from '../lib/database.mjs'
export const dynamic = 'force-dynamic'
export default function Home() {
  return <Dashboard mode={storageMode()} />
}
