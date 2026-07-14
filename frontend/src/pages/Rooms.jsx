import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../utils/api';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';

export default function Rooms() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteRoom, setDeleteRoom] = useState(null);
  const navigate = useNavigate();

  const fetchRooms = () => {
    setLoading(true);
    api.get('/rooms')
      .then(setRooms)
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchRooms(); }, []);

  const handleDelete = async () => {
    try {
      const res = await api.delete(`/rooms/${deleteRoom.id}`);
      toast.success(res.message);
      setDeleteRoom(null);
      fetchRooms();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleExport = () => {
    api.download('/export/rooms', 'Hostel_Rooms.xlsx')
      .catch(err => toast.error('Export failed: ' + err.message));
  };

  const getOccupancyColor = (percent) => {
    if (percent === 0) return 'var(--success-bg)';
    if (percent >= 100) return 'var(--danger-bg)';
    return 'var(--warning-bg)';
  };

  const getOccupancyBorder = (percent) => {
    if (percent === 0) return 'var(--success)';
    if (percent >= 100) return 'var(--danger)';
    return 'var(--warning)';
  };

  if (loading) return <LoadingSpinner text="Loading rooms..." />;

  return (
    <div className="animate-in">
      <div className="page-header">
        <div>
          <h1>Rooms</h1>
          <p className="page-header-subtitle">{rooms.length} room{rooms.length !== 1 ? 's' : ''} configured</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button onClick={handleExport} className="btn btn-secondary">
            ⬇️ Export Excel
          </button>
          <Link to="/rooms/new" className="btn btn-primary">
            ➕ Create Room
          </Link>
        </div>
      </div>

      {rooms.length === 0 ? (
        <EmptyState
          icon="🏠"
          title="No rooms yet"
          message="Start by creating your first room to begin managing beds and students."
          action={
            <Link to="/rooms/new" className="btn btn-primary">
              Create First Room
            </Link>
          }
        />
      ) : (
        <div className="rooms-grid">
          {rooms.map((room) => {
            const hasBeds = room.totalBeds > 0;
            return (
              <div
                key={room.id}
                className="room-card"
                onClick={() => navigate(`/rooms/${room.id}`)}
                style={{ 
                  backgroundColor: hasBeds ? getOccupancyColor(room.occupancyPercent) : 'var(--surface)',
                  borderColor: hasBeds ? getOccupancyBorder(room.occupancyPercent) : 'var(--border)',
                  opacity: hasBeds ? 1 : 0.8
                }}
              >
                <div className="room-card-header">
                  <div className="room-card-number">
                    <div className="room-icon" style={{ backgroundColor: 'var(--surface)' }}>🚪</div>
                    <div>
                      <h3 style={{ color: 'var(--text)' }}>Room {room.roomNumber}</h3>
                      {room.roomName && (
                        <p style={{ color: 'var(--text-muted)' }}>{room.roomName}</p>
                      )}
                    </div>
                  </div>
                  <div className="room-card-actions" onClick={(e) => e.stopPropagation()} style={{ display: 'flex', gap: '0.25rem' }}>
                    <Link
                      to={`/rooms/${room.id}/edit`}
                      className="btn btn-ghost btn-icon"
                      title="Edit"
                    >
                      ✏️
                    </Link>
                    <button
                      className="btn btn-ghost btn-icon"
                      title="Delete"
                      onClick={() => setDeleteRoom(room)}
                      style={{ color: 'var(--danger)' }}
                    >
                      🗑️
                    </button>
                  </div>
                </div>

                {hasBeds ? (
                  <>
                    <div className="room-card-beds">
                      {room.beds.map((bed) => (
                        <span
                          key={bed.id}
                          className={`bed-tag ${bed.occupied ? 'occupied' : 'vacant'}`}
                          style={{
                            backgroundColor: bed.occupied ? 'var(--danger)' : 'var(--success)',
                            color: bed.occupied ? '#FFF' : '#000',
                            borderColor: 'transparent'
                          }}
                        >
                          {bed.bedId}
                        </span>
                      ))}
                    </div>

                    <div className="room-card-footer" style={{ borderTopColor: 'rgba(0,0,0,0.1)' }}>
                      <span style={{ color: 'var(--text)' }}>
                        <strong style={{ color: 'var(--success)' }}>{room.vacantBeds}</strong> vacant · <strong style={{ color: 'var(--danger)' }}>{room.occupiedBeds}</strong> occupied
                      </span>
                      <span style={{ color: 'var(--text)' }}>₹{room.beds[0]?.monthlyCharge?.toLocaleString() || 0}/mo</span>
                    </div>
                  </>
                ) : (
                  <div style={{ textAlign: 'center', padding: '2rem 0', color: 'var(--text-muted)' }}>
                    No beds configured yet.<br/>
                    <Link to={`/rooms/${room.id}/edit`} style={{ display: 'inline-block', marginTop: '0.5rem', fontSize: '0.85rem' }}>Add beds now</Link>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteRoom && (
        <ConfirmDialog
          title={`Delete Room ${deleteRoom.roomNumber}?`}
          message={`This will permanently remove Room ${deleteRoom.roomNumber} and all its beds. This action cannot be undone.`}
          onConfirm={handleDelete}
          onCancel={() => setDeleteRoom(null)}
        />
      )}
    </div>
  );
}
