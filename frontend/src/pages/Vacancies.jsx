import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function Vacancies() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, vacant, full
  const [capacityFilter, setCapacityFilter] = useState('all');
  const [maxRent, setMaxRent] = useState('');

  useEffect(() => {
    api.get('/rooms')
      .then(fetchedRooms => {
        const processed = fetchedRooms.map(r => ({
          ...r,
          capacity: r.totalBeds,
          vacantBeds: r.beds ? r.beds.filter(b => !b.occupied).length : 0
        }));
        setRooms(processed);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filteredRooms = rooms.filter(room => {
    if (filter === 'vacant' && room.vacantBeds === 0) return false;
    if (filter === 'full' && room.vacantBeds > 0) return false;
    if (capacityFilter !== 'all') {
      if (capacityFilter === '3+' && room.capacity < 3) return false;
      if (capacityFilter !== '3+' && room.capacity !== parseInt(capacityFilter)) return false;
    }
    if (maxRent) {
      const hasAffordableBed = room.beds.some(b => !b.occupied && (b.monthlyCharge || 0) <= parseInt(maxRent));
      if (!hasAffordableBed) return false;
    }
    return true;
  });

  const totalBeds = rooms.reduce((acc, r) => acc + r.capacity, 0);
  const totalVacant = rooms.reduce((acc, r) => acc + r.vacantBeds, 0);
  const totalOccupied = totalBeds - totalVacant;
  
  const potentialRevenue = rooms.reduce((acc, room) => {
    return acc + room.beds.filter(b => !b.occupied).reduce((sum, b) => sum + (b.monthlyCharge || 0), 0);
  }, 0);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="animate-in">
      <div className="page-header">
        <div>
          <h1>Vacancies Tracker</h1>
          <p className="page-header-subtitle">
            Overview of hostel occupancy and available beds
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        <div className="stat-card" style={{ padding: '1.5rem', backgroundColor: 'var(--bg-secondary)', borderRadius: '12px', border: '1px solid var(--border)' }}>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>Total Capacity</div>
          <div style={{ fontSize: '2rem', fontWeight: 'bold' }}>{totalBeds} Beds</div>
        </div>
        <div className="stat-card" style={{ padding: '1.5rem', backgroundColor: 'var(--bg-secondary)', borderRadius: '12px', border: '1px solid var(--danger-light)' }}>
          <div style={{ color: 'var(--danger)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>Occupied Beds</div>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--danger)' }}>{totalOccupied}</div>
        </div>
        <div className="stat-card" style={{ padding: '1.5rem', backgroundColor: 'var(--bg-secondary)', borderRadius: '12px', border: '1px solid var(--success-light)' }}>
          <div style={{ color: 'var(--success)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>Vacant Beds</div>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--success)' }}>{totalVacant}</div>
        </div>
        <div className="stat-card" style={{ padding: '1.5rem', backgroundColor: 'var(--bg-secondary)', borderRadius: '12px', border: '1px solid var(--primary-light)' }}>
          <div style={{ color: 'var(--primary)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>Potential Revenue (Vacant)</div>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--primary)' }}>₹{potentialRevenue.toLocaleString()}</div>
        </div>
      </div>

      <div className="filters-bar" style={{ marginBottom: '1.5rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <div className="filter-tabs">
          <button className={`filter-tab ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
            All Rooms
          </button>
          <button className={`filter-tab ${filter === 'vacant' ? 'active' : ''}`} onClick={() => setFilter('vacant')}>
            Has Vacancies
          </button>
          <button className={`filter-tab ${filter === 'full' ? 'active' : ''}`} onClick={() => setFilter('full')}>
            Fully Occupied
          </button>
        </div>
        
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <select 
            className="form-control" 
            value={capacityFilter} 
            onChange={(e) => setCapacityFilter(e.target.value)}
            style={{ width: '150px' }}
          >
            <option value="all">All Capacities</option>
            <option value="1">1 Seater</option>
            <option value="2">2 Seater</option>
            <option value="3+">3+ Seater</option>
          </select>

          <input 
            type="number" 
            className="form-control" 
            placeholder="Max Rent (₹)"
            value={maxRent}
            onChange={(e) => setMaxRent(e.target.value)}
            style={{ width: '150px' }}
          />
        </div>
      </div>

      {filteredRooms.length === 0 ? (
        <EmptyState icon="🛏️" title="No rooms found" message="Try changing your filters." />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
          {filteredRooms.map(room => (
            <div key={room.id} className="card" style={{ display: 'flex', flexDirection: 'column' }}>
              <div className="card-header" style={{ paddingBottom: '1rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.2rem' }}>Room {room.roomNumber}</h3>
                  {room.roomName && <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{room.roomName}</div>}
                </div>
                <div>
                  {room.vacantBeds > 0 ? (
                    <span className="badge badge-success">{room.vacantBeds} Vacant</span>
                  ) : (
                    <span className="badge badge-danger">Full</span>
                  )}
                </div>
              </div>
              <div className="card-body" style={{ flex: 1, padding: '1rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  {room.beds?.map(bed => (
                    <div key={bed.id} style={{
                      padding: '0.75rem',
                      borderRadius: '8px',
                      border: `1px solid ${bed.occupied ? 'var(--danger-light)' : 'var(--success-light)'}`,
                      backgroundColor: bed.occupied ? 'var(--bg-secondary)' : 'var(--bg)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      textAlign: 'center'
                    }}>
                      <div style={{ fontWeight: 'bold', fontSize: '1.1rem', color: bed.occupied ? 'var(--text)' : 'var(--success)' }}>
                        {bed.bedLabel}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        ₹{bed.monthlyCharge?.toLocaleString()}
                      </div>
                      {bed.occupied ? (
                        <div style={{ fontSize: '0.75rem', color: 'var(--danger)', marginTop: '0.25rem', fontWeight: 'bold' }}>OCCUPIED</div>
                      ) : (
                        <div style={{ fontSize: '0.75rem', color: 'var(--success)', marginTop: '0.25rem', fontWeight: 'bold' }}>AVAILABLE</div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ padding: '1rem', borderTop: '1px solid var(--border)', backgroundColor: 'var(--bg-secondary)', borderBottomLeftRadius: '12px', borderBottomRightRadius: '12px' }}>
                <Link to={`/rooms/${room.id}`} className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center' }}>
                  View Room Details
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
