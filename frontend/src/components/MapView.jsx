// FILE: src/components/MapView.jsx
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet'
import L from 'leaflet'
import { useEffect } from 'react'

// ── FIX: Leaflet marker icons break in Vite/Webpack ───────
// This is a known issue — these lines fix the broken marker icons.
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

// ── RISK ZONE COLORS ──────────────────────────────────────
// These match the prediction logic in your backend
const RISK_COLORS = {
  HIGH:   { color: '#C62828', fillColor: '#EF5350', fillOpacity: 0.3 },
  MEDIUM: { color: '#F57F17', fillColor: '#FFCA28', fillOpacity: 0.3 },
  LOW:    { color: '#2E7D32', fillColor: '#66BB6A', fillOpacity: 0.3 },
}

// ── DISASTER ICONS ────────────────────────────────────────
// Custom colored icons for each disaster type
const makeIcon = (color) => L.divIcon({
  className: '',
  html: `<div style='width:24px;height:24px;border-radius:50%;background:${color};
               border:3px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.4)'></div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
})

const ICONS = {
  flood:    makeIcon('#1565C0'),  // blue
  fire:     makeIcon('#B71C1C'),  // red
  heatwave: makeIcon('#E65100'),  // orange
}

// ── SUB-COMPONENT: fly to user location ───────────────────
function FlyToUser({ pos }) {
  const map = useMap()
  useEffect(() => {
    if (pos) map.flyTo([pos.lat, pos.lng], 13, { duration: 1.5 })
  }, [pos, map])
  return null
}

// ── MAIN COMPONENT ───────────────────────────────────────
export default function MapView({ reports, zones, userPos }) {
  // Default center: Mumbai — change to your city!
  const DEFAULT_CENTER = [19.076, 72.877]

  return (
    <MapContainer
      center={DEFAULT_CENTER}
      zoom={11}
      style={{ height: '100%', width: '100%' }}
    >
      {/* Free map tiles from OpenStreetMap */}
      <TileLayer
        url='https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
        attribution='© OpenStreetMap contributors'
      />

      {/* Fly to user when location updates */}
      {userPos && <FlyToUser pos={userPos} />}

      {/* Blue circle for user's own location */}
      {userPos && (
        <Circle
          center={[userPos.lat, userPos.lng]}
          radius={200}
          pathOptions={{ color:'#1565C0', fillColor:'#42A5F5', fillOpacity:0.5 }}
        />
      )}

      {/* Draw a marker for each report */}
      {reports.map(r => (
        <Marker
          key={r.id}
          position={[r.lat, r.lng]}
          icon={ICONS[r.type] || ICONS.flood}
        >
          <Popup>
            <strong>Type:</strong> {r.type}<br/>
            <strong>Time:</strong> {new Date(r.timestamp).toLocaleString()}<br/>
            <strong>Coords:</strong> {r.lat.toFixed(4)}, {r.lng.toFixed(4)}
          </Popup>
        </Marker>
      ))}

      {/* Draw colored circles for each risk zone */}
      {zones.map((z, i) => (
        <Circle
          key={i}
          center={[z.lat, z.lng]}
          radius={5000}  // 5km radius
          pathOptions={RISK_COLORS[z.risk]}
        >
          <Popup>
            <strong>Risk Level:</strong> {z.risk}<br/>
            <strong>Reports in zone:</strong> {z.count}
          </Popup>
        </Circle>
      ))}
    </MapContainer>
  )
}
