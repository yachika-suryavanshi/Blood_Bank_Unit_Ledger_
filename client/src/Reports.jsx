import { useEffect, useState } from 'react';
import { apiFetch } from './api';

export default function Reports({ onBack }) {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadReports() {
    setLoading(true);
    setError('');

    try {
      const data = await apiFetch('/reports/summary');
      setSummary(data);
    } catch (err) {
      setError(err.message || 'Unable to load reports.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReports();
  }, []);

  const counts = summary?.counts || {
    registeredDonors: 0,
    totalUnits: 0,
    availableUnits: 0,
    pendingRequests: 0,
    quarantinedUnits: 0,
    issuedUnits: 0,
    discardedUnits: 0,
    fulfilledRequests: 0,
    totalRequests: 0,
    totalTransactions: 0,
  };
  const stockByGroup = summary?.stockByGroup || [];
  const transactionSummary = summary?.transactionSummary || [];

  const cardStyle = {
    background: '#fff',
    borderRadius: '12px',
    padding: '22px',
    boxShadow: '0 2px 10px rgba(0,0,0,0.07)',
    borderLeft: '5px solid #9b1c31'
  };

  const stats = [
    { title: 'Registered Donors', count: counts.registeredDonors, icon: '👥' },
    { title: 'Total Blood Units', count: counts.totalUnits, icon: '🩸' },
    { title: 'Available Units', count: counts.availableUnits, icon: '✅' },
    { title: 'Pending Requests', count: counts.pendingRequests, icon: '📋' },
    { title: 'Quarantined Units', count: counts.quarantinedUnits, icon: '⚠️' },
    { title: 'Issued Units', count: counts.issuedUnits, icon: '🏥' },
    { title: 'Discarded Units', count: counts.discardedUnits, icon: '🗑️' },
    { title: 'Fulfilled Requests', count: counts.fulfilledRequests, icon: '✔️' }
  ];

  return (
    <div className="container-fluid py-4 px-4" style={{ background: '#f7f8fa', minHeight: '100vh' }}>
      <button className="btn btn-secondary mb-3" onClick={onBack}>
        ← Back to Dashboard
      </button>

      <div className="d-flex justify-content-between align-items-center flex-wrap mb-4">
        <div>
          <h1 style={{ color: '#9b1c31' }}>Reports & Analytics</h1>
          <p className="text-muted">Blood bank statistics based on database records</p>
        </div>

        <button className="btn btn-outline-danger" onClick={loadReports}>
          ↻ Refresh Reports
        </button>
      </div>

      {loading && (
        <div className="alert alert-info">Loading report data...</div>
      )}

      {error && (
        <div className="alert alert-danger">{error}</div>
      )}

      {!loading && !error && (
        <>
          <div className="row g-3 mb-4">
            {stats.map((item, index) => (
              <div className="col-12 col-sm-6 col-lg-3" key={index}>
                <div style={cardStyle}>
                  <div className="d-flex justify-content-between align-items-center">
                    <div>
                      <p className="text-muted mb-2">{item.title}</p>
                      <h2 className="mb-0">{item.count}</h2>
                    </div>
                    <span style={{ fontSize: '30px' }}>{item.icon}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="card shadow-sm p-3 mb-4">
            <h4 style={{ color: '#9b1c31' }}>Blood Group Stock Report</h4>

            <div className="table-responsive">
              <table className="table table-striped table-hover align-middle">
                <thead>
                  <tr>
                    <th>Blood Group</th>
                    <th>Total Units</th>
                    <th>Available Units</th>
                    <th>Stock Status</th>
                  </tr>
                </thead>
                <tbody>
                  {stockByGroup.map(item => (
                    <tr key={item.group}>
                      <td><strong>{item.group}</strong></td>
                      <td>{item.total}</td>
                      <td>{item.available}</td>
                      <td>
                        <span className={`badge ${item.available === 0 ? 'bg-danger' : item.available < 5 ? 'bg-warning text-dark' : 'bg-success'}`}>
                          {item.stockStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card shadow-sm p-3 mb-4">
            <h4 style={{ color: '#9b1c31' }}>Transaction Summary</h4>

            <div className="table-responsive">
              <table className="table table-bordered align-middle">
                <thead>
                  <tr>
                    <th>Transaction Type</th>
                    <th>Total Transactions</th>
                  </tr>
                </thead>
                <tbody>
                  {transactionSummary.map(item => (
                    <tr key={item.type}>
                      <td>{item.type}</td>
                      <td>{item.count}</td>
                    </tr>
                  ))}
                  <tr className="table-danger">
                    <th>Total Transactions</th>
                    <th>{counts.totalTransactions}</th>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="card shadow-sm p-3">
            <h4 style={{ color: '#9b1c31' }}>Report Information</h4>
            <p className="mb-1">Registered donors: {counts.registeredDonors}</p>
            <p className="mb-1">Blood inventory records: {counts.totalUnits}</p>
            <p className="mb-1">Blood requests: {counts.totalRequests}</p>
            <p className="mb-1">Ledger records: {counts.totalTransactions}</p>
            <p className="text-muted mt-2 mb-0">
              These figures are fetched from the connected backend. Click Refresh Reports to reload the latest records.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
