import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";

const API_BASE = "http://localhost:8000";

const apiRequest = async (url, method = "GET", body = null) => {

    const token = localStorage.getItem("access_token");

    const options = {
        method,
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
    };

    if (body) options.body = JSON.stringify(body);

    const response = await fetch(`${API_BASE}${url}`, options);

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.error || "API request failed");
    }

    return data;
};

const Profile = () => {

    const [profile, setProfile] = useState({
        name: "",
        email: "",
        phone: "",
    });

    const [editMode, setEditMode] = useState(false);
    const [passwordMode, setPasswordMode] = useState(false);

    const [passwordData, setPasswordData] = useState({
        old_password: "",
        new_password: "",
    });

    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchProfile();
    }, []);

    const fetchProfile = async () => {

        try {
            const data = await apiRequest("/api/profile/");
            setProfile({
                name: data.name || "",
                email: data.email || "",
                phone: data.phone || "",
            });

        } catch (err) {
            setMessage(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setProfile((prev) => ({ ...prev, [name]: value }));
    };

    const handlePasswordChange = (e) => {
        const { name, value } = e.target;
        setPasswordData((prev) => ({ ...prev, [name]: value }));
    };

    const updateProfile = async () => {

        if (!profile.name || !profile.email) {
            setMessage("Name and Email are required");
            return;
        }

        try {

            await apiRequest("/api/profile/", "PATCH", {
                name: profile.name,
                email: profile.email,
                phone: profile.phone,
            });

            setMessage("Profile updated successfully ✅");
            setEditMode(false);

        } catch (err) {
            setMessage(err.message);
        }
    };

    const changePassword = async () => {

        if (!passwordData.old_password || !passwordData.new_password) {
            setMessage("Please fill all password fields");
            return;
        }

        try {

            await apiRequest("/api/change-password/", "POST", passwordData);

            setMessage("Password changed successfully 🔐");

            setPasswordMode(false);

            setPasswordData({
                old_password: "",
                new_password: ""
            });

        } catch (err) {
            setMessage(err.message);
        }
    };

    if (loading) {
        return <div className="loading">Loading profile...</div>;
    }

    return (
        <div className="dashboard-layout">

            {/* Sidebar */}
            <aside className="sidebar">
                <div className="sidebar-brand">
                    <h2>📊 SalesPro</h2>
                </div>

                <nav className="sidebar-nav">
                    <Link to="/dashboard" className="nav-item">🏠 Dashboard</Link>
                    <Link to="/profile" className="nav-item active">👤 Profile</Link>
                </nav>
            </aside>

            {/* Main */}
            <main className="main-content">

                <header className="topbar" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <h1 className="page-title">Profile</h1>

                </header>

                <div className="content-area">

                    {message && (
                        <div className="success-message">
                            {message}
                        </div>
                    )}

                    <div className="recent-activity">

                        <div className="activity-header">
                            <h3>Account Information</h3>
                        </div>

                        <div style={{ padding: "20px" }}>

                            {/* VIEW MODE */}
                            {!editMode && !passwordMode && (
                                <>
                                    <p><strong>Name:</strong> {profile.name}</p>
                                    <p><strong>Email:</strong> {profile.email}</p>
                                    <p><strong>Phone:</strong> {profile.phone || "N/A"}</p>

                                        <button
                                            className="action-view-btn"
                                            onClick={() => {
                                                setMessage("");
                                                setEditMode(true);
                                            }}
                                        >
                                            ✏️ Edit
                                        </button>
                                    

                                    <button
                                        className="action-view-btn"
                                        style={{ marginTop: "15px" }}
                                        onClick={() => {
                                            setMessage("");
                                            setPasswordMode(true);
                                        }}
                                    >
                                        🔑 Change Password
                                    </button>
                                </>
                            )}

                            {/* EDIT PROFILE */}
                            {editMode && (
                                <>
                                    <div className="form-group">
                                        <label>Name</label>
                                        <input
                                            name="name"
                                            value={profile.name}
                                            onChange={handleChange}
                                        />
                                    </div>

                                    <div className="form-group">
                                        <label>Email</label>
                                        <input
                                            name="email"
                                            type="email"
                                            value={profile.email}
                                            onChange={handleChange}
                                        />
                                    </div>

                                    <div className="form-group">
                                        <label>Phone</label>
                                        <input
                                            name="phone"
                                            value={profile.phone}
                                            onChange={handleChange}
                                        />
                                    </div>

                                    <button
                                        className="action-view-btn"
                                        onClick={updateProfile}
                                    >
                                        💾 Save
                                    </button>

                                    <button
                                        className="action-view-btn"
                                        style={{ marginLeft: "10px" }}
                                        onClick={() => setEditMode(false)}
                                    >
                                        Cancel
                                    </button>
                                </>
                            )}

                            {/* CHANGE PASSWORD */}
                            {passwordMode && (
                                <>
                                    <div className="form-group">
                                        <label>Old Password</label>
                                        <input
                                            type="password"
                                            name="old_password"
                                            value={passwordData.old_password}
                                            onChange={handlePasswordChange}
                                        />
                                    </div>

                                    <div className="form-group">
                                        <label>New Password</label>
                                        <input
                                            type="password"
                                            name="new_password"
                                            value={passwordData.new_password}
                                            onChange={handlePasswordChange}
                                        />
                                    </div>

                                    <button
                                        className="action-view-btn"
                                        onClick={changePassword}
                                    >
                                        🔒 Update Password
                                    </button>

                                    <button
                                        className="action-view-btn"
                                        style={{ marginLeft: "10px" }}
                                        onClick={() => setPasswordMode(false)}
                                    >
                                        Cancel
                                    </button>
                                </>
                            )}

                        </div>

                    </div>

                </div>

            </main>
        </div>
    );
};

export default Profile;