import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import Layout from "../components/Layout";
import DataTable from "../components/DataTable";
import SearchBar from "../components/SearchBar";
import FilterBar from "../components/FilterBar";
import ConfirmModal from "../components/ConfirmModal";
import { notify } from "../utils/notify";

export default function ManageUsers() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [showDelete, setShowDelete] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [showRole, setShowRole] = useState(false);
  const [roleTarget, setRoleTarget] = useState(null);
  const [pendingRole, setPendingRole] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const myEmail = localStorage.getItem("email") || "";

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      const res = await api.get("/admin/users");
      setUsers(res.data.data || []);
    } catch (err) {
      console.log(err);
      notify.error("Failed to load users");
    }
  };

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const matchesSearch =
        user.fullName?.toLowerCase().includes(search.toLowerCase()) ||
        user.email?.toLowerCase().includes(search.toLowerCase());
      const matchesRole = roleFilter === "ALL" || user.role === roleFilter;
      return matchesSearch && matchesRole;
    });
  }, [users, search, roleFilter]);

  /** Open confirmation before applying role change */
  const askChangeRole = (user, newRole) => {
    if (user.role === newRole) return;
    setRoleTarget(user);
    setPendingRole(newRole);
    setShowRole(true);
  };

  const cancelRoleChange = () => {
    setShowRole(false);
    setRoleTarget(null);
    setPendingRole(null);
  };

  const confirmRoleChange = async () => {
    if (!roleTarget || !pendingRole) return;
    try {
      setBusyId(roleTarget.id);
      const res = await api.put(`/admin/users/${roleTarget.id}/role`, {
        role: pendingRole,
      });
      const updated = res.data.data;
      setUsers((prev) =>
        prev.map((u) => (u.id === roleTarget.id ? { ...u, ...updated } : u))
      );
      notify.success(
        `${roleTarget.fullName} is now ${
          pendingRole === "ADMIN" ? "an Admin" : "a User"
        }`
      );
      cancelRoleChange();
    } catch (err) {
      notify.error(err.response?.data?.message || "Failed to update role");
    } finally {
      setBusyId(null);
    }
  };

  const askDelete = (user) => {
    setDeleteTarget(user);
    setShowDelete(true);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setBusyId(deleteTarget.id);
      await api.delete(`/admin/users/${deleteTarget.id}`);
      setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));
      notify.success("User deleted");
      setShowDelete(false);
      setDeleteTarget(null);
    } catch (err) {
      notify.error(err.response?.data?.message || "Failed to delete user");
    } finally {
      setBusyId(null);
    }
  };

  const roleMessage =
    roleTarget && pendingRole
      ? `Change role for ${roleTarget.fullName} (${roleTarget.email}) from ${roleTarget.role} to ${pendingRole}?`
      : "";

  return (
    <Layout>
      <h1 className="page-title">Manage Users</h1>
      <p className="page-subtitle">
        Search users, change roles (User / Admin), or delete accounts.
      </p>

      <div
        className="d-flex justify-content-between mb-4"
        style={{ flexWrap: "wrap", gap: 12 }}
      >
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search users..."
        />
        <FilterBar
          value={roleFilter}
          onChange={setRoleFilter}
          options={[
            { value: "ALL", label: "All Roles" },
            { value: "USER", label: "USER" },
            { value: "ADMIN", label: "ADMIN" },
          ]}
        />
      </div>

      <DataTable columns={["ID", "Name", "Email", "Role", "Actions"]}>
        {filteredUsers.map((user) => {
          const isSelf =
            myEmail &&
            user.email &&
            myEmail.toLowerCase() === user.email.toLowerCase();
          const busy = busyId === user.id;

          return (
            <tr key={user.id}>
              <td>{user.id}</td>
              <td className="fw-bold">
                {user.fullName}
                {isSelf && (
                  <span className="badge bg-secondary ms-2">You</span>
                )}
              </td>
              <td>{user.email}</td>
              <td>
                <select
                  className="form-select form-select-sm"
                  style={{ width: "auto", minWidth: 110 }}
                  value={user.role}
                  disabled={busy}
                  onChange={(e) => askChangeRole(user, e.target.value)}
                >
                  <option value="USER">USER</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </td>
              <td>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  disabled={busy}
                  onClick={() => askDelete(user)}
                >
                  Delete
                </button>
              </td>
            </tr>
          );
        })}
      </DataTable>

      {filteredUsers.length === 0 && (
        <p className="text-center text-muted mt-3">No users match.</p>
      )}

      <ConfirmModal
        show={showRole}
        title="Confirm role change"
        message={roleMessage}
        confirmLabel="Change role"
        confirmVariant="primary"
        headerVariant="primary"
        onConfirm={confirmRoleChange}
        onCancel={cancelRoleChange}
      />

      <ConfirmModal
        show={showDelete}
        title="Delete user"
        message={
          deleteTarget
            ? `Delete ${deleteTarget.fullName} (${deleteTarget.email})? Their submissions and progress will be removed. This cannot be undone.`
            : ""
        }
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => {
          setShowDelete(false);
          setDeleteTarget(null);
        }}
      />
    </Layout>
  );
}
