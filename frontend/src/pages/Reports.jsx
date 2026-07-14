import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export default function Reports() {
  const [financialData, setFinancialData] = useState([]);
  const [occupancyData, setOccupancyData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [year, setYear] = useState(new Date().getFullYear());

  useEffect(() => {
    fetchReports();
  }, [year]);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const [finRes, occRes] = await Promise.all([
        api.get(`/reports/financial?year=${year}`),
        api.get('/reports/occupancy')
      ]);
      setFinancialData(finRes);
      setOccupancyData(occRes);
    } catch (err) {
      toast.error('Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  const currentMonthName = new Date().toLocaleString('default', { month: 'long' });
  const currentMonthData = financialData.find(
    (d) => d.month.toLowerCase() === currentMonthName.toLowerCase()
  ) || { expected: 0, received: 0, due: 0 };

  return (
    <div className="animate-in">
      <div className="page-header">
        <div>
          <h1>Reports</h1>
          <p className="page-header-subtitle">Analytics and financial reporting.</p>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
            <div className="card">
              <h3>Occupancy Overview</h3>
              <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Total Rooms</span> <strong>{occupancyData?.totalRooms}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Total Beds</span> <strong>{occupancyData?.totalBeds}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--success)' }}>
                  <span>Occupied Beds</span> <strong>{occupancyData?.occupiedBeds}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--danger)' }}>
                  <span>Vacant Beds</span> <strong>{occupancyData?.vacantBeds}</strong>
                </div>
                <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between' }}>
                  <span>Occupancy Rate</span> <strong style={{ fontSize: '1.2rem' }}>{occupancyData?.occupancyRate}%</strong>
                </div>
              </div>
            </div>

            <div className="card">
              <h3>Month to Date Financials</h3>
              <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Expected Revenue</span> 
                  <strong>₹{currentMonthData.expected.toLocaleString()}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--success)' }}>
                  <span>Received Revenue</span> 
                  <strong>₹{currentMonthData.received.toLocaleString()}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--danger)' }}>
                  <span>Outstanding Dues</span> 
                  <strong>₹{currentMonthData.due.toLocaleString()}</strong>
                </div>
              </div>
            </div>
          </div>

          <div className="card" style={{ marginBottom: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
              <h3>Monthly Financial Report</h3>
              <select className="form-control" value={year} onChange={(e) => setYear(e.target.value)} style={{ width: '150px' }}>
                {[2023, 2024, 2025, 2026, 2027].map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            
            <div style={{ width: '100%', height: 400 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={financialData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip formatter={(value) => `₹${value.toLocaleString()}`} />
                  <Legend />
                  <Bar dataKey="expected" name="Expected" fill="#8884d8" />
                  <Bar dataKey="received" name="Received" fill="#82ca9d" />
                  <Bar dataKey="due" name="Due" fill="#ff7c7c" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
