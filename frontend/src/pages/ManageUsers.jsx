import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import api from "../api/axios";
import Layout from "../components/Layout";
import DataTable from "../components/DataTable";
import SearchBar from "../components/SearchBar";
import FilterBar from "../components/FilterBar";
import ConfirmModal from "../components/ConfirmModal";
import { notify } from "../utils/notify";

export default function ManageUsers() {
  const { t } = useTranslation();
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
      notify.error(t("admin_page.failed_load_users"));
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
        t("admin_page.role_changed", {
          name: roleTarget.fullName,
          role: t(pendingRole === "ADMIN" ? "admin_page.role_admin" : "admin_page.role_user"),
        })
      );
      cancelRoleChange();
    } catch (err) {
      notify.error(err.response?.data?.message || t("admin_page.failed_update_role"));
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
      notify.success(t("admin_page.user_deleted"));
      setShowDelete(false);
      setDeleteTarget(null);
    } catch (err) {
      notify.error(err.response?.data?.message || t("admin_page.failed_delete_user"));
    } finally {
      setBusyId(null);
    }
  };

  const roleMessage =
    roleTarget && pendingRole
      ? t("admin_page.role_change_msg", {
          name: roleTarget.fullName,
          email: roleTarget.email,
          from: roleTarget.role,
          to: pendingRole,
        })
      : "";

  return (
    <Layout>
      <header className="page-header">
        <h1 className="page-title">{t("admin_page.manage_users_title")}</h1>
        <p className="page-subtitle">
          {t("admin_page.manage_users_subtitle")}
        </p>
      </header>

      <div className="page-toolbar">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder={t("admin_page.search_users")}
        />
        <FilterBar
          value={roleFilter}
          onChange={setRoleFilter}
          options={[
            { value: "ALL", label: t("admin_page.all_roles") },
            { value: "USER", label: "USER" },
            { value: "ADMIN", label: "ADMIN" },
          ]}
        />
      </div>

      <DataTable columns={[t("admin_page.col_id"), t("admin_page.col_name"), t("admin_page.col_email"), t("admin_page.col_role"), t("admin_page.col_actions")]}>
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
                  <span className="badge badge-muted ms-2">{t("admin_page.you")}</span>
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
                  {t("common.delete")}
                </button>
              </td>
            </tr>
          );
        })}
      </DataTable>

      {filteredUsers.length === 0 && (
        <p className="text-center text-muted mt-3">{t("admin_page.no_users")}</p>
      )}

      <ConfirmModal
        show={showRole}
        title={t("admin_page.confirm_role")}
        message={roleMessage}
        confirmLabel={t("admin_page.change_role")}
        confirmVariant="primary"
        headerVariant="primary"
        onConfirm={confirmRoleChange}
        onCancel={cancelRoleChange}
      />

      <ConfirmModal
        show={showDelete}
        title={t("admin_page.delete_user")}
        message={
          deleteTarget
            ? t("admin_page.delete_user_msg", {
                name: deleteTarget.fullName,
                email: deleteTarget.email,
              })
            : ""
        }
        confirmLabel={t("common.delete")}
        onConfirm={confirmDelete}
        onCancel={() => {
          setShowDelete(false);
          setDeleteTarget(null);
        }}
      />
    </Layout>
  );
}
