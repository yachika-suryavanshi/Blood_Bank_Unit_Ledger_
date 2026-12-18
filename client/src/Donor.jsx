import React, { useEffect, useState } from "react";
import { apiFetch } from "./api";
import "./Donor.css";

const initialDonor = {
  name: "",
  age: "",
  gender: "",
  bloodGroup: "",
  phone: "",
  email: "",
  address: "",
  lastDonation: "",
};

function Donor({ onBack, backLabel = "← Back to Dashboard", canManageRecords = true }) {
  const [donor, setDonor] = useState(initialDonor);
  const [donors, setDonors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [listLoading, setListLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null);

  const fetchDonors = async () => {
    setListLoading(true);
    try {
      const data = await apiFetch("/donors");
      setDonors(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to load donors. Please check the backend server.");
    } finally {
      setListLoading(false);
    }
  };

  useEffect(() => {
    fetchDonors();
  }, []);

  const handleChange = (e) => {
    setDonor({ ...donor, [e.target.name]: e.target.value });
  };

  const resetForm = (clearAlerts = true) => {
    setDonor({ ...initialDonor });
    setEditingId(null);
    if (clearAlerts) {
      setMessage("");
      setError("");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");
    setLoading(true);

    try {
      const payload = {
        ...donor,
        age: Number(donor.age),
        lastDonation: donor.lastDonation || undefined,
      };

      let resultMessage = "";
      if (editingId) {
        const response = await apiFetch(`/donors/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        resultMessage = response.message || "Donor updated successfully!";
      } else {
        const response = await apiFetch("/donors/register", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        resultMessage = response.message || "Donor registered successfully!";
      }

      resetForm(false);
      setMessage(resultMessage);
      await fetchDonors();
    } catch (err) {
      setError(err.message || "Operation failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (selectedDonor) => {
    setDonor({
      name: selectedDonor.name || "",
      age: selectedDonor.age || "",
      gender: selectedDonor.gender || "",
      bloodGroup: selectedDonor.bloodGroup || "",
      phone: selectedDonor.phone || "",
      email: selectedDonor.email || "",
      address: selectedDonor.address || "",
      lastDonation: selectedDonor.lastDonation
        ? new Date(selectedDonor.lastDonation).toISOString().slice(0, 10)
        : "",
    });

    setEditingId(selectedDonor._id);
    setMessage("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (selectedDonor) => {
    const confirmDelete = window.confirm(
      `Are you sure you want to delete donor "${selectedDonor.name}"?`
    );

    if (!confirmDelete) return;

    setMessage("");
    setError("");

    try {
      await apiFetch(`/donors/${selectedDonor._id}`, { method: "DELETE" });

      if (editingId === selectedDonor._id) {
        resetForm(false);
      }

      setMessage("Donor deleted successfully!");
      await fetchDonors();
    } catch (err) {
      setError(err.message || "Failed to delete donor.");
    }
  };

  const filteredDonors = donors.filter((item) => {
    const searchText = search.toLowerCase();
    return (
      (item.name || "").toLowerCase().includes(searchText) ||
      (item.phone || "").includes(searchText) ||
      (item.bloodGroup || "").toLowerCase().includes(searchText) ||
      (item.email || "").toLowerCase().includes(searchText)
    );
  });

  return (
    <div className="donor-page">
      <div className="donor-topbar">
        <button type="button" className="donor-back-btn" onClick={onBack}>
          {backLabel}
        </button>

        <div className="donor-heading">
          <h1>Donor Management</h1>
          <p>Register, manage, and view blood donors</p>
        </div>
      </div>

      <div className="donor-card">
        <div className="donor-form-header">
          <div>
            <h2>{editingId ? "Edit Donor Details" : "Register New Donor"}</h2>
            <p>Enter donor information below</p>
          </div>
          <span className="donor-form-icon">🩸</span>
        </div>

        {message && <div className="donor-alert donor-success">{message}</div>}
        {error && <div className="donor-alert donor-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="donor-grid">
            <div>
              <label>Full Name *</label>
              <input
                name="name"
                value={donor.name}
                onChange={handleChange}
                placeholder="Enter full name"
                required
              />
            </div>

            <div>
              <label>Age *</label>
              <input
                name="age"
                type="number"
                min="18"
                max="65"
                value={donor.age}
                onChange={handleChange}
                placeholder="Enter age"
                required
              />
            </div>

            <div>
              <label>Gender *</label>
              <select name="gender" value={donor.gender} onChange={handleChange} required>
                <option value="">Select gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label>Blood Group *</label>
              <select
                name="bloodGroup"
                value={donor.bloodGroup}
                onChange={handleChange}
                required
              >
                <option value="">Select blood group</option>
                {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((group) => (
                  <option key={group} value={group}>{group}</option>
                ))}
              </select>
            </div>

            <div>
              <label>Phone Number *</label>
              <input
                name="phone"
                type="tel"
                pattern="[0-9]{10}"
                maxLength="10"
                value={donor.phone}
                onChange={handleChange}
                placeholder="10-digit phone number"
                required
              />
            </div>

            <div>
              <label>Email</label>
              <input
                name="email"
                type="email"
                value={donor.email}
                onChange={handleChange}
                placeholder="Enter email address"
              />
            </div>

            <div>
              <label>Last Donation Date</label>
              <input
                name="lastDonation"
                type="date"
                value={donor.lastDonation}
                onChange={handleChange}
              />
            </div>

            <div className="donor-full">
              <label>Address *</label>
              <textarea
                name="address"
                value={donor.address}
                onChange={handleChange}
                placeholder="Enter complete address"
                rows="3"
                required
              />
            </div>
          </div>

          <div className="donor-buttons">
            <button type="submit" className="donor-submit" disabled={loading}>
              {loading
                ? "Please wait..."
                : editingId
                ? "Update Donor"
                : "Register Donor"}
            </button>

            <button type="button" className="donor-reset" onClick={() => resetForm(true)}>
              {editingId ? "Cancel Edit" : "Clear Form"}
            </button>
          </div>
        </form>
      </div>

      <div className="donor-list-card">
        <div className="donor-list-header">
          <div>
            <h2>Registered Donors</h2>
            <p>Total donors: {donors.length}</p>
          </div>

          <button type="button" className="donor-refresh-btn" onClick={fetchDonors}>
            ↻ Refresh
          </button>
        </div>

        <div className="donor-search">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, phone, blood group, or email..."
          />
        </div>

        {listLoading ? (
          <div className="donor-empty">Loading donors...</div>
        ) : filteredDonors.length === 0 ? (
          <div className="donor-empty">
            {search ? "No donors found matching your search." : "No donors registered yet."}
          </div>
        ) : (
          <div className="donor-table-wrapper">
            <table className="donor-table">
              <thead>
                <tr>
                  <th>Donor</th>
                  <th>Blood Group</th>
                  <th>Phone</th>
                  <th>Age</th>
                  <th>Last Donation</th>
                  {canManageRecords && <th>Actions</th>}
                </tr>
              </thead>

              <tbody>
                {filteredDonors.map((item) => (
                  <tr key={item._id}>
                    <td>
                      <strong>{item.name}</strong>
                      <small>{item.email || "No email"}</small>
                    </td>

                    <td>
                      <span className="donor-blood-badge">{item.bloodGroup}</span>
                    </td>

                    <td>{item.phone}</td>
                    <td>{item.age}</td>

                    <td>
                      {item.lastDonation
                        ? new Date(item.lastDonation).toLocaleDateString()
                        : "—"}
                    </td>

                    {canManageRecords && (
                      <td>
                        <div className="donor-action-buttons">
                          <button
                            type="button"
                            className="donor-edit-btn"
                            onClick={() => handleEdit(item)}
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            className="donor-delete-btn"
                            onClick={() => handleDelete(item)}
                          >
                            Delete
                          </button>
                        </div>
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

export default Donor;
