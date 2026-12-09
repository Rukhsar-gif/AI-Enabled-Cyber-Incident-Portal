
import { useEffect, useState } from 'react';
import { usersAPI } from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  Users,
  Shield,
  UserCheck,
  Mail,
  Activity,
  RefreshCw,
  X
} from 'lucide-react';

export default function UserManagementPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [confirmUser, setConfirmUser] = useState(null);
  const [toast, setToast] = useState(null);

  const { user: currentUser } = useAuth();

  // Fetch all registered users
  const fetchUsers = async () => {
    setLoading(true);

    try {
      const res = await usersAPI.getAll();
      setUsers(res.data || []);
    } catch (err) {
      console.error('Failed to fetch users:', err);
      setToast({
        type: 'error',
        message: 'Failed to load users. Please try again.'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let ignore = false;

    usersAPI.getAll()
      .then(res => {
        if (!ignore) {
          setUsers(res.data || []);
        }
      })
      .catch(err => {
        console.error('Failed to fetch users:', err);
      })
      .finally(() => {
        if (!ignore) {
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, []);

  // Identify roles using exact role names
  const getUserRole = user => {
    const roles = user.roles || [];

    const isSuperAdmin = roles.includes('ROLE_SUPER_ADMIN');
    const isAdmin = roles.includes('ROLE_ADMIN');
    const isAnalyst = roles.includes('ROLE_ANALYST');

    let roleLabel;

    if (isSuperAdmin) {
      roleLabel = 'SUPER ADMIN';
    } else if (isAdmin) {
      roleLabel = 'ADMINISTRATOR';
    } else if (isAnalyst) {
      roleLabel = 'SOC ANALYST';
    } else {
      roleLabel = 'USER';
    }

    return {
      isSuperAdmin,
      isAdmin,
      isAnalyst,
      roleLabel,
      isPrivileged: isSuperAdmin || isAdmin
    };
  };

  // Prepare role change confirmation
  const handleRoleChange = (user, newRole) => {
    const { isSuperAdmin } = getUserRole(user);

    // Super Admin cannot be modified here
    if (isSuperAdmin || !newRole) {
      return;
    }

    setConfirmUser({
      user,
      role: newRole
    });
  };

  // Confirm and update user role
  const confirmRoleChange = async () => {
    if (!confirmUser) return;

    const { user, role } = confirmUser;

    setConfirmUser(null);
    setUpdatingId(user.id);

    try {
      await usersAPI.updateRole(user.id, role);

      setToast({
        type: 'success',
        message: `@${user.username}'s role was changed to ${role}.`
      });

      await fetchUsers();
    } catch (err) {
      console.error('Failed to update user role:', err);

      setToast({
        type: 'error',
        message: `Failed to change @${user.username}'s role.`
      });
    } finally {
      setUpdatingId(null);

      setTimeout(() => {
        setToast(null);
      }, 3000);
    }
  };

  if (loading) {
    return (
      <div className="page-container">
        <div className="loading-spinner">
          <div className="spinner" />
        </div>
      </div>
    );
  }

  const analystCount = users.filter(user =>
    getUserRole(user).isAnalyst
  ).length;

  const adminCount = users.filter(user => {
    const role = getUserRole(user);
    return role.isAdmin || role.isSuperAdmin;
  }).length;

  return (
    <div className="page-container">

      {/* Role Change Confirmation */}
      {confirmUser && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
          }}
        >
          <div
            className="card"
            style={{
              width: '90%',
              maxWidth: 420,
              padding: 24
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <h3 style={{ margin: 0 }}>
                Confirm Role Change
              </h3>

              <button
                onClick={() => setConfirmUser(null)}
                style={{
                  background: 'none',
                  border: 0,
                  color: '#94a3b8',
                  cursor: 'pointer'
                }}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <p style={{ marginTop: 16, color: '#94a3b8' }}>
              Are you sure you want to change{' '}
              <strong style={{ color: '#f8fafc' }}>
                @{confirmUser.user.username}
              </strong>{' '}
              to{' '}
              <strong style={{ color: '#60a5fa' }}>
                {confirmUser.role}
              </strong>?
            </p>

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 10,
                marginTop: 20
              }}
            >
              <button
                className="btn btn-secondary"
                onClick={() => setConfirmUser(null)}
              >
                Cancel
              </button>

              <button
                className="btn btn-primary"
                onClick={confirmRoleChange}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            top: 20,
            right: 20,
            zIndex: 1100,
            padding: '12px 18px',
            borderRadius: 6,
            backgroundColor:
              toast.type === 'success' ? '#16a34a' : '#dc2626',
            color: '#fff',
            boxShadow: '0 4px 12px rgba(0,0,0,.25)'
          }}
        >
          {toast.message}
        </div>
      )}

      {/* Page Header */}
      <div
        className="page-header"
        style={{
          marginBottom: 'var(--space-6)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}
      >
        <div>
          <h1>Admin User Management</h1>
          <p>
            Manage SOC analyst accounts, assign role permissions,
            and review active analyst workloads
          </p>
        </div>

        <button
          className="btn btn-secondary btn-sm"
          onClick={fetchUsers}
          title="Refresh User List"
        >
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      {/* Statistics */}
      <div
        className="stats-grid"
        style={{ marginBottom: 'var(--space-6)' }}
      >
        <Stat
          title="Total Registered Users"
          value={users.length}
          icon={<Users size={20} />}
        />

        <Stat
          title="SOC Analysts"
          value={analystCount}
          icon={<UserCheck size={20} />}
        />

        <Stat
          title="System Administrators"
          value={adminCount}
          icon={<Shield size={20} />}
        />
      </div>

      {/* User Table */}
      <div
        className="card"
        style={{ padding: 0, overflow: 'hidden' }}
      >
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            textAlign: 'left'
          }}
        >
          <thead>
            <tr
              style={{
                borderBottom: '1px solid var(--color-border)',
                backgroundColor: 'rgba(15,23,42,.6)'
              }}
            >
              {[
                'User',
                'Role',
                'Email',
                'Workload (Active / Total)',
                'Actions'
              ].map((heading, index) => (
                <th
                  key={heading}
                  style={{
                    padding: 16,
                    fontSize: 12,
                    color: '#94a3b8',
                    textTransform: 'uppercase',
                    textAlign: index === 4 ? 'right' : 'left'
                  }}
                >
                  {heading}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {users.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  style={{
                    padding: 32,
                    textAlign: 'center',
                    color: '#94a3b8'
                  }}
                >
                  No users found. Click Refresh to reload.
                </td>
              </tr>
            ) : (
              users.map(user => {
                const {
                  isSuperAdmin,
                  isAdmin,
                  isAnalyst,
                  roleLabel
                } = getUserRole(user);

                const self =
                  currentUser?.username === user.username;

                const canChangeRole = !isSuperAdmin;
                const currentRole = isAdmin
                  ? 'ADMIN'
                  : isAnalyst
                    ? 'ANALYST'
                    : 'USER';

                const avatarColor = isSuperAdmin
                  ? '#a78bfa'
                  : isAdmin
                    ? '#ef4444'
                    : '#3b82f6';

                return (
                  <tr
                    key={user.id}
                    style={{
                      borderBottom: '1px solid var(--color-border)',
                      transition: 'background-color .2s ease'
                    }}
                  >
                    {/* User Details */}
                    <td style={{ padding: 16 }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 12
                        }}
                      >
                        <div
                          style={{
                            width: 36,
                            height: 36,
                            borderRadius: '50%',
                            backgroundColor: `${avatarColor}22`,
                            color: avatarColor,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 700,
                            fontSize: 14
                          }}
                        >
                          {(user.fullName || user.username)
                            .charAt(0)
                            .toUpperCase()}
                        </div>

                        <div>
                          <div
                            style={{
                              fontWeight: 600,
                              color: '#f8fafc',
                              fontSize: 14
                            }}
                          >
                            {user.fullName || user.username}

                            {self && (
                              <span
                                style={{
                                  fontSize: 10,
                                  background: '#3b82f6',
                                  color: '#fff',
                                  padding: '2px 6px',
                                  borderRadius: 4,
                                  marginLeft: 6
                                }}
                              >
                                YOU
                              </span>
                            )}
                          </div>

                          <div
                            style={{
                              fontSize: 12,
                              color: '#64748b'
                            }}
                          >
                            @{user.username}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Role Badge */}
                    <td style={{ padding: 16 }}>
                      <span
                        style={{
                          padding: '4px 10px',
                          borderRadius: 9999,
                          fontSize: 11,
                          fontWeight: 700,
                          backgroundColor: isSuperAdmin
                            ? 'rgba(167,139,250,.15)'
                            : isAdmin
                              ? 'rgba(239,68,68,.15)'
                              : 'rgba(59,130,246,.15)',
                          color: isSuperAdmin
                            ? '#a78bfa'
                            : isAdmin
                              ? '#ef4444'
                              : '#60a5fa',
                          border: `1px solid ${
                            isSuperAdmin
                              ? 'rgba(167,139,250,.3)'
                              : isAdmin
                                ? 'rgba(239,68,68,.3)'
                                : 'rgba(59,130,246,.3)'
                          }`
                        }}
                      >
                        {roleLabel}
                      </span>
                    </td>

                    {/* Email */}
                    <td
                      style={{
                        padding: 16,
                        fontSize: 13,
                        color: '#cbd5e1'
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6
                        }}
                      >
                        <Mail
                          size={14}
                          style={{ color: '#64748b' }}
                        />
                        {user.email || 'N/A'}
                      </div>
                    </td>

                    {/* Workload */}
                    <td style={{ padding: 16 }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8
                        }}
                      >
                        <Activity
                          size={14}
                          style={{
                            color:
                              user.activeAssigned > 0
                                ? '#f97316'
                                : '#10b981'
                          }}
                        />

                        <span
                          style={{
                            fontSize: 13,
                            fontWeight: 600,
                            color:
                              user.activeAssigned > 0
                                ? '#f97316'
                                : '#f8fafc'
                          }}
                        >
                          {user.activeAssigned || 0} Active
                        </span>

                        <span
                          style={{
                            fontSize: 12,
                            color: '#64748b'
                          }}
                        >
                          ({user.totalAssigned || 0} Total)
                        </span>
                      </div>
                    </td>

                    {/* Actions */}
                    <td
                      style={{
                        padding: 16,
                        textAlign: 'right'
                      }}
                    >
                      <select
                        className="form-input"
                        style={{ width: 150, display: 'inline-block' }}
                        aria-label={`Role for ${user.username}`}
                        value={canChangeRole ? currentRole : 'ADMIN'}
                        onChange={e => handleRoleChange(user, e.target.value)}
                        disabled={
                          updatingId === user.id ||
                          self ||
                          !canChangeRole
                        }
                        title={
                          self
                            ? 'Cannot change your own role'
                            : isSuperAdmin
                              ? 'Super Admin role is protected'
                              : 'Change this account\'s role'
                        }
                      >
                        <option value="USER">User</option>
                        <option value="ANALYST">SOC Analyst</option>
                        <option value="ADMIN">Administrator</option>
                      </select>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Stat({ title, value, icon }) {
  return (
    <div className="stat-card">
      <div className="stat-card-header">
        <div className="stat-card-title">
          {title}
        </div>

        <div className="stat-card-icon">
          {icon}
        </div>
      </div>

      <div className="stat-card-value">
        {value}
      </div>
    </div>
  );
}
