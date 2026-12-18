import { useEffect, useState } from 'react';
import Login from './Login';
import Donor from './Donor';
import Inventory from './Inventory';
import Requests from './Requests';
import Ledger from './Ledger';
import Reports from './Reports';
import { apiFetch, clearAuthSession, getAuthToken, getStoredUser } from './api';
import './App.css';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const ROLE_PERMISSIONS = {
  Admin: ['dashboard', 'donor', 'inventory', 'requests', 'ledger', 'reports', 'settings'],
  Staff: ['dashboard', 'donor', 'inventory', 'requests', 'ledger', 'reports'],
  Doctor: ['dashboard', 'inventory', 'requests', 'reports'],
};

function Dashboard({ user, onLogout, onNavigate }) {
  const role = user.role;
  const [counts, setCounts] = useState({
    totalUnits: 0,
    availableUnits: 0,
    pendingRequests: 0,
    registeredDonors: 0,
  });
  const [inventory, setInventory] = useState(
    BLOOD_GROUPS.map((group) => ({ group, available: 0, stockStatus: 'Out of Stock' }))
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const data = await apiFetch('/reports/summary');
        if (!active) return;

        setCounts({
          totalUnits: data.counts?.totalUnits ?? 0,
          availableUnits: data.counts?.availableUnits ?? 0,
          pendingRequests: data.counts?.pendingRequests ?? 0,
          registeredDonors: data.counts?.registeredDonors ?? 0,
        });

        if (Array.isArray(data.stockByGroup)) {
          setInventory(data.stockByGroup);
        }
      } catch {
        // Keep zero defaults if backend is temporarily unreachable
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const stats = [
    { title: 'Total Blood Units', count: loading ? '...' : counts.totalUnits, icon: '🩸' },
    { title: 'Available Units', count: loading ? '...' : counts.availableUnits, icon: '✅' },
    { title: 'Pending Requests', count: loading ? '...' : counts.pendingRequests, icon: '📋' },
    { title: 'Registered Donors', count: loading ? '...' : counts.registeredDonors, icon: '👥' },
  ];

  const allowedPages = ROLE_PERMISSIONS[role] || ['dashboard'];
  const menu = [
    { id: 'dashboard', label: '🏠 Dashboard' },
    { id: 'donor', label: '👥 Donor Management' },
    { id: 'inventory', label: '🧪 Blood Inventory' },
    { id: 'requests', label: '📋 Blood Requests' },
    { id: 'ledger', label: '📒 Unit Ledger' },
    { id: 'reports', label: '📊 Reports' },
    { id: 'settings', label: '⚙️ Settings' },
  ].filter((item) => allowedPages.includes(item.id));

  return (
    <div className="app-container">
      <aside className="sidebar">
        <h3>🩸 BloodLedger</h3>
        <p className="sidebar-subtitle">Blood Bank Management</p>

        <nav>
          {menu.map((item) => (
            <a
              href={`#${item.id}`}
              key={item.id}
              className={item.id === 'dashboard' ? 'active' : ''}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(item.id);
              }}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <h2>Dashboard</h2>
            <p>Welcome, {user.name} ({role})</p>
          </div>

          <div className="d-flex align-items-center gap-3">
            <span className="admin-profile">👤 {role}</span>
            <button className="btn btn-outline-danger btn-sm" onClick={onLogout}>
              Logout
            </button>
          </div>
        </header>

        <section className="stats-grid">
          {stats.map((item) => (
            <div className="stat-card" key={item.title}>
              <span className="stat-icon">{item.icon}</span>
              <p>{item.title}</p>
              <h2>{item.count}</h2>
            </div>
          ))}
        </section>

        <section className="content-card">
          <div className="section-heading">
            <h4>Blood Inventory Overview</h4>
            <span>Available Non-Expired Units</span>
          </div>

          <div className="table-responsive">
            <table className="table table-hover align-middle">
              <thead>
                <tr>
                  <th>Blood Group</th>
                  <th>Available Units</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {inventory.map((item) => (
                  <tr key={item.group}>
                    <td><strong>{item.group}</strong></td>
                    <td>{item.available}</td>
                    <td>
                      <span className={item.available < 5 ? 'status-low' : 'status-good'}>
                        {item.stockStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="content-card">
          <h4>Quick Actions</h4>
          <div className="quick-actions">
            {allowedPages.includes('donor') && (
              <button className="btn btn-danger" onClick={() => onNavigate('donor')}>
                + Register Donor
              </button>
            )}
            {allowedPages.includes('inventory') && (
              <button className="btn btn-outline-danger" onClick={() => onNavigate('inventory')}>
                {role === 'Doctor' ? 'Check Blood Inventory' : '+ Add Blood Unit'}
              </button>
            )}
            {allowedPages.includes('requests') && (
              <button className="btn btn-outline-secondary" onClick={() => onNavigate('requests')}>
                {role === 'Doctor' ? '+ Request Blood' : 'View Requests'}
              </button>
            )}
            {role === 'Doctor' && allowedPages.includes('reports') && (
              <button className="btn btn-outline-secondary" onClick={() => onNavigate('reports')}>
                View Reports
              </button>
            )}
          </div>
        </section>

        <footer>Blood Bank Unit Ledger © 2026</footer>
      </main>
    </div>
  );
}

function SettingsPage({ currentUser, onBack }) {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'Staff' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadUsers = async () => {
    try {
      const data = await apiFetch('/auth/users');
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      await apiFetch('/auth/users', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setMessage('User account created successfully!');
      setForm({ name: '', email: '', password: '', role: 'Staff' });
      await loadUsers();
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleActive = async (target) => {
    setMessage('');
    setError('');
    try {
      await apiFetch(`/auth/users/${target._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ active: !target.active }),
      });
      setMessage(`Updated access for ${target.email}`);
      await loadUsers();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="container py-4">
      <div className="card shadow p-4">
        <button
          className="btn btn-secondary mb-3"
          style={{ width: 'fit-content' }}
          onClick={onBack}
        >
          ← Back to Dashboard
        </button>

        <h2 className="mb-1">⚙️ Settings & Access Control</h2>
        <p className="text-muted">Manage staff, doctor, and portal user accounts.</p>

        {message && <div className="alert alert-success">{message}</div>}
        {error && <div className="alert alert-danger">{error}</div>}

        <form onSubmit={handleCreateUser} className="row g-3 mb-4">
          <div className="col-md-3">
            <label className="form-label">Name</label>
            <input
              className="form-control"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>
          <div className="col-md-3">
            <label className="form-label">Email</label>
            <input
              type="email"
              className="form-control"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </div>
          <div className="col-md-3">
            <label className="form-label">Password</label>
            <input
              type="password"
              minLength={4}
              className="form-control"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
          </div>
          <div className="col-md-3">
            <label className="form-label">Role</label>
            <select
              className="form-select"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
            >
              <option value="Staff">Staff</option>
              <option value="Doctor">Doctor</option>
              <option value="Admin">Admin</option>
              <option value="Donor">Donor</option>
              <option value="Recipient">Recipient</option>
            </select>
          </div>
          <div className="col-12">
            <button type="submit" className="btn btn-danger">
              + Create Account
            </button>
          </div>
        </form>

        <h5>Registered System Accounts</h5>
        <div className="table-responsive">
          <table className="table table-striped align-middle">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td><span className="badge bg-dark">{u.role}</span></td>
                  <td>
                    <span className={`badge ${u.active ? 'bg-success' : 'bg-secondary'}`}>
                      {u.active ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td>
                    {u._id !== currentUser.id && (
                      <button
                        type="button"
                        className={`btn btn-sm ${u.active ? 'btn-outline-danger' : 'btn-outline-success'}`}
                        onClick={() => toggleActive(u)}
                      >
                        {u.active ? 'Disable' : 'Enable'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function App() {
  const [currentUser, setCurrentUser] = useState(() => (getAuthToken() ? getStoredUser() : null));
  const [currentPage, setCurrentPage] = useState('dashboard');

  const handleLogout = () => {
    clearAuthSession();
    setCurrentUser(null);
    setCurrentPage('dashboard');
  };

  if (!currentUser) {
    return <Login onLogin={setCurrentUser} />;
  }

  const loggedInRole = currentUser.role;

  if (loggedInRole === 'Donor') {
    return (
      <Donor
        onBack={handleLogout}
        backLabel="← Logout"
        canManageRecords={false}
      />
    );
  }

  if (loggedInRole === 'Recipient') {
    return (
      <Requests
        onBack={handleLogout}
        backLabel="← Logout"
        canManageStatus={false}
      />
    );
  }

  const allowedPages = ROLE_PERMISSIONS[loggedInRole] || ['dashboard'];
  const activePage = allowedPages.includes(currentPage) ? currentPage : 'dashboard';
  const canManageBankRecords = loggedInRole === 'Admin' || loggedInRole === 'Staff';

  if (activePage === 'donor') {
    return <Donor onBack={() => setCurrentPage('dashboard')} canManageRecords={canManageBankRecords} />;
  }

  if (activePage === 'inventory') {
    return <Inventory onBack={() => setCurrentPage('dashboard')} readOnly={loggedInRole === 'Doctor'} />;
  }

  if (activePage === 'requests') {
    return <Requests onBack={() => setCurrentPage('dashboard')} canManageStatus={canManageBankRecords} />;
  }

  if (activePage === 'ledger') {
    return <Ledger onBack={() => setCurrentPage('dashboard')} />;
  }

  if (activePage === 'reports') {
    return <Reports onBack={() => setCurrentPage('dashboard')} />;
  }

  if (activePage === 'settings') {
    return <SettingsPage currentUser={currentUser} onBack={() => setCurrentPage('dashboard')} />;
  }

  return (
    <Dashboard
      user={currentUser}
      onNavigate={setCurrentPage}
      onLogout={handleLogout}
    />
  );
}

export default App;
