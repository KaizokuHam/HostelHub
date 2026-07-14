import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { PieChart, Pie, Cell, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, LineChart, Line } from 'recharts';
import api from '../utils/api';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/stats')
      .then(setStats)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner text="Loading dashboard..." />;

  const statCards = [
    { icon: '🏛️', value: stats?.totalRooms || 0, label: 'Total Rooms', color: 'primary' },
    { icon: '🛏️', value: stats?.totalBeds || 0, label: 'Total Beds', color: 'primary' },
    { icon: '🟢', value: stats?.vacantBeds || 0, label: 'Vacant Beds', color: 'success' },
    { icon: '🔴', value: stats?.occupiedBeds || 0, label: 'Occupied Beds', color: 'danger' },
    { icon: '👨‍🎓', value: stats?.activeStudents || 0, label: 'Current Students', color: 'warning' },
    { icon: '📁', value: stats?.pastStudents || 0, label: 'Past Students', color: 'secondary' },
  ];

  const quickActions = [
    { to: '/rooms/new', icon: '➕', label: 'Create Room' },
    { to: '/students/new', icon: '🧑‍🎓', label: 'Create Student' },
    { to: '/rooms', icon: '🏛️', label: 'View Rooms' },
    { to: '/students', icon: '👥', label: 'View Students' },
    { to: '/past-students', icon: '📁', label: 'Past Students' },
  ];

  return (
    <div className="animate-in">
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="page-header-subtitle">Overview of your hostel at a glance</p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="stats-grid">
        {statCards.map((card, i) => (
          <div key={i} className="card" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1.5rem', transition: 'transform 0.2s', cursor: 'default' }} onMouseOver={e => e.currentTarget.style.transform = 'translateY(-4px)'} onMouseOut={e => e.currentTarget.style.transform = 'translateY(0)'}>
            <div style={{
              width: '56px',
              height: '56px',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.75rem',
              backgroundColor: `var(--${card.color}-bg, rgba(212, 175, 55, 0.1))`,
              color: `var(--${card.color}, var(--primary))`,
            }}>
              {card.icon}
            </div>
            <div>
              <h3 style={{ fontSize: '2rem', fontWeight: '700', margin: 0, color: 'var(--text)' }}>
                {card.value}
              </h3>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem', fontWeight: '500', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                {card.label}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '2rem', marginTop: '2rem' }}>
        {/* Occupancy Chart */}
        <div className="card" style={{ padding: '1.5rem' }}>
          <h2 style={{ marginTop: 0, marginBottom: '1.5rem' }}>Occupancy Status</h2>
          <div style={{ height: '300px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={[
                    { name: 'Occupied', value: stats?.occupiedBeds || 0 },
                    { name: 'Vacant', value: stats?.vacantBeds || 0 }
                  ]}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                  label
                >
                  <Cell fill="var(--danger)" />
                  <Cell fill="var(--success)" />
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: 'var(--bg)', border: '1px solid var(--border)', borderRadius: '8px' }} 
                  itemStyle={{ color: 'var(--text)' }} 
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Financial Chart */}
        {stats?.financial && (
          <div className="card" style={{ padding: '1.5rem' }}>
            <h2 style={{ marginTop: 0, marginBottom: '1.5rem' }}>Current Month Revenue</h2>
            <div style={{ height: '300px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={[
                    { 
                      name: 'Revenue', 
                      Expected: stats.financial.expectedRevenue, 
                      Collected: stats.financial.receivedRevenue, 
                      Due: stats.financial.dueRevenue 
                    }
                  ]}
                  margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="name" stroke="var(--text)" />
                  <YAxis stroke="var(--text)" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'var(--bg)', border: '1px solid var(--border)', borderRadius: '8px' }} 
                    itemStyle={{ color: 'var(--text)' }} 
                  />
                  <Legend />
                  <Bar dataKey="Expected" fill="var(--primary)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Collected" fill="var(--success)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Due" fill="var(--danger)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      {stats?.financial && (
        <div className="stats-grid" style={{ marginTop: '1.5rem', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
          <div className="card" style={{ padding: '1.5rem', borderLeft: '4px solid var(--primary)' }}>
            <h4 style={{ margin: 0, color: 'var(--text-muted)' }}>{stats.financial.currentMonth} Expected</h4>
            <h2 style={{ margin: '0.5rem 0 0 0' }}>₹{stats.financial.expectedRevenue.toLocaleString()}</h2>
          </div>
          <div className="card" style={{ padding: '1.5rem', borderLeft: '4px solid var(--success)' }}>
            <h4 style={{ margin: 0, color: 'var(--text-muted)' }}>{stats.financial.currentMonth} Collected</h4>
            <h2 style={{ margin: '0.5rem 0 0 0', color: 'var(--success)' }}>₹{stats.financial.receivedRevenue.toLocaleString()}</h2>
          </div>
          <div className="card" style={{ padding: '1.5rem', borderLeft: '4px solid var(--danger)' }}>
            <h4 style={{ margin: 0, color: 'var(--text-muted)' }}>{stats.financial.currentMonth} Due</h4>
            <h2 style={{ margin: '0.5rem 0 0 0', color: 'var(--danger)' }}>₹{stats.financial.dueRevenue.toLocaleString()}</h2>
          </div>
        </div>
      )}
      
      {/* Historical Trends Chart */}
      {stats?.trends && (
        <div className="card" style={{ padding: '1.5rem', marginTop: '2rem' }}>
          <h2 style={{ marginTop: 0, marginBottom: '1.5rem' }}>Historical Trends (Admissions vs Exits)</h2>
          <div style={{ height: '300px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.trends} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" stroke="var(--text)" />
                <YAxis stroke="var(--text)" />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'var(--bg)', border: '1px solid var(--border)', borderRadius: '8px' }} 
                  itemStyle={{ color: 'var(--text)' }} 
                />
                <Legend />
                <Line type="monotone" dataKey="Admissions" stroke="var(--primary)" strokeWidth={2} />
                <Line type="monotone" dataKey="Exits" stroke="var(--danger)" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Recent Data Sections */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '2rem', marginTop: '2rem' }}>
        
        {/* Recent Admissions */}
        {stats?.recentAdmissions && (
          <div className="card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column' }}>
            <h2 style={{ marginTop: 0, marginBottom: '1rem' }}>Recent Admissions</h2>
            <div style={{ flex: 1, overflowY: 'auto' }}>
              <table className="table" style={{ margin: 0 }}>
                <thead><tr><th>Name</th><th>Date</th><th>Room</th></tr></thead>
                <tbody>
                  {stats.recentAdmissions.length === 0 ? <tr><td colSpan="3">No recent admissions.</td></tr> : 
                    stats.recentAdmissions.map(s => (
                      <tr key={s.id}>
                        <td>{s.name}</td>
                        <td style={{ color: 'var(--text-muted)' }}>{new Date(s.joiningDate).toLocaleDateString()}</td>
                        <td>{s.room?.roomNumber || '—'}</td>
                      </tr>
                    ))
                  }
                </tbody>
              </table>
            </div>
            <div style={{ marginTop: '1rem', textAlign: 'right' }}>
              <Link to="/students" className="btn btn-secondary btn-sm">View All Students →</Link>
            </div>
          </div>
        )}

        {/* Recent Payments */}
        {stats?.recentPayments && (
          <div className="card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column' }}>
            <h2 style={{ marginTop: 0, marginBottom: '1rem' }}>Recent Payments</h2>
            <div style={{ flex: 1, overflowY: 'auto' }}>
              <table className="table" style={{ margin: 0 }}>
                <thead><tr><th>Student</th><th>Amount</th><th>Date</th></tr></thead>
                <tbody>
                  {stats.recentPayments.length === 0 ? <tr><td colSpan="3">No recent payments.</td></tr> : 
                    stats.recentPayments.map(p => (
                      <tr key={p.id}>
                        <td>{p.monthlyFee?.studentName}</td>
                        <td style={{ color: 'var(--success)' }}>₹{p.amount.toLocaleString()}</td>
                        <td style={{ color: 'var(--text-muted)' }}>{new Date(p.paymentDate).toLocaleDateString()}</td>
                      </tr>
                    ))
                  }
                </tbody>
              </table>
            </div>
            <div style={{ marginTop: '1rem', textAlign: 'right' }}>
              <Link to="/reports" className="btn btn-secondary btn-sm">View Reports →</Link>
            </div>
          </div>
        )}

        {/* Recent Activity */}
        {stats?.recentActivity && (
          <div className="card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gridColumn: '1 / -1' }}>
            <h2 style={{ marginTop: 0, marginBottom: '1rem' }}>Recent Activity</h2>
            <div style={{ flex: 1, overflowY: 'auto' }}>
              <table className="table" style={{ margin: 0 }}>
                <thead><tr><th>Date</th><th>Student</th><th>Event</th><th>Description</th></tr></thead>
                <tbody>
                  {stats.recentActivity.length === 0 ? <tr><td colSpan="4">No activity recorded.</td></tr> : 
                    stats.recentActivity.map(a => (
                      <tr key={a.id}>
                        <td style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{new Date(a.timestamp).toLocaleString()}</td>
                        <td>{a.student?.name || '—'}</td>
                        <td><span className="badge badge-info">{a.eventType}</span></td>
                        <td>{a.description}</td>
                      </tr>
                    ))
                  }
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
      <div className="card" style={{ marginTop: '2rem' }}>
        <div className="card-header">
          <h2>Quick Actions</h2>
        </div>
        <div className="quick-actions" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', padding: '1.5rem' }}>
          {quickActions.map((action) => (
            <Link 
              key={action.to} 
              to={action.to} 
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.75rem',
                padding: '1.5rem',
                backgroundColor: 'var(--surface-light)',
                border: '1px solid var(--border)',
                borderRadius: '12px',
                color: 'var(--text)',
                textDecoration: 'none',
                transition: 'all 0.2s ease',
                fontWeight: '600'
              }}
              onMouseOver={e => {
                e.currentTarget.style.borderColor = 'var(--primary)';
                e.currentTarget.style.color = 'var(--primary)';
              }}
              onMouseOut={e => {
                e.currentTarget.style.borderColor = 'var(--border)';
                e.currentTarget.style.color = 'var(--text)';
              }}
            >
              <span style={{ fontSize: '2rem' }}>{action.icon}</span>
              <span>{action.label}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
