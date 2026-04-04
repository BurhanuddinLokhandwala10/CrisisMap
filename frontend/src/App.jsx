// FILE: src/App.jsx
import { useState, useEffect, useCallback } from 'react'
import axios from 'axios'
import MapView from './components/MapView'
import ReportButtons from './components/ReportButtons'
import AlertBanner from './components/AlertBanner'

// Your backend URL — change this if your backend runs on a different port
const API = 'http://localhost:3001'

// Distance threshold (km) — how close user must be to be 'in' a risk zone
const ALERT_RADIUS_KM = 10

// ── Haversine helper (same formula as backend) ────────────
function distKm(lat1,lng1,lat2,lng2){
  const R=6371, dLat=(lat2-lat1)*Math.PI/180, dLng=(lng2-lng1)*Math.PI/180;
  const a=Math.sin(dLat/2)**2+Math.cos(lat1*Math.PI/180)*
          Math.cos(lat2*Math.PI/180)*Math.sin(dLng/2)**2;
  return R*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));
}

export default function App() {
  // ── STATE (your app's memory) ──────────────────────────
  const [reports,   setReports]   = useState([])   // all disaster reports
  const [zones,     setZones]     = useState([])   // risk zones from /predict
  const [userPos,   setUserPos]   = useState(null) // user's GPS position
  const [inDanger,  setInDanger]  = useState(false)// true = show alert
  const [isOnline,  setIsOnline]  = useState(navigator.onLine)
  const [loading,   setLoading]   = useState(false)
  const [status,    setStatus]    = useState('')   // feedback messages

  // ── FETCH DATA FROM BACKEND ────────────────────────────
  const fetchData = useCallback(async () => {
    try {
      const [rRes, pRes] = await Promise.all([
        axios.get(`${API}/reports`),
        axios.get(`${API}/predict`),
      ])
      setReports(rRes.data)
      setZones(pRes.data.zones)
    } catch (e) {
      console.error('Could not fetch data:', e.message)
    }
  }, [])

  // ── GET USER LOCATION ──────────────────────────────────
  useEffect(() => {
    if (!navigator.geolocation) return
    navigator.geolocation.watchPosition(
      pos => setUserPos({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      err => console.warn('Location error:', err.message),
      { enableHighAccuracy: true }
    )
  }, [])

  // ── CHECK IF USER IS IN DANGER ─────────────────────────
  useEffect(() => {
    if (!userPos || zones.length === 0) return
    const danger = zones.some(z =>
      z.risk === 'HIGH' && distKm(userPos.lat,userPos.lng,z.lat,z.lng) < ALERT_RADIUS_KM
    )
    setInDanger(danger)
  }, [userPos, zones])

  // ── ONLINE/OFFLINE DETECTION + SYNC ───────────────────
  useEffect(() => {
    const goOnline = async () => {
      setIsOnline(true)
      await syncOfflineReports()  // flush queued reports
      fetchData()
    }
    const goOffline = () => setIsOnline(false)
    window.addEventListener('online',  goOnline)
    window.addEventListener('offline', goOffline)
    return () => {
      window.removeEventListener('online',  goOnline)
      window.removeEventListener('offline', goOffline)
    }
  }, [])

  // ── SYNC OFFLINE REPORTS ──────────────────────────────
  const syncOfflineReports = async () => {
    const queue = JSON.parse(localStorage.getItem('offlineQueue') || '[]')
    if (queue.length === 0) return
    console.log(`Syncing ${queue.length} offline reports...`)
    const failed = []
    for (const report of queue) {
      try { await axios.post(`${API}/report`, report) }
      catch { failed.push(report) }
    }
    localStorage.setItem('offlineQueue', JSON.stringify(failed))
    if (failed.length === 0) setStatus('All offline reports synced!')
  }

  // ── SEND REPORT ───────────────────────────────────────
  const sendReport = async (type) => {
    setLoading(true)
    setStatus('Getting your location...')

    navigator.geolocation.getCurrentPosition(async (pos) => {
      const report = {
        type,
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
      }

      if (!navigator.onLine) {
        // OFFLINE: save to localStorage queue
        const queue = JSON.parse(localStorage.getItem('offlineQueue') || '[]')
        queue.push(report)
        localStorage.setItem('offlineQueue', JSON.stringify(queue))
        setStatus('Offline — report saved, will sync when connected')
      } else {
        // ONLINE: send to backend immediately
        try {
          await axios.post(`${API}/report`, report)
          setStatus(`${type} reported successfully!`)
          await fetchData()  // refresh map
        } catch (e) {
          setStatus('Error sending report')
        }
      }
      setLoading(false)
    }, (err) => {
      setStatus('Could not get location: ' + err.message)
      setLoading(false)
    })
  }

  // ── INITIAL DATA LOAD ─────────────────────────────────
  useEffect(() => { fetchData() }, [])

  // ── RENDER ────────────────────────────────────────────
  return (
    <div style={{ fontFamily: 'Arial, sans-serif', height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Alert banner — only shows when inDanger is true */}
      <AlertBanner show={inDanger} />

      {/* Top bar */}
      <div style={{ background: '#1B2B5E', color: 'white', padding: '12px 20px',
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ margin: 0, fontSize: '1.2rem' }}>🚨 Disaster Resilience Network</h1>
        <span style={{ fontSize:'0.8rem', color: isOnline ? '#4FC3F7' : '#FF8A80' }}>
          {isOnline ? '● Online' : '● Offline'}
        </span>
      </div>

      {/* Map takes up all available space */}
      <div style={{ flex: 1, position: 'relative' }}>
        <MapView reports={reports} zones={zones} userPos={userPos} />
      </div>

      {/* Bottom panel with report buttons */}
      <div style={{ background: '#F5F5F5', padding: '16px', borderTop: '2px solid #DDD' }}>
        {status && (
          <p style={{ margin: '0 0 10px', color: '#555', fontSize: '0.85rem', textAlign:'center' }}>
            {status}
          </p>
        )}
        <ReportButtons onReport={sendReport} loading={loading} />
      </div>
    </div>
  )
}
