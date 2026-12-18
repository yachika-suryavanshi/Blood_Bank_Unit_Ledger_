import { useEffect, useState } from 'react';
import { apiFetch } from './api';

export default function Requests({ onBack, backLabel = '← Back to Dashboard', canManageStatus = true }) {
  const [requests, setRequests] = useState([]);
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [prioritizeMode, setPrioritizeMode] = useState(false);

  const [form, setForm] = useState({
    patientName: '',
    patientAge: '',
    patientGender: '',
    contactNumber: '',
    hospitalName: '',
    bloodGroup: '',
    unitsRequired: 1,
    urgency: 'Medium',
    notes: ''
  });

  async function fetchRequests(usePriority = prioritizeMode) {
    try {
      const endpoint = usePriority ? '/requests/prioritized' : '/requests';
      const data = await apiFetch(endpoint);
      setRequests(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Unable to load recipients. Check your backend.');
    }
  }

  useEffect(() => {
    fetchRequests(prioritizeMode);
  }, [prioritizeMode]);

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage('');
    setError('');

    try {
      await apiFetch('/requests/create', {
        method: 'POST',
        body: JSON.stringify(form)
      });

      setMessage('Recipient registered successfully!');

      setForm({
        patientName: '',
        patientAge: '',
        patientGender: '',
        contactNumber: '',
        hospitalName: '',
        bloodGroup: '',
        unitsRequired: 1,
        urgency: 'Medium',
        notes: ''
      });

      await fetchRequests(prioritizeMode);
    } catch (err) {
      setError(err.message || 'Failed to register recipient.');
    }
  }

  async function updateStatus(id, status) {
    setMessage('');
    setError('');
    try {
      const data = await apiFetch(`/requests/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });

      setMessage(data.message || 'Request status updated successfully.');
      await fetchRequests(prioritizeMode);
    } catch (err) {
      setError(err.message || 'Could not update request status.');
    }
  }

  const filteredRequests = requests.filter(r =>
    (r.patientName || '').toLowerCase().includes(search.toLowerCase()) ||
    (r.hospitalName || '').toLowerCase().includes(search.toLowerCase()) ||
    (r.bloodGroup || '').toLowerCase().includes(search.toLowerCase())
  );

  const inputStyle = {
    width: '100%',
    padding: '11px',
    border: '1px solid #ddd',
    backgroundColor: '#ffffff',
    color: '#333333',
    borderRadius: '8px',
    marginTop: '6px',
    marginBottom: '16px',
    outline: 'none',
    boxSizing: 'border-box'
  };

  const buttonStyle = {
    background: '#9b1c31',
    color: 'white',
    padding: '12px 22px',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer'
  };

  return (
    <div style={{
      padding: '30px',
      color: '#333',
      minHeight: '100vh',
      background: '#f7f8fa'
    }}>

      <button onClick={onBack} style={{ marginBottom: '20px', cursor: 'pointer' }}>
        {backLabel}
      </button>

      <h1 style={{ color: '#9b1c31' }}>Recipient Management</h1>
      <p>Register patients and manage their blood requirements.</p>

      {message && (
        <div className="alert alert-success" style={{ maxWidth: '850px' }}>
          {message}
        </div>
      )}

      {error && (
        <div className="alert alert-danger" style={{ maxWidth: '850px' }}>
          {error}
        </div>
      )}

      <div style={{
        background: 'white',
        padding: '25px',
        borderRadius: '12px',
        maxWidth: '850px',
        marginBottom: '30px'
      }}>
        <h3>Register New Recipient</h3>

        <form onSubmit={handleSubmit}>
          <label>Patient Name</label>
          <input
            required
            style={{ ...inputStyle, backgroundColor: '#ffffff', color: '#000000' }}
            value={form.patientName}
            onChange={e => setForm({ ...form, patientName: e.target.value })}
            placeholder="Enter patient name"
          />

          <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap' }}>
            <div style={{ flex: '1', minWidth: '180px' }}>
              <label>Age</label>
              <input
                type="number"
                min="1"
                max="120"
                required
                style={{ ...inputStyle, backgroundColor: '#ffffff', color: '#000000' }}
                value={form.patientAge}
                onChange={e => setForm({ ...form, patientAge: e.target.value })}
                placeholder="Enter age"
              />
            </div>

            <div style={{ flex: '1', minWidth: '180px' }}>
              <label>Gender</label>
              <select
                required
                style={{ ...inputStyle, backgroundColor: '#ffffff', color: '#000000' }}
                value={form.patientGender}
                onChange={e => setForm({ ...form, patientGender: e.target.value })}
              >
                <option value="">Select gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <label>Contact Number</label>
          <input
            type="tel"
            required
            pattern="[0-9]{10}"
            maxLength="10"
            style={{ ...inputStyle, backgroundColor: '#ffffff', color: '#000000' }}
            value={form.contactNumber}
            onChange={e => setForm({ ...form, contactNumber: e.target.value })}
            placeholder="Enter 10-digit mobile number"
          />

          <label>Hospital Name</label>
          <input
            required
            style={{ ...inputStyle, backgroundColor: '#ffffff', color: '#000000' }}
            value={form.hospitalName}
            onChange={e => setForm({ ...form, hospitalName: e.target.value })}
            placeholder="Enter hospital name"
          />

          <label>Blood Group</label>
          <select
            required
            style={{ ...inputStyle, backgroundColor: '#ffffff', color: '#000000' }}
            value={form.bloodGroup}
            onChange={e => setForm({ ...form, bloodGroup: e.target.value })}
          >
            <option value="">Select blood group</option>
            {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(group => (
              <option key={group} value={group}>{group}</option>
            ))}
          </select>

          <label>Units Required</label>
          <input
            type="number"
            min="1"
            required
            style={{ ...inputStyle, backgroundColor: '#ffffff', color: '#000000' }}
            value={form.unitsRequired}
            onChange={e => setForm({ ...form, unitsRequired: Number(e.target.value) })}
          />

          <label>Urgency</label>
          <select
            style={{ ...inputStyle, backgroundColor: '#ffffff', color: '#000000' }}
            value={form.urgency}
            onChange={e => setForm({ ...form, urgency: e.target.value })}
          >
            <option>Critical</option>
            <option>High</option>
            <option>Medium</option>
            <option>Low</option>
          </select>

          <label>Additional Notes</label>
          <textarea
            style={{ ...inputStyle, minHeight: '80px', backgroundColor: '#ffffff', color: '#000000' }}
            value={form.notes}
            onChange={e => setForm({ ...form, notes: e.target.value })}
            placeholder="Additional information..."
          />

          <button type="submit" style={buttonStyle}>
            Register Recipient
          </button>
        </form>
      </div>

      <div style={{
        background: 'white',
        padding: '25px',
        borderRadius: '12px'
      }}>
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
          <h3 className="mb-0">Recipient Records ({requests.length})</h3>
          {canManageStatus && (
            <button
              type="button"
              className={`btn btn-sm ${prioritizeMode ? 'btn-danger' : 'btn-outline-danger'}`}
              onClick={() => setPrioritizeMode((prev) => !prev)}
            >
              {prioritizeMode ? 'Showing Priority Queue (Pending Only)' : 'Sort Pending by Priority Queue'}
            </button>
          )}
        </div>

        <input
          style={{ ...inputStyle, maxWidth: '400px' }}
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search patient, hospital or blood group..."
        />

        {filteredRequests.length === 0 ? (
          <p>No recipient records found.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{
              width: '100%',
              borderCollapse: 'collapse',
              minWidth: '950px'
            }}>
              <thead>
                <tr style={{ background: '#f2f2f2' }}>
                  {[
                    'Patient',
                    'Age',
                    'Gender',
                    'Contact',
                    'Hospital',
                    'Blood Group',
                    'Units',
                    'Urgency',
                    'Status',
                    'Allocated Units',
                    ...(canManageStatus ? ['Action'] : [])
                  ].map(h => (
                    <th key={h} style={{ padding: '12px', textAlign: 'left' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {filteredRequests.map(r => (
                  <tr key={r._id} style={{ borderBottom: '1px solid #eee' }}>
                    <td style={{ padding: '12px' }}>{r.patientName}</td>
                    <td style={{ padding: '12px' }}>{r.patientAge || '-'}</td>
                    <td style={{ padding: '12px' }}>{r.patientGender || '-'}</td>
                    <td style={{ padding: '12px' }}>{r.contactNumber || '-'}</td>
                    <td style={{ padding: '12px' }}>{r.hospitalName}</td>
                    <td style={{ padding: '12px' }}>{r.bloodGroup}</td>
                    <td style={{ padding: '12px' }}>{r.unitsRequired}</td>
                    <td style={{ padding: '12px' }}>{r.urgency}</td>
                    <td style={{ padding: '12px' }}>{r.status}</td>
                    <td style={{ padding: '12px' }}>
                      {Array.isArray(r.fulfilledUnitIds) && r.fulfilledUnitIds.length > 0
                        ? r.fulfilledUnitIds.join(', ')
                        : '-'}
                    </td>
                    {canManageStatus && (
                      <td style={{ padding: '12px' }}>
                        {r.status === 'Pending' && (
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              onClick={() => updateStatus(r._id, 'Fulfilled')}
                              style={{
                                background: '#16803c',
                                color: 'white',
                                border: 'none',
                                padding: '8px 12px',
                                borderRadius: '6px',
                                cursor: 'pointer'
                              }}
                            >
                              Fulfill
                            </button>
                            <button
                              onClick={() => updateStatus(r._id, 'Cancelled')}
                              style={{
                                background: '#dc3545',
                                color: 'white',
                                border: 'none',
                                padding: '8px 12px',
                                borderRadius: '6px',
                                cursor: 'pointer'
                              }}
                            >
                              Cancel
                            </button>
                          </div>
                        )}
                      </td>
                    )}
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
