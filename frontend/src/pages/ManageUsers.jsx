import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import Layout from "../components/Layout";
import DataTable from "../components/DataTable";
import SearchBar from "../components/SearchBar";
import FilterBar from "../components/FilterBar";

export default function ManageUsers() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      const res = await api.get("/admin/users");
      setUsers(res.data.data);
    } catch (err) {
      console.log(err);
    }
  };

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const matchesSearch =
        user.fullName.toLowerCase().includes(search.toLowerCase()) ||
        user.email.toLowerCase().includes(search.toLowerCase());
      const matchesRole = roleFilter === "ALL" || user.role === roleFilter;
      return matchesSearch && matchesRole;
    });
  }, [users, search, roleFilter]);

  return (
    <Layout>
      <div className="d-flex justify-content-between mb-4">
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
      <DataTable
        columns={["ID", "Name", "Email", "Role"]}
      >
        {filteredUsers.map((user) => (
          <tr key={user.id}>
            <td>{user.id}</td>
            <td>{user.fullName}</td>
            <td>{user.email}</td>
            <td>
              <span
                className={`badge ${
                  user.role === "ADMIN" ? "bg-danger" : "bg-primary"
                }`}
              >
                {user.role}
              </span>
            </td>
          </tr>
        ))}
      </DataTable>
    </Layout>
  );
}
