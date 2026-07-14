import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import LoadingSpinner from './LoadingSpinner';

export default function PaymentHistory({ studentId }) {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchPayments();
  }, [studentId]);

  const fetchPayments = async () => {
    try {
      const res = await api.get(`/payments?studentId=${studentId}`);
      setPayments(res);
    } catch (err) {
      toast.error('Failed to load payment history');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadReceipt = async (paymentId, receiptNumber) => {
    try {
      await api.download(`/payments/${paymentId}/receipt`, `Receipt_${receiptNumber}.pdf`);
    } catch (error) {
      toast.error('Failed to download receipt PDF');
    }
  };

  const filtered = payments.filter(p => p.receiptNumber.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="card" style={{ marginTop: '2rem' }}>
      <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ margin: 0 }}>Payment History & Receipts</h3>
        <input 
          type="text" 
          className="form-control" 
          placeholder="Search receipt number..." 
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ width: '250px' }}
        />
      </div>
      <div className="card-body">
        {loading ? (
          <LoadingSpinner text="Loading payments..." />
        ) : filtered.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No payments found.</p>
        ) : (
          <div className="table-container">
            <table className="table" style={{ fontSize: '0.9rem' }}>
              <thead>
                <tr>
                  <th>Receipt Number</th>
                  <th>Fee Month</th>
                  <th>Payment Date</th>
                  <th>Amount</th>
                  <th>Mode</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => (
                  <tr key={p.id}>
                    <td>{p.receiptNumber}</td>
                    <td>{p.monthlyFee.month} {p.monthlyFee.year}</td>
                    <td>{new Date(p.paymentDate).toLocaleDateString()}</td>
                    <td style={{ fontWeight: 'bold' }}>₹{p.amount.toLocaleString()}</td>
                    <td>{p.paymentMode}</td>
                    <td>
                      <button 
                        className="btn btn-sm btn-secondary" 
                        onClick={() => handleDownloadReceipt(p.id, p.receiptNumber)}
                      >
                        Download PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
