import Dashboard from '../../../components/Dashboard'
import { storageMode } from '../../../lib/database.mjs'
export default async function Scenario({ params }) {
  const { id } = await params
  return <Dashboard mode={storageMode()} scenarioId={id} />
}
