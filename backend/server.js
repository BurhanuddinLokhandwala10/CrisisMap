// ─────────────────────────────────────────────────────────
// FILE: backend/server.js
// Run with: npm run dev   (from inside the backend/ folder)
// ─────────────────────────────────────────────────────────
const express = require('express');
const cors    = require('cors');

const app  = express();
const PORT = 3001;

// Middleware: parse JSON bodies + allow cross-origin requests
app.use(express.json());
app.use(cors());

// ── IN-MEMORY STORAGE ─────────────────────────────────────
// A plain JavaScript array — data resets when server restarts.
// Perfect for a hackathon! Upgrade to MongoDB later if needed.

let reports = [];
let nextId  = 1;

// ── HAVERSINE DISTANCE ────────────────────────────────────
// Returns distance in km between two GPS coordinates.
// Used to group nearby reports into 'risk zones'.
function distanceKm(lat1, lng1, lat2, lng2) {
  const R    = 6371;  // Earth radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a    = Math.sin(dLat/2)**2 +
               Math.cos(lat1*Math.PI/180) *
               Math.cos(lat2*Math.PI/180) *
               Math.sin(dLng/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

// ── RISK CALCULATOR ──────────────────────────────────────
// Groups reports within 5km of each other into clusters.
// Each cluster becomes a 'risk zone' on the map.
function buildRiskZones() {
  const zones = [];
  const used  = new Set();

  for (let i = 0; i < reports.length; i++) {
    if (used.has(i)) continue;

    // Start a new cluster with report[i] as the seed
    const cluster = [reports[i]];
    used.add(i);

    // Pull in all other reports within 5 km
    for (let j = i+1; j < reports.length; j++) {
      if (used.has(j)) continue;
      const d = distanceKm(
        reports[i].lat, reports[i].lng,
        reports[j].lat, reports[j].lng
      );
      if (d <= 5) { cluster.push(reports[j]); used.add(j); }
    }

    // Average center of this cluster
    const lat  = cluster.reduce((s,r) => s+r.lat, 0) / cluster.length;
    const lng  = cluster.reduce((s,r) => s+r.lng, 0) / cluster.length;
    const count = cluster.length;

    // ── PREDICTION RULES (the 'AI') ───────────────────────
    // Adjust these thresholds to tune sensitivity.
    const risk = count > 5 ? 'HIGH'
               : count >= 2 ? 'MEDIUM'
               : 'LOW';

    zones.push({ lat, lng, risk, count, reports: cluster.map(r=>r.id) });
  }
  return zones;
}


// ── POST /report ──────────────────────────────────────────
// Frontend sends: { type, lat, lng }
// Backend saves it and sends back the full report object.
app.post('/report', (req, res) => {
  const { type, lat, lng } = req.body;

  // Validate — make sure we got all three fields
  if (!type || lat == null || lng == null) {
    return res.status(400).json({ error: 'type, lat, lng are required' });
  }

  const report = {
    id:        nextId++,
    type:      type.toLowerCase(),   // 'flood', 'fire', or 'heatwave'
    lat:       parseFloat(lat),
    lng:       parseFloat(lng),
    timestamp: new Date().toISOString(),  // e.g. '2024-03-15T10:30:00.000Z'
  };

  reports.push(report);
  console.log('New report saved:', report);
  res.status(201).json(report);  // 201 = 'Created'
});

// ── GET /reports ─────────────────────────────────────────
// Returns ALL reports. Frontend uses these to draw markers.
app.get('/reports', (req, res) => {
  res.json(reports);
});

// ── GET /predict ─────────────────────────────────────────
// Returns risk zones calculated from clustering all reports.
app.get('/predict', (req, res) => {
  const zones = buildRiskZones();
  res.json({ zones, totalReports: reports.length });
});

// ── ROOT CHECK ───────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Disaster Platform API running' });
});

// ── START SERVER ─────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
});
