import { useEffect, useRef, useState } from "react";
import axios from "axios";

const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:3000";
const tokenStorageKey = "carecircle-admin-token";
const charityRefreshInterval = 15_000;

const getErrorMessage = (error, fallback) =>
  error.response?.data?.message || fallback;

const App = () => {
  const [token, setToken] = useState(
    () => window.localStorage.getItem(tokenStorageKey) || "",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [activeTab, setActiveTab] = useState("users");
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [userPage, setUserPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    pages: 1,
    total: 0,
  });
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [usersError, setUsersError] = useState("");
  const [charities, setCharities] = useState([]);
  const charitiesLoaded = useRef(false);
  const [isLoadingCharities, setIsLoadingCharities] = useState(false);
  const [charitiesError, setCharitiesError] = useState("");
  const [charityRefresh, setCharityRefresh] = useState(0);
  const [reviewNotes, setReviewNotes] = useState({});
  const [updatingUserId, setUpdatingUserId] = useState("");
  const [reviewingCharityId, setReviewingCharityId] = useState("");
  const [notice, setNotice] = useState("");
  const [accessDenied, setAccessDenied] = useState(false);

  useEffect(() => {
    if (!token) {
      return undefined;
    }

    let isCurrent = true;
    setIsLoadingUsers(true);
    setUsersError("");

    axios
      .get(`${apiUrl}/auth/admin/users`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { page: userPage, search: submittedSearch },
      })
      .then((response) => {
        if (isCurrent) {
          setUsers(response.data.users);
          setPagination(response.data.pagination);
          setAccessDenied(false);
        }
      })
      .catch((error) => {
        if (!isCurrent) {
          return;
        }
        if (error.response?.status === 401) {
          logout();
        } else {
          setUsersError(getErrorMessage(error, "Could not load users."));
          if (error.response?.status === 403) {
            setAccessDenied(true);
          }
        }
      })
      .finally(() => {
        if (isCurrent) {
          setIsLoadingUsers(false);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [token, userPage, submittedSearch]);

  useEffect(() => {
    if (!token) {
      return undefined;
    }

    let isCurrent = true;
    let isRequestInFlight = false;

    const loadCharities = async () => {
      if (isRequestInFlight) {
        return;
      }

      isRequestInFlight = true;
      if (!charitiesLoaded.current) {
        setIsLoadingCharities(true);
      }
      setCharitiesError("");

      try {
        const response = await axios.get(`${apiUrl}/charities/admin/review`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (isCurrent) {
          setCharities(response.data.charities);
          setAccessDenied(false);
        }
      } catch (error) {
        if (!isCurrent) {
          return;
        }
        if (error.response?.status === 401) {
          logout();
        } else {
          setCharitiesError(
            getErrorMessage(error, "Could not load pending charities."),
          );
          if (error.response?.status === 403) {
            setAccessDenied(true);
          }
        }
      } finally {
        isRequestInFlight = false;
        if (isCurrent) {
          charitiesLoaded.current = true;
          setIsLoadingCharities(false);
        }
      }
    };

    const refreshVisibleDashboard = () => {
      if (document.visibilityState === "visible") {
        loadCharities();
      }
    };

    loadCharities();
    const refreshTimer =
      activeTab === "charities"
        ? window.setInterval(refreshVisibleDashboard, charityRefreshInterval)
        : null;
    window.addEventListener("focus", loadCharities);
    document.addEventListener("visibilitychange", refreshVisibleDashboard);

    return () => {
      isCurrent = false;
      if (refreshTimer !== null) {
        window.clearInterval(refreshTimer);
      }
      window.removeEventListener("focus", loadCharities);
      document.removeEventListener(
        "visibilitychange",
        refreshVisibleDashboard,
      );
    };
  }, [token, activeTab, charityRefresh]);

  const logout = () => {
    window.localStorage.removeItem(tokenStorageKey);
    setToken("");
    setUsers([]);
    setCharities([]);
    charitiesLoaded.current = false;
    setAccessDenied(false);
    setLoginError("");
    setNotice("");
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setIsLoggingIn(true);
    setLoginError("");

    try {
      const response = await axios.post(`${apiUrl}/auth/login`, {
        email,
        password,
      });
      window.localStorage.setItem(tokenStorageKey, response.data.token);
      setToken(response.data.token);
      setPassword("");
    } catch (error) {
      setLoginError(getErrorMessage(error, "Could not sign in."));
    } finally {
      setIsLoggingIn(false);
    }
  };

  const updateUserStatus = async (user) => {
    const nextIsActive = !user.isActive;
    const action = nextIsActive ? "reactivate" : "suspend";
    if (!window.confirm(`Are you sure you want to ${action} ${user.name}?`)) {
      return;
    }

    setUpdatingUserId(user.id);
    setNotice("");
    try {
      const response = await axios.patch(
        `${apiUrl}/auth/admin/users/${user.id}/status`,
        { isActive: nextIsActive },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      setUsers((current) =>
        current.map((item) =>
          item.id === user.id ? response.data.user : item,
        ),
      );
      setNotice(response.data.message);
    } catch (error) {
      if (error.response?.status === 401) {
        logout();
      } else {
        setUsersError(getErrorMessage(error, "Could not update user status."));
      }
    } finally {
      setUpdatingUserId("");
    }
  };

  const reviewCharity = async (charity, status) => {
    const action = status === "approved" ? "approve" : "reject";
    if (!window.confirm(`Are you sure you want to ${action} ${charity.name}?`)) {
      return;
    }

    setReviewingCharityId(charity.id);
    setNotice("");
    try {
      const response = await axios.patch(
        `${apiUrl}/charities/admin/${charity.id}/review`,
        {
          status,
          reviewNote: reviewNotes[charity.id] || "",
        },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      setCharities((current) =>
        current.filter((item) => item.id !== charity.id),
      );
      setNotice(response.data.message);
    } catch (error) {
      if (error.response?.status === 401) {
        logout();
      } else {
        setCharitiesError(
          getErrorMessage(error, "Could not review this application."),
        );
      }
    } finally {
      setReviewingCharityId("");
    }
  };

  if (!token) {
    return (
      <main className="login-layout">
        <form className="login-card" onSubmit={handleLogin}>
          <div className="brand-mark">CC</div>
          <p className="eyebrow">CareCircle administration</p>
          <h1>Sign in to your dashboard</h1>
          <p className="muted">
            Use your CareCircle account. Administrator access is verified by
            the server.
          </p>
          {loginError && <p className="error-message">{loginError}</p>}
          <label>
            Email
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          <button className="primary-button full-width" disabled={isLoggingIn}>
            {isLoggingIn ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </main>
    );
  }

  if (accessDenied) {
    return (
      <main className="login-layout">
        <section className="login-card">
          <div className="brand-mark">CC</div>
          <p className="eyebrow">Access restricted</p>
          <h1>Administrator access required</h1>
          <p className="muted">
            This account cannot access the admin dashboard. Ask an existing
            administrator to grant access.
          </p>
          <button className="secondary-button full-width" onClick={logout}>
            Sign out
          </button>
        </section>
      </main>
    );
  }

  return (
    <div className="dashboard-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="brand-mark">CC</span>
          <span>CareCircle</span>
        </div>
        <p className="sidebar-label">ADMINISTRATION</p>
        <button
          className={`sidebar-link ${activeTab === "users" ? "selected" : ""}`}
          onClick={() => setActiveTab("users")}
        >
          <span aria-hidden="true">◉</span> Users
        </button>
        <button
          className={`sidebar-link ${activeTab === "charities" ? "selected" : ""}`}
          onClick={() => setActiveTab("charities")}
        >
          <span aria-hidden="true">◇</span> Charity applications
          {charities.length > 0 && (
            <span className="sidebar-count">{charities.length}</span>
          )}
        </button>
        <div className="sidebar-bottom">
          <p>Admin workspace</p>
          <button className="logout-button" onClick={logout}>
            Sign out
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="eyebrow">ADMIN DASHBOARD</p>
            <h1>{activeTab === "users" ? "Users" : "Charity applications"}</h1>
          </div>
          <button className="secondary-button" onClick={logout}>
            Sign out
          </button>
        </header>

        {notice && <p className="success-message">{notice}</p>}

        {activeTab === "users" ? (
          <section className="content-card">
            <div className="section-heading">
              <div>
                <h2>User accounts</h2>
                <p className="muted">
                  Search registered users and suspend or reactivate accounts.
                </p>
              </div>
              <span className="total-badge">{pagination.total} users</span>
            </div>
            <form
              className="search-form"
              onSubmit={(event) => {
                event.preventDefault();
                setUserPage(1);
                setSubmittedSearch(userSearch.trim());
              }}
            >
              <input
                type="search"
                placeholder="Search by name or email"
                aria-label="Search users by name or email"
                value={userSearch}
                onChange={(event) => setUserSearch(event.target.value)}
              />
              <button className="primary-button">Search users</button>
            </form>
            {usersError && <p className="error-message">{usersError}</p>}
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Joined</th>
                    <th aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id}>
                      <td>
                        <strong>{user.name}</strong>
                        <span className="table-subtext">{user.email}</span>
                      </td>
                      <td>
                        <span className={`role-pill ${user.admin ? "admin" : ""}`}>
                          {user.admin ? "Admin" : "User"}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`status-pill ${user.isActive ? "active" : "suspended"}`}
                        >
                          {user.isActive ? "Active" : "Suspended"}
                        </span>
                      </td>
                      <td>{new Date(user.createdAt).toLocaleDateString()}</td>
                      <td className="action-cell">
                        {user.admin ? (
                          <span className="muted small-text">Admin protected</span>
                        ) : (
                          <button
                            className={
                              user.isActive
                                ? "text-button danger"
                                : "text-button"
                            }
                            disabled={updatingUserId === user.id}
                            onClick={() => updateUserStatus(user)}
                          >
                            {updatingUserId === user.id
                              ? "Saving..."
                              : user.isActive
                                ? "Suspend"
                                : "Reactivate"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {!isLoadingUsers && users.length === 0 && (
                    <tr>
                      <td className="empty-table" colSpan="5">
                        No users match this search.
                      </td>
                    </tr>
                  )}
                  {isLoadingUsers && (
                    <tr>
                      <td className="empty-table" colSpan="5">
                        Loading users...
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="pagination">
              <span>
                Page {pagination.page} of {Math.max(pagination.pages, 1)}
              </span>
              <div>
                <button
                  className="secondary-button"
                  disabled={userPage <= 1 || isLoadingUsers}
                  onClick={() => setUserPage((page) => page - 1)}
                >
                  Previous
                </button>
                <button
                  className="secondary-button"
                  disabled={
                    userPage >= pagination.pages || isLoadingUsers
                  }
                  onClick={() => setUserPage((page) => page + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </section>
        ) : (
          <section className="content-card">
            <div className="section-heading">
              <div>
                <h2>Pending charity applications</h2>
                <p className="muted">
                  Review each application and approve or reject it.
                </p>
              </div>
              <span className="total-badge">{charities.length} pending</span>
            </div>
            {charitiesError && <p className="error-message">{charitiesError}</p>}
            {isLoadingCharities ? (
              <p className="empty-state">Loading applications...</p>
            ) : charities.length === 0 ? (
              <p className="empty-state">There are no pending applications.</p>
            ) : (
              <div className="application-list">
                {charities.map((charity) => (
                  <article className="application-card" key={charity.id}>
                    <div className="application-header">
                      <div>
                        <p className="eyebrow">SUBMITTED BY</p>
                        <h3>{charity.name}</h3>
                        <p className="muted">
                          {charity.owner?.name} · {charity.owner?.email}
                        </p>
                      </div>
                      <span className="status-pill pending">Pending</span>
                    </div>
                    <div className="application-details">
                      <p>
                        <strong>Registration number</strong>
                        <span>{charity.registrationNumber}</span>
                      </p>
                      <p>
                        <strong>Contact</strong>
                        <span>
                          {charity.contactEmail} · {charity.phone}
                        </span>
                      </p>
                      <p>
                        <strong>Address</strong>
                        <span>{charity.address}</span>
                      </p>
                    </div>
                    <p className="application-description">
                      {charity.description}
                    </p>
                    <label className="review-note">
                      Review note (optional)
                      <textarea
                        rows="2"
                        maxLength="1000"
                        value={reviewNotes[charity.id] || ""}
                        onChange={(event) =>
                          setReviewNotes((current) => ({
                            ...current,
                            [charity.id]: event.target.value,
                          }))
                        }
                      />
                    </label>
                    <div className="application-actions">
                      <button
                        className="primary-button"
                        disabled={reviewingCharityId === charity.id}
                        onClick={() => reviewCharity(charity, "approved")}
                      >
                        Approve
                      </button>
                      <button
                        className="danger-button"
                        disabled={reviewingCharityId === charity.id}
                        onClick={() => reviewCharity(charity, "rejected")}
                      >
                        Reject
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
            <button
              className="secondary-button refresh-button"
              onClick={() => setCharityRefresh((count) => count + 1)}
              disabled={isLoadingCharities}
            >
              Refresh applications
            </button>
          </section>
        )}
      </main>
    </div>
  );
};

export default App;
