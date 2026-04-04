
// FILE: src/components/ReportButtons.jsx
// Three big buttons — each calls onReport() with the disaster type

const BUTTONS = [
  { type: 'flood',    label: '🌊 Report Flood',    bg: '#1565C0', hover: '#1976D2' },
  { type: 'fire',     label: '🔥 Report Fire',     bg: '#B71C1C', hover: '#C62828' },
  { type: 'heatwave', label: '☀️ Report Heatwave', bg: '#E65100', hover: '#EF6C00' },
]

export default function ReportButtons({ onReport, loading }) {
  return (
    <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
      {BUTTONS.map(btn => (
        <button
          key={btn.type}
          onClick={() => onReport(btn.type)}
          disabled={loading}
          style={{
            background:    loading ? '#999' : btn.bg,
            color:         'white',
            border:        'none',
            borderRadius:  '8px',
            padding:       '14px 24px',
            fontSize:      '1rem',
            fontWeight:    'bold',
            cursor:        loading ? 'not-allowed' : 'pointer',
            transition:    'transform 0.1s, background 0.2s',
            minWidth:      '160px',
          }}
          onMouseDown={e => e.currentTarget.style.transform = 'scale(0.96)'}
          onMouseUp={e   => e.currentTarget.style.transform = 'scale(1)'}
        >
          {loading ? 'Getting location...' : btn.label}
        </button>
      ))}
    </div>
  )
}ihefeuhfjhwijijehuheheehhhiijefninineinnniienfni9ewibwfi
