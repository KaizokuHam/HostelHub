import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import LoadingSpinner from './LoadingSpinner';

export default function PaymentModal({ feeRecord, onClose, onSuccess }) {
  const [amount, setAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [remarks, setRemarks] = useState('');
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchPayments();
  }, [feeRecord.id]);

  const fetchPayments = async () => {
    try {
      const res = await api.get(`/payments?monthlyFeeId=${feeRecord.id}`);
      setPayments(res);
    } catch (err) {
      toast.error('Failed to load payment history');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (shouldPrint) => {
    const parsedAmt = parseFloat(amount);
    if (isNaN(parsedAmt) || parsedAmt <= 0) return toast.error('Enter a valid amount');
    if (parsedAmt > feeRecord.dueAmount) return toast.error('Amount cannot exceed due amount');

    setSaving(true);
    try {
      const res = await api.post('/payments', {
        monthlyFeeId: feeRecord.id,
        amount: parsedAmt,
        paymentMode,
        remarks,
      });
      toast.success('Payment recorded successfully');
      if (shouldPrint) {
        await handleDownloadReceipt(res.payment.id, res.payment.receiptNumber);
      }
      onSuccess(); // Refresh parent
    } catch (err) {
      toast.error(err.error || 'Failed to record payment');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    handleSave(false);
  };

  const handleDownloadReceipt = async (paymentId, receiptNumber) => {
    try {
      await api.download(`/payments/${paymentId}/receipt`, `Receipt_${receiptNumber}.pdf`);
    } catch (error) {
      toast.error('Failed to download receipt PDF');
    }
  };

  return (
    <div className="modal-overlay" style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex',
      justifyContent: 'center', alignItems: 'center', zIndex: 1000
    }}>
      <div className="card" style={{ width: '100%', maxWidth: '600px', maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 style={{ margin: 0 }}>Record Payment</h2>
          <button className="btn btn-ghost" onClick={onClose}>❌</button>
        </div>

        <div style={{ backgroundColor: 'var(--surface-hover)', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem' }}>
          <strong>Student:</strong> {feeRecord.studentName} (#{feeRecord.studentSerialNumber}) <br />
          <strong>Month:</strong> {feeRecord.month} {feeRecord.year} <br />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem', fontSize: '1.1rem' }}>
            <span>Total: <strong>₹{feeRecord.totalAmount}</strong></span>
            <span style={{ color: 'var(--success)' }}>Paid: <strong>₹{feeRecord.paymentReceived}</strong></span>
            <span style={{ color: 'var(--danger)' }}>Due: <strong>₹{feeRecord.dueAmount}</strong></span>
          </div>
        </div>

        {feeRecord.dueAmount > 0 ? (
          <form onSubmit={handleSubmit} style={{ marginBottom: '2rem' }}>
            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Payment Amount (₹)</label>
              <input
                type="number"
                className="form-control"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                max={feeRecord.dueAmount}
                step="0.01"
                required
              />
              <small style={{ color: 'var(--text-muted)' }}>Maximum allowed: ₹{feeRecord.dueAmount}</small>
            </div>
            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Payment Mode</label>
              <select className="form-control" value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)}>
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cheque">Cheque</option>
              </select>
            </div>
            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Remarks (Optional)</label>
              <input
                type="text"
                className="form-control"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-secondary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Payment'}
              </button>
              <button type="button" className="btn btn-primary" onClick={() => handleSave(true)} disabled={saving}>
                {saving ? 'Saving...' : 'Save & Print Receipt'}
              </button>
            </div>
          </form>
        ) : (
          <div className="alert alert-success" style={{ marginBottom: '2rem', padding: '1rem', borderRadius: '8px', backgroundColor: 'var(--success-bg)', color: 'var(--success)' }}>
            <strong>All dues are cleared for this month.</strong> No further payments can be recorded.
          </div>
        )}

        <hr style={{ margin: '2rem 0', borderColor: 'var(--border)' }} />

        <h3 style={{ marginBottom: '1rem' }}>Previous Payments</h3>
        {loading ? (
          <LoadingSpinner text="Loading history..." />
        ) : payments.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No payments recorded for this month.</p>
        ) : (
          <table className="table" style={{ fontSize: '0.9rem' }}>
            <thead>
              <tr>
                <th>Receipt</th>
                <th>Date</th>
                <th>Mode</th>
                <th>Amount</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {payments.map(p => (
                <tr key={p.id}>
                  <td>{p.receiptNumber}</td>
                  <td>{new Date(p.paymentDate).toLocaleDateString()}</td>
                  <td>{p.paymentMode}</td>
                  <td style={{ fontWeight: 'bold' }}>₹{p.amount.toLocaleString()}</td>
                  <td>
                    <button 
                      className="btn btn-sm btn-secondary" 
                      onClick={() => handleDownloadReceipt(p.id, p.receiptNumber)}
                      title="Download PDF"
                    >
                      PDF
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
