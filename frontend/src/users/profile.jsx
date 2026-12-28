import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch, logoutAndRedirect } from "../api.js";

export default function Profile() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [pageError, setPageError] = useState(null);

  const [passwordForm, setPasswordForm] = useState({
    old_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [changingPassword, setChangingPassword] = useState(false);
  const [pwMessage, setPwMessage] = useState(null);
  const [pwError, setPwError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchMe() {
      setLoadingUser(true);
      setPageError(null);

      try {
        const data = await apiFetch("/api/v1/users/me", {
          errorMessage: "Failed to load profile",
        });

        if (!cancelled) {
          setUser(data);
        }
      } catch (err) {
        if (!cancelled) {
          setPageError(err.message);
        }
      } finally {
        if (!cancelled) {
          setLoadingUser(false);
        }
      }
    }

    fetchMe();

    return () => {
      cancelled = true;
    };
  }, []);

  const handlePasswordChange = (e) => {
    setPasswordForm({ ...passwordForm, [e.target.name]: e.target.value });
  };

  const handleChangePasswordSubmit = async (e) => {
    e.preventDefault();
    setPwMessage(null);
    setPwError(null);

    if (passwordForm.new_password !== passwordForm.confirm_password) {
      setPwError("New passwords do not match");
      return;
    }

    setChangingPassword(true);

    try {
      const data = await apiFetch("/api/v1/auth/change-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(passwordForm),
        errorMessage: "Failed to change password",
      });

      setPwMessage(data?.detail || "Password successfully changed");
      setPasswordForm({
        old_password: "",
        new_password: "",
        confirm_password: "",
      });
    } catch (err) {
      setPwError(err.message);
    } finally {
      setChangingPassword(false);
    }
  };

  const handleLogout = async () => {
    try {
      await apiFetch("/api/v1/auth/logout", {
        method: "POST",
      });
    } catch {
    } finally {
      logoutAndRedirect();
    }
  };

  if (loadingUser) {
    return <div className="page-container">Loading profile...</div>;
  }

  return (
    <div className="page-container">
      <div className="card">
        <div className="page-header">
          <h2>User Profile</h2>
          <div className="header-actions">
            <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={() => navigate("/coins")}
            >
              Top 100 Coins
            </button>
            <button
                type="button"
                className="btn btn--danger btn--sm"
                onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        </div>

        {pageError && <div className="alert alert--error">{pageError}</div>}

        {user && (
            <div className="info-list">
              <div className="info-row">
              <span className="info-label">ID</span>
              <span className="info-value mono">#{user.id}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Name</span>
              <span className="info-value">{user.name}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Email</span>
              <span className="info-value">{user.email}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Status</span>
              <span className={`badge ${user.is_active ? "badge--active" : "badge--inactive"}`}>
                {user.is_active ? "Verified" : "Not verified"}
              </span>
            </div>
          </div>
        )}

        <hr className="divider" />

        <h3>Change Password</h3>

        {pwMessage && <div className="alert alert--success">{pwMessage}</div>}
        {pwError && <div className="alert alert--error">{pwError}</div>}

        <form onSubmit={handleChangePasswordSubmit}>
          <div className="form-group">
            <label className="form-label">Current Password</label>
            <input
              type="password"
              name="old_password"
              className="form-input"
              value={passwordForm.old_password}
              onChange={handlePasswordChange}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">New Password</label>
            <input
              type="password"
              name="new_password"
              className="form-input"
              value={passwordForm.new_password}
              onChange={handlePasswordChange}
              minLength={8}
              maxLength={24}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Confirm New Password</label>
            <input
              type="password"
              name="confirm_password"
              className="form-input"
              value={passwordForm.confirm_password}
              onChange={handlePasswordChange}
              minLength={8}
              maxLength={24}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn--primary btn--full"
            disabled={changingPassword}
          >
            {changingPassword ? "Saving..." : "Update Password"}
          </button>
        </form>
      </div>
    </div>
  );
}