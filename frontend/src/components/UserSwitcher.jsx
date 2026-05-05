const ROLE_COLORS = {
  Admin:   "bg-blue-100 text-blue-700",
  Manager: "bg-orange-100 text-orange-700",
  Editor:  "bg-green-100 text-green-700",
  Viewer:  "bg-purple-100 text-purple-700",
  Support: "bg-red-100 text-red-700",
};

export default function UserSwitcher({ users, selectedUser, onSelect }) {
  if (!selectedUser) return null;

  return (
    <div className="flex items-center gap-3">
      {/* Role Pill */}
      <span className={`hidden sm:inline-flex px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider rounded-full ${ROLE_COLORS[selectedUser.role.name] || "bg-gray-100 text-gray-700"}`}>
        {selectedUser.role.name}
      </span>

      {/* Select Dropdown */}
      <div className="relative">
        <select
          id="user-switcher-select"
          value={selectedUser.id}
          onChange={(e) => {
            const user = users.find((u) => u.id === parseInt(e.target.value, 10));
            if (user) onSelect(user);
          }}
          className="appearance-none bg-gray-50 border border-gray-200 text-gray-900 text-sm font-medium rounded-xl pl-4 pr-10 py-2 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer transition-all shadow-sm"
        >
          {users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>
        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-gray-500">
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
        </div>
      </div>
    </div>
  );
}
