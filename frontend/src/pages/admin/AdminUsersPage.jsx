import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Badge } from "@/components/ui/badge";

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);

  useEffect(() => {
    api.get("/admin/users").then(({ data }) => setUsers(data));
  }, []);

  return (
    <div className="p-8 lg:p-10" data-testid="admin-users-page">
      <div className="overline text-zinc-500 mb-2">People</div>
      <h1 className="font-display text-4xl font-bold tracking-tight">Customers</h1>
      <p className="text-sm text-zinc-500 mt-2">{users.length} accounts</p>

      <div className="mt-8 border border-zinc-200 bg-white rounded-md overflow-hidden">
        <table className="w-full text-sm">
          <thead className="text-xs text-zinc-500 border-b border-zinc-200">
            <tr>
              <th className="text-left px-5 py-3 font-medium">Name</th>
              <th className="text-left px-5 py-3 font-medium">Email</th>
              <th className="text-left px-5 py-3 font-medium">Role</th>
              <th className="text-left px-5 py-3 font-medium">Joined</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-zinc-100 hover:bg-zinc-50">
                <td className="px-5 py-3 font-semibold">{u.name}</td>
                <td className="px-5 py-3 text-zinc-600">{u.email}</td>
                <td className="px-5 py-3">
                  <Badge className={`${u.role === "admin" ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-900"} rounded-sm border-0 capitalize`}>{u.role}</Badge>
                </td>
                <td className="px-5 py-3 text-zinc-600 font-mono-tab text-xs">{u.created_at ? new Date(u.created_at).toLocaleDateString() : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
