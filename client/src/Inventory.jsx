import React, { useEffect, useState } from 'react';
import { apiFetch } from './api';

function Inventory({ onBack, readOnly = false }) {
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [statusChanges, setStatusChanges] = useState({});

  const initialForm = {
    bloodGroup: '',
    component: '',
    collectionDate: '',
    expiryDate: '',
    screeningStatus: 'Pending',
    notes: '',
  };

  const [form, setForm] = useState(initialForm);

  const fetchUnits = async () => {
    try {
      const data = await apiFetch('/inventory');
      setUnits(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Unable to load inventory. Check your backend server.');
    }
  };

  useEffect(() => {
    fetchUnits();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleStatusChange = (unitId, newStatus) => {
    setStatusChanges((prev) => ({
      ...prev,
      [unitId]: newStatus,
    }));
  };

  const updateStatus = async (unit) => {
    const newStatus = statusChanges[unit._id] || unit.status;

    if (newStatus === unit.status) {
      setMessage('This unit already has that status.');
      setError('');
      return;
    }

    setUpdatingId(unit._id);
    setMessage('');
    setError('');

    try {
      await apiFetch(`/inventory/${unit._id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });

      setMessage(`Blood unit ${unit.unitId} status updated to ${newStatus} (and recorded in Ledger).`);

      setStatusChanges((prev) => {
        const updated = { ...prev };
        delete updated[unit._id];
        return updated;
      });

      await fetchUnits();
    } catch (err) {
      setError(err.message || 'Failed to update blood unit status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');

    if (form.collectionDate && form.expiryDate && form.expiryDate <= form.collectionDate) {
      setError('Expiry date must be later than collection date.');
      return;
    }

    setLoading(true);

    try {
      const payload = {
        ...form,
        status: form.screeningStatus === 'Passed' ? 'Available' : 'Quarantined',
      };

      const response = await apiFetch('/inventory/add', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      setMessage(response.message || 'Blood unit saved successfully!');
      setForm({ ...initialForm });
      await fetchUnits();
    } catch (err) {
      setError(err.message || 'Failed to add blood unit.');
    } finally {
      setLoading(false);
    }
  };

  const isExpired = (expiryDate) => {
    if (!expiryDate) return false;
    const today = new Date().toISOString().slice(0, 10);
    return expiryDate.slice(0, 10) < today;
  };

  return (
    <div className="container py-4">
      <div className="card shadow p-4">
        <button
          type="button"
          className="btn btn-secondary mb-3"
          style={{ width: 'fit-content' }}
          onClick={onBack}
        >
          ← Back to Dashboard
        </button>

        <h2 className="mb-3">🩸 Blood Inventory Management</h2>

        {message && <div className="alert alert-success">{message}</div>}
        {error && <div className="alert alert-danger">{error}</div>}

        {readOnly ? (
          <div className="alert alert-info">
            Doctor View (Read-Only): Check available blood units and screening status.
          </div>
        ) : (
          <>
            <form onSubmit={handleSubmit}>
              <div className="row">
                <div className="col-md-6 mb-3">
                  <label className="form-label">Blood Group</label>
                  <select
                    name="bloodGroup"
                    className="form-select"
                    value={form.bloodGroup}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select Blood Group</option>
                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((group) => (
                      <option key={group} value={group}>{group}</option>
                    ))}
                  </select>
                </div>

                <div className="col-md-6 mb-3">
                  <label className="form-label">Blood Component</label>
                  <select
                    name="component"
                    className="form-select"
                    value={form.component}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select Component</option>
                    {['Whole Blood', 'Red Blood Cells', 'Platelets', 'Plasma'].map((component) => (
                      <option key={component} value={component}>{component}</option>
                    ))}
                  </select>
                </div>

                <div className="col-md-6 mb-3">
                  <label className="form-label">Collection Date</label>
                  <input
                    type="date"
                    name="collectionDate"
                    className="form-control"
                    value={form.collectionDate}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="col-md-6 mb-3">
                  <label className="form-label">Expiry Date</label>
                  <input
                    type="date"
                    name="expiryDate"
                    className="form-control"
                    value={form.expiryDate}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="col-md-6 mb-3">
                  <label className="form-label">Screening Status</label>
                  <select
                    name="screeningStatus"
                    className="form-select"
                    value={form.screeningStatus}
                    onChange={handleChange}
                    required
                  >
                    <option value="Pending">Pending</option>
                    <option value="Passed">Passed</option>
                    <option value="Failed">Failed</option>
                  </select>
                </div>

                <div className="col-md-6 mb-3">
                  <label className="form-label">Notes</label>
                  <input
                    type="text"
                    name="notes"
                    className="form-control"
                    value={form.notes}
                    onChange={handleChange}
                    placeholder="Optional notes"
                  />
                </div>
              </div>

              <button className="btn btn-danger" type="submit" disabled={loading}>
                {loading ? 'Saving...' : 'Add Blood Unit'}
              </button>
            </form>

            <hr className="my-4" />
          </>
        )}

        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
          <h4>Registered Blood Units</h4>
          <button className="btn btn-outline-secondary" type="button" onClick={fetchUnits}>
            ↻ Refresh Inventory
          </button>
        </div>

        <div className="table-responsive mt-3">
          <table className="table table-striped table-hover align-middle">
            <thead className="table-dark">
              <tr>
                <th>Unit ID</th>
                <th>Blood Group</th>
                <th>Component</th>
                <th>Collection Date</th>
                <th>Expiry Date</th>
                <th>Screening</th>
                <th>Status</th>
                {!readOnly && <th>Update Status</th>}
              </tr>
            </thead>

            <tbody>
              {units.length === 0 ? (
                <tr>
                  <td colSpan={readOnly ? '7' : '8'} className="text-center">
                    No blood units registered yet.
                  </td>
                </tr>
              ) : (
                units.map((unit) => (
                  <tr key={unit._id}>
                    <td>{unit.unitId}</td>
                    <td>{unit.bloodGroup}</td>
                    <td>{unit.component}</td>
                    <td>{unit.collectionDate?.slice(0, 10)}</td>
                    <td>
                      {unit.expiryDate?.slice(0, 10)}{' '}
                      {isExpired(unit.expiryDate) && (
                        <span className="badge bg-danger ms-1">Expired</span>
                      )}
                    </td>
                    <td>{unit.screeningStatus}</td>
                    <td>
                      <span className="badge bg-secondary">{unit.status}</span>
                    </td>
                    {!readOnly && (
                      <td>
                        <div className="d-flex flex-column gap-2" style={{ minWidth: '145px' }}>
                          <select
                            className="form-select form-select-sm"
                            value={statusChanges[unit._id] || unit.status}
                            onChange={(e) => handleStatusChange(unit._id, e.target.value)}
                          >
                            <option value="Available">Available</option>
                            <option value="Reserved">Reserved</option>
                            <option value="Issued">Issued</option>
                            <option value="Quarantined">Quarantined</option>
                            <option value="Discarded">Discarded</option>
                          </select>

                          <button
                            type="button"
                            className="btn btn-sm btn-primary"
                            onClick={() => updateStatus(unit)}
                            disabled={updatingId === unit._id}
                          >
                            {updatingId === unit._id ? 'Updating...' : 'Save Status'}
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <p className="text-muted small mt-2">
          Lifecycle rules enforced: only Passed, non-expired units can be marked Available or Issued; status changes are logged automatically in Unit Ledger.
        </p>
      </div>
    </div>
  );
}

export default Inventory;
