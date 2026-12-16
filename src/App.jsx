import './index.css'
import { useGlances } from './hooks/useGlances'
import { useRpiGlances } from './hooks/useRpiGlances'
import {
  barColor, tempColor, fmtUptime, getCpuTemp, getRpiTemp, fmtGBPair,
} from './lib/format'
import Header from './components/Header'
import SectionHeader from './components/SectionHeader'
import StatCard from './components/StatCard'
import StorageCard from './components/StorageCard'
import Containers from './components/Containers'
import Services from './components/Services'
import ZomboidCard from './components/ZomboidCard'
import s from './App.module.css'


// MagicDNS host used when the dashboard is opened from a public domain, where
// raw LAN ports aren't exposed but the Tailscale host is reachable.
const TAILSCALE_HOST = 'server'

function resolveLanHost() {
  if (typeof window === 'undefined') return TAILSCALE_HOST
  const h = window.location.hostname
  const isPrivateIp = /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.|100\.)/.test(h)
  const isBareHost = !h.includes('.')
  if (isPrivateIp || isBareHost || h === '127.0.0.1') return h
  return TAILSCALE_HOST
}

const LAN_HOST = resolveLanHost()

// Project Zomboid is parked: its containers are stopped, so the card would only poll
// a dead sidecar every 3s. Flip to true when bringing it back — see ZOMBOID.md.
const ZOMBOID_ENABLED = false

// Públicos — domains exposed over the internet.
const PUBLIC_SVC = [
  { mono: 'DC', name: 'damiancb.com', sub: 'Portfolio personal', tag: 'damiancb.com', url: 'https://damiancb.com', icon: '/icons/services/damiancb.png', bg: '#15324f', fg: '#7cc0ff' },
  { mono: 'TG', name: 'timedgg.com', sub: 'World of Warcraft', tag: 'timed.gg', url: 'https://timedgg.com', icon: '/icons/services/timedgg.png', bg: '#2c2150', fg: '#c4a6ff' },
  { mono: 'AC', name: 'algodonconamor.es', sub: 'Algodón con amor', tag: 'algodon.es', url: 'https://algodonconamor.es', icon: '/icons/services/algodon.png', bg: '#4a1f33', fg: '#ff9bc0' },
  { mono: '◉', name: 'cam.damiancb.com', sub: 'Cámara de seguridad', tag: 'cam', url: 'https://cam.damiancb.com', bg: '#143a36', fg: '#5fe3cf' },
  // Wetty ocultos: el dashboard es público, así que no anunciamos dónde vive el SSH.
  // Los dominios siguen activos (y detrás de Cloudflare Access), solo dejan de listarse.
  // { mono: '>_', name: 'sshserver.damiancb', sub: 'Acceso SSH remoto', tag: 'ssh', url: 'https://sshserver.damiancb.com', bg: '#13351f', fg: '#74e08f' },
  // { mono: '>_', name: 'sshraspi.damiancb', sub: 'SSH Raspberry Pi', tag: 'ssh', url: 'https://sshraspi.damiancb.com', bg: '#13351f', fg: '#74e08f' },
  { mono: '⬡', name: 'raspberry.damiancb', sub: 'Portainer Raspberry', tag: 'portainer', url: 'https://raspberry.damiancb.com', bg: '#0f3147', fg: '#5cc6ff' },
  { mono: 'SP', name: 'spamurai.damiancb', sub: 'Bot de publicaciones imagen/texto', tag: 'spamurai', url: 'https://spamurai.damiancb.com', icon: '/icons/services/spamurai.png', bg: '#3a1430', fg: '#ff7ad9' },
  { mono: 'LS', name: 'lolsurvivor.damiancb', sub: 'Juego survivors · League of Legends', tag: 'lolsurvivor', url: 'https://lolsurvivor.damiancb.com', icon: '/icons/services/lolsurvivor.png', bg: '#0a0c0f', fg: '#c8aa6e' },
  { mono: 'WF', name: 'whofed.damiancb', sub: 'Ranked Flex · League of Legends', tag: 'whofed', url: 'https://whofed.damiancb.com', icon: '/icons/services/whofed.png', bg: '#14203a', fg: '#e2b358' },
  { mono: 'PQ', name: 'physiq.damiancb', sub: 'Peso · composición · kcal', tag: 'physiq', url: 'https://physiq.damiancb.com', icon: '/icons/services/physiq.png', bg: '#3d1a1a', fg: '#ff7a6b' },
]

// Privados — only reachable on the LAN; URL host adapts to how you connect.
const PRIVATE_SVC = [
  { mono: '☁', port: 8090, name: 'Cloud personal', sub: 'Archivos · fotos · vídeos', icon: '/icons/services/cloud.svg', bg: '#143a36', fg: '#5fe3cf' },
  { mono: 'WG', port: 8055, name: 'whogrow', sub: 'Historial SoloQ · League of Legends', icon: '/icons/services/whogrow.png', bg: '#10233d', fg: '#6aa8f0' },
  { mono: 'SX', port: 8181, name: 'sotrixOS', sub: 'Sistema personal', icon: '/icons/services/sotrixos.svg', bg: '#1a2340', fg: '#8fa8ff' },
  // Libreta: host fijo — el contenedor solo publica el puerto en la IP de Tailscale y loopback.
  { mono: 'LB', port: 8110, host: TAILSCALE_HOST, name: 'Libreta', sub: 'Hoy · tareas · ideas', icon: '/icons/services/libreta.svg', bg: '#1e2a44', fg: '#f5e04f' },
  // Chollobot: host fijo — escucha en loopback, solo Tailscale Serve publica :8097 y su
  // TrustedHostMiddleware rechaza la IP LAN.
  { mono: 'CB', port: 8097, host: TAILSCALE_HOST, name: 'Chollobot', sub: 'Revisión de chollos · ofertas', icon: '/icons/services/chollobot.svg', bg: '#153a32', fg: '#c6f58b' },
  { mono: 'CF', port: 8095, name: 'ClipForge', sub: 'Recopilatorios de clips · YouTube', bg: '#24163d', fg: '#a970ff' },
  { mono: 'PM', port: 8765, name: 'Polymarket · Codex', sub: 'Bot de trading', bg: '#3d2c10', fg: '#f0c068', stopped: true },
  { mono: '🤖', port: 8501, name: 'Polymarket · Claude', sub: 'Dashboard Streamlit', bg: '#3d2c10', fg: '#f0c068' },
  { mono: 'BI', port: 8088, name: 'Learning-Bet IA', sub: 'Modelo de apuestas', bg: '#2b1d44', fg: '#c8a4ff', stopped: true },
  // Coinly: host fijo — los redirect URIs del cliente Keycloak solo admiten esta IP.
  { mono: '€', port: 5173, host: '192.168.1.139', name: 'Coinly', sub: 'Finanzas personales', icon: '/icons/services/coinly.svg', bg: '#0f3d2c', fg: '#5fe39b' },
  // History Gen: host fijo — shorts-factory-web solo publica :8174 en la IP LAN.
  { mono: 'HG', port: 8174, host: '192.168.1.139', name: 'History Gen', sub: 'Videoteca · shorts', bg: '#202320', fg: '#d2f879' },
  { mono: 'CH', port: 8150, path: '/dock', name: 'Chat stream', sub: 'Twitch · Kick · YouTube', bg: '#2a1438', fg: '#ff7ad9' },
].map(svc => ({
  ...svc,
  tag: `:${svc.port}`,
  url: `http://${svc.host ?? LAN_HOST}:${svc.port}${svc.path ?? ''}`,
}))

export default function App() {
  const g = useGlances()
  const rpi = useRpiGlances()

  const cpuPct = g.cpu?.total != null ? Math.round(g.cpu.total) : null
  const memPct = Math.round(g.mem?.percent ?? 0)
  const srvTemp = getCpuTemp(g.sensors)

  const gpu = g.gpu
  const gpuLoad = gpu?.proc != null ? Math.round(gpu.proc) : null
  const vramPct = Math.round(gpu?.mem ?? 0)

  const rpiCpu = rpi.cpu?.total != null ? Math.round(rpi.cpu.total) : null
  const rpiMemPct = Math.round(rpi.mem?.percent ?? 0)
  const rpiTemp = getRpiTemp(rpi.sensors)

  return (
    <main className={s.page}>
      <div className={s.inner}>
        <Header online={g.online} />

        <div className={s.intro}>
          <div><p className={s.eyebrow}>TU ESPACIO DE CONTROL</p><h1>Tu servidor, a la vista.</h1></div>
          <p>Tu infraestructura, de un vistazo.<br />Tus aplicaciones, a un clic.</p>
        </div>
        <SectionHeader title="Resumen del sistema" />
        <div className={s.systemGrid}>
          <StatCard
            title="SERVIDOR" tickColor="#3fb37f" online={g.online}
            metricLabel="CPU" metricValue={cpuPct}
            spark={g.history.serverCpu} sparkColor="#3fb37f"
            barLabel="MEMORIA" barText={fmtGBPair(g.mem?.used, g.mem?.total)}
            barPct={memPct} barColor={barColor(memPct)}
            temp={srvTemp ? Math.round(srvTemp.value) : null}
            tempColor={srvTemp ? tempColor(srvTemp.value) : undefined}
            footer={`${g.cpu?.cpucore ?? '—'} núcleos · ${fmtUptime(g.uptime) || 'Uptime —'}`}
          />
          <StatCard
            title="GPU" tickColor="#4f9dff" online={!!gpu}
            metricLabel="CARGA" metricValue={gpuLoad}
            spark={g.history.gpu} sparkColor="#4f9dff"
            barLabel="VRAM" barText={gpu ? fmtGBPair(gpu.memory_used * 1048576, gpu.memory_total * 1048576) : '—'}
            barPct={vramPct} barColor={barColor(vramPct)}
            temp={gpu?.temperature != null ? Math.round(gpu.temperature) : null}
            tempColor={gpu?.temperature != null ? tempColor(gpu.temperature) : undefined}
            footer={gpu?.name ?? 'GPU no detectada'}
          />
          <StatCard
            title="RASPBERRY PI" tickColor="#2dd4bf" online={rpi.online}
            metricLabel="CPU" metricValue={rpiCpu}
            spark={rpi.history.rpiCpu} sparkColor="#2dd4bf"
            barLabel="MEMORIA" barText={fmtGBPair(rpi.mem?.used, rpi.mem?.total)}
            barPct={rpiMemPct} barColor={barColor(rpiMemPct)}
            temp={rpiTemp ? Math.round(rpiTemp.value) : null}
            tempColor={rpiTemp ? tempColor(rpiTemp.value) : undefined}
            footer={`Raspberry Pi · ${rpi.cpu?.cpucore ?? '—'} núcleos · ${fmtUptime(rpi.uptime)}`}
          />
          <StorageCard disks={g.disks} />
        </div>

        <SectionHeader title="Tus aplicaciones" />
        <Services publicSvc={PUBLIC_SVC} privSvc={PRIVATE_SVC} lanIp={LAN_HOST} />

        {ZOMBOID_ENABLED && (
          <>
            <SectionHeader title="PROJECT ZOMBOID DEDICATED SERVER" />
            <ZomboidCard />
          </>
        )}

        <SectionHeader title="Contenedores Docker" />
        <Containers containers={g.containers} />
      </div>
    </main>
  )

}
