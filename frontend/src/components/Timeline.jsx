import React from 'react';

export default function Timeline({ events }) {
  if (!events || events.length === 0) {
    return <div className="text-muted" style={{ padding: '1rem', textAlign: 'center' }}>No timeline events found.</div>;
  }

  return (
    <div className="timeline-container" style={{ padding: '1rem 0' }}>
      <div style={{ position: 'relative', borderLeft: '2px solid var(--border)', marginLeft: '1rem' }}>
        {events.map((event, idx) => (
          <div key={event.id} style={{ position: 'relative', paddingLeft: '1.5rem', marginBottom: idx === events.length - 1 ? '0' : '1.5rem' }}>
            <div style={{
              position: 'absolute',
              left: '-7px',
              top: '4px',
              width: '12px',
              height: '12px',
              borderRadius: '50%',
              backgroundColor: 'var(--primary)',
              boxShadow: '0 0 0 4px var(--bg)'
            }} />
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>
              {new Date(event.timestamp).toLocaleString(undefined, {
                year: 'numeric', month: 'short', day: 'numeric',
                hour: '2-digit', minute: '2-digit'
              })}
            </div>
            <div style={{ fontWeight: 600, fontSize: '0.95rem', marginBottom: '0.2rem' }}>
              {event.eventType.replace(/_/g, ' ')}
            </div>
            <div style={{ fontSize: '0.9rem', color: 'var(--text)' }}>
              {event.description}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
