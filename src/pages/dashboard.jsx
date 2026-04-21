import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import * as XLSX from "xlsx";

// ── API Helper — attaches JWT to every request ────────────────────────────────
const apiRequest = async (url, method = "GET", body = null) => {
    const token = localStorage.getItem("access_token");
    const options = {
        method,
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`,
        },
    };
    if (body) options.body = JSON.stringify(body);
    return fetch(`http://localhost:8000${url}`, options);
};

// ── Form default — matches expanded Call model ────────────────────────────────
const EMPTY_FORM = {
    client: "",
    phone: "",
    email: "",
    address: "",
    source: "",
    priority: "",
    duration: "",
    status: "",
    notes: "",
};

// ── Display maps ──────────────────────────────────────────────────────────────
const STATUS_LABELS = {
    success: "✅ Success",
    not_answered: "❌ Not Answered",
    followup: "⚠️ Follow-up Required",
};

const SOURCE_LABELS = {
    website: "🌐 Website",
    facebook: "📘 Facebook",
    instagram: "📸 Instagram",
    referral: "🤝 Referral",
    cold_call: "📞 Cold Call",
};

const PRIORITY_LABELS = {
    high: "🔴 High",
    medium: "🟡 Medium",
    low: "🟢 Low",
};

const EmployeeDashboard = () => {
    const navigate = useNavigate();

    const [calls, setCalls] = useState([]);
    const [showCallForm, setShowCallForm] = useState(false);
    const [editCall, setEditCall] = useState(null);
    const [viewClient, setViewClient] = useState(null);
    const [formData, setFormData] = useState(EMPTY_FORM);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const user = JSON.parse(localStorage.getItem("user") || "{}");

    // ── Fetch calls on mount ──────────────────────────────────────────────────
    useEffect(() => { fetchCalls(); }, []);

    const fetchCalls = async () => {
        try {
            const res = await apiRequest("/api/calls/");
            if (res.status === 401) { navigate("/"); return; }
            setCalls(await res.json());
        } catch {
            setError("Failed to load calls.");
        }
    };

    // ── Form helpers ──────────────────────────────────────────────────────────
    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        setError("");
    };

    const resetForm = () => {
        setFormData(EMPTY_FORM);
        setEditCall(null);
        setError("");
    };

    const openAddForm = () => { resetForm(); setShowCallForm(true); };

    const openEditForm = (call) => {
        setFormData({
            client: call.client,
            phone: call.phone || "",
            email: call.email || "",
            address: call.address || "",
            source: call.source || "",
            priority: call.priority || "",
            duration: call.duration,
            status: call.status,
            notes: call.notes || "",
        });
        setEditCall(call);
        setShowCallForm(true);
    };

    // ── Save (Create or Update) ───────────────────────────────────────────────
    const handleSave = async () => {
        if (!formData.client || !formData.phone) {
            setError("Client name and phone are required.");
            return;
        }
        if (!formData.duration) { setError("Duration is required."); return; }
        if (!formData.status) { setError("Please select a call status."); return; }
        if (!formData.priority) { setError("Please select a priority."); return; }
        if (!formData.source) { setError("Please select a source."); return; }

        setLoading(true);
        setError("");

        try {
            const isEdit = editCall !== null;
            const res = await apiRequest(
                isEdit ? `/api/calls/${editCall.id}/` : "/api/calls/",
                isEdit ? "PUT" : "POST",
                formData,
            );

            if (!res.ok) {
                const data = await res.json();
                setError(JSON.stringify(data));
                return;
            }

            await fetchCalls();
            setShowCallForm(false);
            resetForm();
        } catch {
            setError("Server error. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    // ── Delete ────────────────────────────────────────────────────────────────
    const handleDelete = async (call) => {
        if (!window.confirm(`Delete call for "${call.client}"?`)) return;
        try {
            const res = await apiRequest(`/api/calls/${call.id}/`, "DELETE");
            if (res.ok) setCalls(calls.filter(c => c.id !== call.id));
        } catch {
            setError("Failed to delete.");
        }
    };

    // ── Logout ────────────────────────────────────────────────────────────────
    const handleLogout = async () => {
        try {
            await apiRequest("/api/logout/", "POST", {
                refresh: localStorage.getItem("refresh_token"),
            });
        } finally {
            localStorage.clear();
            navigate("/");
        }
    };

    // ── Stats ─────────────────────────────────────────────────────────────────
    const todayStr = new Date().toISOString().slice(0, 10);

    const stats = [
        {
            title: "Total Calls",
            value: calls.length,
            icon: "📞",
        },
        {
            title: "Today's Calls",
            value: calls.filter(c => c.created_at?.slice(0, 10) === todayStr).length,
            icon: "📅",
        },
        {
            title: "Follow-ups",
            value: calls.filter(c => c.status === "followup").length,
            icon: "🔔",
        },
    ];

    const [excelFile, setExcelFile] = useState(null);

    const handleFileChange = (e) => {
        setExcelFile(e.target.files[0]);
    };

    const handleExcelUpload = async () => {
        if (!excelFile) return;

        const reader = new FileReader();

        reader.onload = async (e) => {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: "array" });

            const sheetName = workbook.SheetNames[0];
            const sheet = workbook.Sheets[sheetName];

            const jsonData = XLSX.utils.sheet_to_json(sheet);

            // Map Excel columns → backend fields
            const formattedData = jsonData.map(row => ({
                client: row.client,
                phone: row.phone,
                email: row.email,
                address: row.address,
                source: row.source,
                priority: row.priority,
                duration: row.duration,
                status: row.status,
                notes: row.notes,
            }));

            try {
                const res = await apiRequest("/api/calls/bulk-create/", "POST", {
                    calls: formattedData
                });

                if (res.ok) {
                    await fetchCalls();
                    alert("Excel data uploaded successfully!");
                } else {
                    const err = await res.json();
                    console.log(err);
                    setError("Upload failed");
                }
            } catch (err) {
                setError("Server error during upload");
            }
        };

        reader.readAsArrayBuffer(excelFile);
    };

    // ── UI ────────────────────────────────────────────────────────────────────
    return (
        <div className="dashboard-layout">

            {/* Sidebar */}
            <aside className="sidebar">
                <div className="sidebar-brand">
                    <h2>📊 SalesPro</h2>
                </div>
                <nav className="sidebar-nav">
                    <Link to="/employee/dashboard" className="nav-item active">
                        🏠 Dashboard
                    </Link>
                    <Link to="/profile" className="nav-item">
                        👤 Profile
                    </Link>
                </nav>
            </aside>

            {/* Main Content */}
            <main className="main-content">

                {/* Topbar */}
                <header className="topbar">
                    <div>
                        <h1 className="page-title">Employee Dashboard</h1>
                        <p className="page-subtitle">Track your daily sales activity</p>
                    </div>
                    <div className="topbar-actions">
                        <span>👋 Hello, {user.name || user.username || "Employee"}</span>
                        <button onClick={handleLogout} className="logout-btn">
                            Logout
                        </button>
                    </div>
                </header>

                <div className="content-area">

                    {/* Stats */}
                    <div className="stats-grid">
                        {stats.map((s, i) => (
                            <div key={i} className="stat-card">
                                <div className="stat-icon">{s.icon}</div>
                                <div className="stat-info">
                                    <h3>{s.value}</h3>
                                    <p>{s.title}</p>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Quick Actions */}
                    <div className="recent-activity">
                        <div className="activity-header">
                            <h3>Quick Actions</h3>
                        </div>
                        <div style={{ padding: "20px" }}>
                            <button className="submit-btn" onClick={openAddForm}>
                                📅 Add Today Call
                            </button>
                            <input type="file" accept=".xlsx, .xls" onChange={handleFileChange} />

                            <button className="submit-btn" onClick={handleExcelUpload}>
                                📤 Upload Excel Sheet
                            </button>
                        </div>
                    </div>

                    {/* Table */}
                    <div className="recent-activity" style={{ marginTop: "25px" }}>
                        <div className="activity-header">
                            <h3>Client Calls</h3>
                        </div>

                        <div className="table-container">
                            <table className="activity-table">
                                <thead>
                                    <tr>
                                        <th>Client</th>
                                        <th>Phone</th>
                                        <th>Source</th>
                                        <th>Priority</th>
                                        <th>Status</th>
                                        <th>Duration</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {calls.length === 0 ? (
                                        <tr>
                                            <td colSpan="7" style={{ textAlign: "center", padding: "20px" }}>
                                                No calls yet
                                            </td>
                                        </tr>
                                    ) : (
                                        calls.map((c) => (
                                            <tr key={c.id}>
                                                <td>{c.client}</td>
                                                <td>{c.phone || "—"}</td>
                                                <td>{SOURCE_LABELS[c.source] || c.source || "—"}</td>
                                                <td>{PRIORITY_LABELS[c.priority] || c.priority || "—"}</td>
                                                <td>{STATUS_LABELS[c.status] || c.status}</td>
                                                <td>{c.duration}</td>
                                                <td style={{ display: "flex", gap: "8px" }}>
                                                    <button
                                                        className="action-view-btn"
                                                        onClick={() => setViewClient(c)}
                                                    >
                                                        👁 View
                                                    </button>
                                                    <button
                                                        className="action-view-btn"
                                                        onClick={() => openEditForm(c)}
                                                    >
                                                        ✏ Edit
                                                    </button>
                                                    <button
                                                        className="action-view-btn"
                                                        style={{ background: "#fee2e2", color: "#dc2626" }}
                                                        onClick={() => handleDelete(c)}
                                                    >
                                                        🗑 Delete
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                </div>
            </main>

            {/* ── ADD / EDIT MODAL ───────────────────────────────────────────── */}
            {showCallForm && (
                <div className="modal-overlay" onClick={() => { setShowCallForm(false); resetForm(); }}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>

                        <div className="modal-header">
                            <h3>{editCall ? "Edit Call" : "Add Call"}</h3>
                            <button className="close-btn" onClick={() => { setShowCallForm(false); resetForm(); }}>
                                ×
                            </button>
                        </div>

                        <div className="modal-body">

                            {error && (
                                <p style={{ color: "red", marginBottom: "10px", fontSize: "14px" }}>
                                    {error}
                                </p>
                            )}

                            {/* Client Name */}
                            <div className="form-group">
                                <label>👤 Client Name *</label>
                                <input
                                    name="client"
                                    value={formData.client}
                                    onChange={handleChange}
                                    placeholder="e.g. Priya Sharma"
                                />
                            </div>

                            {/* Phone */}
                            <div className="form-group">
                                <label>📞 Phone Number *</label>
                                <input
                                    name="phone"
                                    value={formData.phone}
                                    onChange={handleChange}
                                    placeholder="e.g. +91 98765 43210"
                                />
                            </div>

                            {/* Email */}
                            <div className="form-group">
                                <label>📧 Email Address</label>
                                <input
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    placeholder="e.g. client@email.com"
                                />
                            </div>

                            {/* Address */}
                            <div className="form-group">
                                <label>📍 Address</label>
                                <input
                                    name="address"
                                    value={formData.address}
                                    onChange={handleChange}
                                    placeholder="e.g. 12 Main Street, Chennai"
                                />
                            </div>

                            {/* Source */}
                            <div className="form-group">
                                <label>🌐 Source *</label>
                                <select
                                    name="source"
                                    value={formData.source}
                                    onChange={handleChange}
                                >
                                    <option value="">-- Select Source --</option>
                                    <option value="website">🌐 Website</option>
                                    <option value="facebook">📘 Facebook</option>
                                    <option value="instagram">📸 Instagram</option>
                                    <option value="referral">🤝 Referral</option>
                                    <option value="cold_call">📞 Cold Call</option>
                                </select>
                            </div>

                            {/* Priority */}
                            <div className="form-group">
                                <label>⭐ Priority *</label>
                                <select
                                    name="priority"
                                    value={formData.priority}
                                    onChange={handleChange}
                                >
                                    <option value="">-- Select Priority --</option>
                                    <option value="high">🔴 High</option>
                                    <option value="medium">🟡 Medium</option>
                                    <option value="low">🟢 Low</option>
                                </select>
                            </div>

                            {/* Call Status */}
                            <div className="form-group">
                                <label>📊 Call Status *</label>
                                <select
                                    name="status"
                                    value={formData.status}
                                    onChange={handleChange}
                                >
                                    <option value="">-- Select Status --</option>
                                    <option value="success">✅ Success</option>
                                    <option value="not_answered">❌ Not Answered</option>
                                    <option value="followup">⚠️ Follow-up Required</option>
                                </select>
                            </div>

                            {/* Duration */}
                            <div className="form-group">
                                <label>⏱ Duration *</label>
                                <input
                                    name="duration"
                                    value={formData.duration}
                                    onChange={handleChange}
                                    placeholder="e.g. 5 mins"
                                />
                            </div>

                            {/* Notes */}
                            <div className="form-group">
                                <label>📝 Notes</label>
                                <textarea
                                    name="notes"
                                    value={formData.notes}
                                    onChange={handleChange}
                                    placeholder="Any additional notes..."
                                />
                            </div>

                        </div>

                        <div className="modal-footer">
                            <button
                                className="submit-btn"
                                onClick={handleSave}
                                disabled={loading}
                            >
                                {loading ? "Saving..." : editCall ? "Update" : "Save"}
                            </button>
                        </div>

                    </div>
                </div>
            )}

            {/* ── VIEW MODAL ─────────────────────────────────────────────────── */}
            {viewClient && (
                <div className="modal-overlay" onClick={() => setViewClient(null)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>

                        <div className="modal-header">
                            <h3>Client Details</h3>
                            <button className="close-btn" onClick={() => setViewClient(null)}>×</button>
                        </div>

                        <div className="modal-body">
                            <p><b>👤 Client:</b>   {viewClient.client}</p>
                            <p><b>📞 Phone:</b>    {viewClient.phone || "—"}</p>
                            <p><b>📧 Email:</b>    {viewClient.email || "—"}</p>
                            <p><b>📍 Address:</b>  {viewClient.address || "—"}</p>
                            <p><b>🌐 Source:</b>   {SOURCE_LABELS[viewClient.source] || viewClient.source || "—"}</p>
                            <p><b>⭐ Priority:</b> {PRIORITY_LABELS[viewClient.priority] || viewClient.priority || "—"}</p>
                            <p><b>📊 Status:</b>   {STATUS_LABELS[viewClient.status] || viewClient.status}</p>
                            <p><b>⏱ Duration:</b> {viewClient.duration}</p>
                            <p><b>📝 Notes:</b>    {viewClient.notes || "—"}</p>
                            <p><b>📅 Added:</b>    {viewClient.created_at?.slice(0, 10)}</p>
                        </div>

                        <div className="modal-footer">
                            <button className="submit-btn" onClick={() => setViewClient(null)}>
                                Close
                            </button>
                        </div>

                    </div>
                </div>
            )}

        </div>
    );
};

export default EmployeeDashboard;