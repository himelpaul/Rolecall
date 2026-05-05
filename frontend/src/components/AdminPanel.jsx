import { useState } from "react";
import { sendNotification } from "../api/api";

const ROLE_COLORS = {
  Admin:   "peer-checked:bg-blue-50 peer-checked:text-blue-700 peer-checked:border-blue-500",
  Manager: "peer-checked:bg-orange-50 peer-checked:text-orange-700 peer-checked:border-orange-500",
  Editor:  "peer-checked:bg-green-50 peer-checked:text-green-700 peer-checked:border-green-500",
  Viewer:  "peer-checked:bg-purple-50 peer-checked:text-purple-700 peer-checked:border-purple-500",
  Support: "peer-checked:bg-red-50 peer-checked:text-red-700 peer-checked:border-red-500",
};

export default function AdminPanel({ roles, onSent }) {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [target, setTarget] = useState("all");
  const [selectedRoles, setSelectedRoles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const toggleRole = (id) => setSelectedRoles((p) => p.includes(id) ? p.filter((r) => r !== id) : [...p, id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    if (target === "roles" && selectedRoles.length === 0) {
      setFeedback({ type: "error", text: "Select at least one role to target." });
      setTimeout(() => setFeedback(null), 3000);
      return;
    }
    setLoading(true);
    try {
      await sendNotification({ title: title.trim(), message: message.trim(), target, role_ids: target === "roles" ? selectedRoles : [] });
      setTitle(""); setMessage(""); setTarget("all"); setSelectedRoles([]);
      setFeedback({ type: "success", text: "Notification sent successfully!" });
      setTimeout(() => setFeedback(null), 3000);
      onSent?.();
    } catch {
      setFeedback({ type: "error", text: "Failed to send notification." });
      setTimeout(() => setFeedback(null), 3000);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600">
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4"><path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" /></svg>
          </div>
          <div>
            <h2 className="text-sm font-semibold text-gray-900">Compose Notification</h2>
            <p className="text-xs text-gray-500">Dispatch messages instantly to users</p>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-gray-200 text-gray-700 text-[10px] font-bold uppercase tracking-wider">Admin Only</span>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="p-6 space-y-6">
        <div className="space-y-1.5">
          <label htmlFor="notif-title" className="block text-xs font-bold text-gray-500 uppercase tracking-wider">Title</label>
          <input id="notif-title" required type="text" placeholder="e.g. System Maintenance" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all" />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="notif-message" className="block text-xs font-bold text-gray-500 uppercase tracking-wider">Message</label>
          <textarea id="notif-message" required rows={3} placeholder="Write your message here..." value={message} onChange={(e) => setMessage(e.target.value)} className="w-full bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all resize-none" />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Audience</p>
          <div className="inline-flex bg-gray-50 p-1 rounded-xl border border-gray-200">
            {[ {v: "all", l: "All Users"}, {v: "roles", l: "By Role"} ].map((o) => (
              <label key={o.v} className={`px-4 py-1.5 rounded-lg text-sm font-semibold cursor-pointer transition-all select-none ${target === o.v ? 'bg-white text-blue-600 shadow-sm ring-1 ring-gray-900/5' : 'text-gray-500 hover:text-gray-900'}`}>
                <input type="radio" name="audience" value={o.v} checked={target === o.v} onChange={() => { setTarget(o.v); setSelectedRoles([]); }} className="sr-only" />
                {o.l}
              </label>
            ))}
          </div>
        </div>

        {target === "roles" && (
          <div className="space-y-2 pt-2 border-t border-gray-100">
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Select Target Roles</p>
            <div className="flex flex-wrap gap-2">
              {roles.map((role) => (
                <label key={role.id} className="relative cursor-pointer">
                  <input type="checkbox" checked={selectedRoles.includes(role.id)} onChange={() => toggleRole(role.id)} className="peer sr-only" />
                  <div className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-medium border border-gray-200 bg-gray-50 text-gray-600 transition-all ${ROLE_COLORS[role.name] || 'peer-checked:bg-gray-100 peer-checked:text-gray-900 peer-checked:border-gray-400'}`}>
                    {selectedRoles.includes(role.id) && <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" className="w-3 h-3"><path d="M2 6l3 3 5-5" /></svg>}
                    {role.name}
                  </div>
                </label>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-2">
          <div className="flex-1">
            {feedback && (
              <p className={`text-sm font-medium ${feedback.type === 'success' ? 'text-green-600' : 'text-red-600'}`}>
                {feedback.type === 'success' ? '✓ ' : '⚠ '} {feedback.text}
              </p>
            )}
          </div>
          <button type="submit" disabled={loading} className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 focus:ring-4 focus:ring-blue-500/20 transition-all disabled:opacity-50 shadow-sm">
            {loading ? (
              <><span className="animate-spin w-4 h-4 border-2 border-white/30 border-t-white rounded-full"></span> Sending...</>
            ) : (
              <><svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4"><path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" /></svg> Send Now</>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
