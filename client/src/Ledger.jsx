import { useEffect, useState } from 'react';
import { apiFetch } from './api';

export default function Ledger({ onBack }) {
  const [transactions, setTransactions] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    unitId: '',
    bloodGroup: '',
    transactionType: 'RECEIVED',
    quantity: 1,
    remarks: '',
    performedBy: 'Staff'
  });

  async function fetchTransactions() {
    try {
      const data = await apiFetch('/ledger');
      setTransactions(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Unable to load ledger records. Check backend connection.');
    }
  }

  useEffect(() => {
    fetchTransactions();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage('');
    setError('');

    try {
      await apiFetch('/ledger/add', {
        method: 'POST',
        body: JSON.stringify(form)
      });

      setMessage('Transaction recorded successfully!');

      setForm({
        unitId: '',
        bloodGroup: '',
        transactionType: 'RECEIVED',
        quantity: 1,
        remarks: '',
        performedBy: 'Staff'
      });

      await fetchTransactions();
    } catch (err) {
      setError(err.message || 'Transaction could not be recorded.');
    }
  }

  const inputStyle = {
    width: '100%',
    padding: '10px',
    marginTop: '6px',
    marginBottom: '16px',
    border: '1px solid #ddd',
    borderRadius: '8px'
  };

  return (
    <div style={{ background: '#f7f8fa', minHeight: '100vh', padding: '30px', color: '#333' }}>
      <button className="btn btn-secondary mb-3" onClick={onBack}>
        ← Back to Dashboard
      </button>

      <h1 style={{ color: '#9b1c31' }}>Unit Ledger</h1>
      <p>Track blood unit movements and maintain transaction history.</p>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-danger">{error}</div>}

      <div className="card shadow-sm p-4 mb-4" style={{ maxWidth: '850px' }}>
        <h4 className="mb-3">Record Transaction</h4>

        <form onSubmit={handleSubmit}>
          <label>Blood Unit ID</label>
          <input
            required
            style={inputStyle}
            placeholder="Enter existing unit ID (e.g. BU-...)"
            value={form.unitId}
            onChange={e => setForm({ ...form, unitId: e.target.value })}
          />

          <label>Blood Group</label>
          <select
            required
            style={inputStyle}
            value={form.bloodGroup}
            onChange={e => setForm({ ...form, bloodGroup: e.target.value })}
          >
            <option value="">Select blood group</option>
            {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(group => (
              <option key={group} value={group}>{group}</option>
            ))}
          </select>

          <label>Transaction Type</label>
          <select
            style={inputStyle}
            value={form.transactionType}
            onChange={e => setForm({ ...form, transactionType: e.target.value })}
          >
            <option value="RECEIVED">Received</option>
            <option value="ISSUED">Issued</option>
            <option value="DISCARDED">Discarded</option>
            <option value="QUARANTINED">Quarantined</option>
          </select>

          <label>Quantity (Units)</label>
          <input
            type="number"
            min="1"
            required
            style={inputStyle}
            value={form.quantity}
            onChange={e => setForm({ ...form, quantity: Number(e.target.value) })}
          />

          <label>Performed By</label>
          <input
            style={inputStyle}
            value={form.performedBy}
            onChange={e => setForm({ ...form, performedBy: e.target.value })}
          />

          <label>Remarks</label>
          <textarea
            style={{ ...inputStyle, minHeight: '80px' }}
            placeholder="Transaction details..."
            value={form.remarks}
            onChange={e => setForm({ ...form, remarks: e.target.value })}
          />

          <button type="submit" className="btn btn-danger">
            Save Transaction
          </button>
        </form>
      </div>

      <div className="card shadow-sm p-4">
        <h4>Transaction History ({transactions.length})</h4>

        {transactions.length === 0 ? (
          <p>No transactions recorded yet.</p>
        ) : (
          <div className="table-responsive">
            <table className="table table-striped table-hover align-middle">
              <thead>
                <tr>
                  <th>Transaction ID</th>
                  <th>Unit ID</th>
                  <th>Blood Group</th>
                  <th>Type</th>
                  <th>Quantity</th>
                  <th>Performed By</th>
                  <th>Date</th>
                  <th>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map(t => (
                  <tr key={t._id}>
                    <td>{t.transactionId}</td>
                    <td>{t.unitId}</td>
                    <td><strong>{t.bloodGroup}</strong></td>
                    <td>{t.transactionType}</td>
                    <td>{t.quantity}</td>
                    <td>{t.performedBy}</td>
                    <td>{t.createdAt ? new Date(t.createdAt).toLocaleString() : '-'}</td>
                    <td>{t.remarks || '-'}</td>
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
