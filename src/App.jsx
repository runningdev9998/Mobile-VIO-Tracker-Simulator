import { ControlsPanel } from './components/ControlsPanel'
import { IMUStripChart } from './components/IMUStripChart'
import { SensorView } from './components/SensorView'
import { WorldView } from './components/WorldView'
import { useSimulationLoop } from './hooks/useSimulationLoop'

export default function App() {
  useSimulationLoop()

  return (
    <main className="app-shell">
      <ControlsPanel />
      <div className="sim-workspace">
        <div className="status-bar">
          <div><span className="status-pulse" /> SIMULATION ONLINE</div>
          <div>ROOM 6.0 × 6.0 × 3.0 M</div>
          <div>Y-UP · BODY +X FORWARD</div>
        </div>
        <div className="view-grid">
          <WorldView />
          <SensorView />
        </div>
        <IMUStripChart />
      </div>
    </main>
  )
}
