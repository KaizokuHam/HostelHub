import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../utils/api';
import LoadingSpinner from '../components/LoadingSpinner';

export default function RoomDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/rooms/${id}`)
      .then(setRoom)
      .catch((err) => {
        toast.error(err.message);
        navigate('/rooms');
      })
      .finally(() => setLoading(false));
  }, [id, navigate]);

  if (loading) return <LoadingSpinner text="Loading room details..." />;
  if (!room) return null;

  return (
    <div className="animate-in">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1>Room {room.roomNumber} {room.roomName ? `— ${room.roomName}` : ''}</h1>
          <p className="page-header-subtitle">
            {room.description || 'No description'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/rooms')}>
            ← Back
          </button>
          <Link to={`/rooms/${room.id}/edit`} className="btn btn-primary">
            ✏️ Edit Room
          </Link>
        </div>
      </div>

      {/* Room Stats */}
      <div className="room-details-grid">
        <div className="room-detail-item">
          <label>Room Number</label>
          <p>{room.roomNumber}</p>
        </div>
        <div className="room-detail-item">
          <label>Total Beds</label>
          <p>{room.totalBeds}</p>
        </div>
        <div className="room-detail-item">
          <label>Vacant</label>
          <p style={{ color: 'var(--success)' }}>{room.vacantBeds}</p>
        </div>
        <div className="room-detail-item">
          <label>Occupied</label>
          <p style={{ color: 'var(--danger)' }}>{room.occupiedBeds}</p>
        </div>
        <div className="room-detail-item">
          <label>Bed Charge</label>
          <p>₹{room.beds[0]?.monthlyCharge?.toLocaleString() || 0}</p>
        </div>
      </div>

      {/* Beds Grid */}
      <div className="card">
        <div className="card-header">
          <h2>Beds</h2>
        </div>
        <div className="beds-grid">
          {room.beds.map((bed) => (
            <div key={bed.id} className={`bed-card ${bed.occupied ? 'occupied' : 'vacant'}`}>
              <div className="bed-card-header">
                <h4>🛏️ {bed.bedId}</h4>
                <span className={`badge ${bed.occupied ? 'badge-danger' : 'badge-success'}`}>
                  {bed.occupied ? 'Occupied' : 'Vacant'}
                </span>
              </div>
              <div className="bed-card-info">
                {bed.student ? (
                  <>
                    <p className="student-name">{bed.student.name}</p>
                    <p>📱 {bed.student.mobile}</p>
                  </>
                ) : (
                  <p style={{ color: 'var(--success)', fontWeight: 500 }}>Available for assignment</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Students in this room */}
      {room.students && room.students.length > 0 && (
        <div className="card mt-6" style={{ marginTop: '2rem' }}>
          <div className="card-header">
            <h2>Students in Room {room.roomNumber}</h2>
          </div>
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Bed</th>
                  <th>Mobile</th>
                  <th>College</th>
                  <th>Monthly Fee</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {room.students.map((student) => (
                  <tr key={student.id}>
                    <td className="td-name" style={{ fontWeight: 600, color: 'var(--text)' }}>{student.name}</td>
                    <td>
                      <span className="badge badge-info">
                        {student.bed?.bedId || '—'}
                      </span>
                    </td>
                    <td className="td-secondary">{student.mobile}</td>
                    <td className="td-secondary">{student.college}</td>
                    <td>₹{student.monthlyFee?.toLocaleString() || 0}</td>
                    <td>
                      <Link to={`/students/${student.id}/edit`} className="btn btn-ghost btn-sm">
                        Edit
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Room Timeline */}
      <div className="card mt-6" style={{ marginTop: '2rem' }}>
        <div className="card-header">
          <h2>Room Timeline</h2>
        </div>
        <div className="card-body">
          {room.timelineEvents && room.timelineEvents.length > 0 ? (
            <div className="timeline" style={{ padding: '1rem' }}>
              {room.timelineEvents.map((event, idx) => (
                <div key={event.id || idx} className="timeline-item" style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', position: 'relative' }}>
                  <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: 'var(--primary)', marginTop: '4px', zIndex: 1 }} />
                  {idx !== room.timelineEvents.length - 1 && (
                    <div style={{ position: 'absolute', left: '5.5px', top: '16px', bottom: '-1.5rem', width: '1px', backgroundColor: 'var(--border)', zIndex: 0 }} />
                  )}
                  <div>
                    <p style={{ fontWeight: '600', margin: '0 0 4px 0' }}>{event.eventType}</p>
                    <p style={{ margin: '0 0 8px 0', fontSize: '0.95rem' }}>{event.description}</p>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {new Date(event.timestamp).toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: 'var(--text-muted)', padding: '1rem' }}>No events recorded for this room.</p>
          )}
        </div>
      </div>
    </div>
  );
}
