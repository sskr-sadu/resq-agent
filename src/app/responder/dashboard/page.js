"use client";
import { useState, useEffect } from "react";
import {
  Shield, Users, MapPin, Phone,
  Search, ChevronRight, Activity,
  Bell, Map, CheckCircle, Clock, AlertTriangle
} from "lucide-react";
import { supabase } from "@/lib/supabase";

const urgencyConfig = {
  critical: { color: "bg-red-100 text-red-700 border-red-200", dot: "bg-red-500", label: "Critical", bar: "bg-red-500" },
  high: { color: "bg-orange-100 text-orange-700 border-orange-200", dot: "bg-orange-500", label: "High", bar: "bg-orange-500" },
  medium: { color: "bg-yellow-100 text-yellow-700 border-yellow-200", dot: "bg-yellow-500", label: "Medium", bar: "bg-yellow-500" },
  low: { color: "bg-green-100 text-green-700 border-green-200", dot: "bg-green-500", label: "Low", bar: "bg-green-500" },
};

const statusConfig = {
  waiting: { color: "text-red-500", label: "Awaiting Help" },
  buddy_assigned: { color: "text-orange-500", label: "Buddy Assigned" },
  safe: { color: "text-green-500", label: "Safe" },
  in_progress: { color: "text-blue-500", label: "Help In Progress" },
};

export default function ResponderDashboard() {
  const [activeTab, setActiveTab] = useState("triage");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [patients, setPatients] = useState([]);
  const [responder, setResponder] = useState(null);
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [disasterLoading, setDisasterLoading] = useState(false);
  const [disasterResult, setDisasterResult] = useState(null);
  const [disasterError, setDisasterError] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      // Get current responder
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: responderData } = await supabase
          .from("responders")
          .select("*")
          .eq("id", user.id)
          .single();
        setResponder(responderData);
      }

      // Get all users
      const { data: users } = await supabase
        .from("users")
        .select("*");
      setPatients(users || []);

      // Get queue
      const { data: queueData } = await supabase
        .from("response_queue")
        .select("*, users(*)")
        .in("status", ["pending", "in_progress"]);
      setQueue(queueData || []);

    } catch (err) {
      console.error("Error loading data:", err);
    } finally {
      setLoading(false);
    }
  }

  const handleAccept = async (patient) => {
    if (!responder) return;
    setActionLoading(true);
    try {
      await fetch("/api/notification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "accept",
          responderId: responder.id,
          userId: patient.id,
        }),
      });

      await supabase
        .from("responders")
        .update({ status: "busy" })
        .eq("id", responder.id);

      setResponder({ ...responder, status: "busy" });
      setSelectedPatient(null);
      await loadData();
    } catch (err) {
      console.error("Accept error:", err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleComplete = async (patient) => {
    if (!responder) return;
    setActionLoading(true);
    try {
      await fetch("/api/notification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "complete",
          responderId: responder.id,
          userId: patient.id,
        }),
      });

      setResponder({ ...responder, status: "free" });
      setSelectedPatient(null);
      await loadData();
    } catch (err) {
      console.error("Complete error:", err);
    } finally {
      setActionLoading(false);
    }
  };

  const markSafe = async (patient) => {
    await supabase
      .from("users")
      .update({ needs_help: false, help_status: "safe" })
      .eq("id", patient.id);
    setSelectedPatient(null);
    await loadData();
  };

  const addToResponseQueue = async ({ userId, disasterId, priorityScore }) => {
    const { data: existing } = await supabase
      .from("response_queue")
      .select("id, status")
      .eq("user_id", userId)
      .in("status", ["pending", "in_progress"])
      .maybeSingle();

    if (existing?.id) {
      await supabase
        .from("response_queue")
        .update({
          disaster_id: disasterId,
          priority_score: priorityScore,
          status: existing.status || "pending",
        })
        .eq("id", existing.id);
    } else {
      await supabase.from("response_queue").insert({
        user_id: userId,
        disaster_id: disasterId,
        priority_score: priorityScore,
        status: "pending",
      });
    }

    await supabase
      .from("users")
      .update({ needs_help: true, help_status: "pending" })
      .eq("id", userId);
  };

  const triggerDemoDisaster = async () => {
    if (disasterLoading) return;
    if (!responder) {
      setDisasterError("Please log in as a responder before triggering a disaster.");
      return;
    }

    setDisasterLoading(true);
    setDisasterError("");
    setDisasterResult(null);
    setActiveTab("triage");

    try {
      const demoRes = await fetch("/api/monitor?action=demo&location=Responder%20Demo");
      if (!demoRes.ok) throw new Error("Could not create demo disaster.");

      const demoData = await demoRes.json();
      if (!demoData.success) throw new Error("Demo disaster failed.");

      // Blank area makes the demo affect all registered profiles instead of
      // only users whose address matches one city.
      const disaster = {
        ...demoData.alert,
        id: demoData.alert?.id || `responder-demo-${Date.now()}`,
        area: "",
      };

      const rankRes = await fetch("/api/ranking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ disaster }),
      });
      if (!rankRes.ok) throw new Error("Could not rank affected users.");

      const rankData = await rankRes.json();
      const rankedUsers = rankData.rankedUsers || [];

      if (rankedUsers.length === 0) {
        setDisasterResult({
          alert: demoData.alert,
          affected: 0,
          queued: 0,
          message: "Demo disaster created, but no user profiles were available to queue.",
        });
        await loadData();
        return;
      }

      const decisionRes = await fetch("/api/decision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rankedUsers, disaster }),
      });
      if (!decisionRes.ok) throw new Error("Could not create response plan.");

      const decisionData = await decisionRes.json();
      const decisionMap = decisionData.decisionMap || [];

      await fetch("/api/notification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "notify",
          decisionMap,
          disaster,
        }),
      });

      for (const decision of decisionMap) {
        await addToResponseQueue({
          userId: decision.userId,
          disasterId: disaster.id,
          priorityScore: decision.priorityScore,
        });
      }

      setDisasterResult({
        alert: demoData.alert,
        affected: rankedUsers.length,
        queued: decisionMap.length,
        topPriority: rankedUsers[0]?.name,
        message: "Demo disaster triggered and response queue updated.",
      });

      await loadData();
    } catch (err) {
      console.error("Disaster trigger error:", err);
      setDisasterError(err?.message || "Could not trigger disaster.");
    } finally {
      setDisasterLoading(false);
    }
  };

  const filtered = patients.filter(p => {
    const matchSearch =
      p.name?.toLowerCase().includes(search.toLowerCase()) ||
      p.address?.toLowerCase().includes(search.toLowerCase());
    return matchSearch;
  });

  const stats = {
    total: patients.length,
    needsHelp: patients.filter(p => p.needs_help).length,
    helped: patients.filter(p => p.help_status === "helped").length,
    inQueue: queue.length,
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-red-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-500">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col max-w-2xl mx-auto">

      {/* Header */}
      <div className="bg-red-700 text-white p-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield className="w-6 h-6" />
          <div>
            <p className="font-bold text-lg">ResQ Responder</p>
            <p className="text-red-200 text-xs">{responder?.name || "Responder"} — {responder?.role || "Role"}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className={`rounded-full px-3 py-1 text-xs font-bold ${responder?.status === "busy" ? "bg-orange-500" : "bg-green-500"}`}>
            {responder?.status === "busy" ? "BUSY" : "FREE"}
          </div>
          <Bell className="w-5 h-5" />
        </div>
      </div>

      <div className="flex-1 overflow-auto pb-20">

        {/* Responder Status Banner */}
        {responder?.status === "busy" && (
          <div className="bg-orange-100 border-b border-orange-200 p-3 text-center">
            <p className="text-orange-800 text-sm font-medium">
              🚑 You are currently helping someone. Complete the task to become available again.
            </p>
          </div>
        )}

        {/* Triage Tab */}
        {activeTab === "triage" && (
          <div className="p-4 space-y-4">

            {/* Disaster Trigger */}
            {responder && (
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-red-100">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="bg-red-100 rounded-xl p-2">
                    <AlertTriangle className="w-5 h-5 text-red-600" />
                  </div>
                  <div>
                    <p className="font-bold text-gray-800">Disaster Drill</p>
                    <p className="text-xs text-gray-500 mt-1">
                      Simulate a critical disaster and queue impacted users for response.
                    </p>
                  </div>
                </div>
                <button
                  onClick={triggerDemoDisaster}
                  disabled={disasterLoading}
                  className="bg-red-600 hover:bg-red-700 text-white rounded-xl px-4 py-2 text-sm font-bold whitespace-nowrap disabled:opacity-60 flex items-center gap-2"
                >
                  {disasterLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Triggering
                    </>
                  ) : (
                    "Trigger Disaster"
                  )}
                </button>
              </div>

              {disasterResult && (
                <div className="mt-4 bg-red-50 border border-red-100 rounded-xl p-3">
                  <p className="text-sm font-bold text-red-800">
                    {disasterResult.alert?.type || "Demo disaster"} triggered
                  </p>
                  <p className="text-xs text-red-700 mt-1">
                    {disasterResult.message}
                    {disasterResult.queued > 0 &&
                      ` ${disasterResult.queued} case${disasterResult.queued === 1 ? "" : "s"} added to the queue.`}
                  </p>
                  {disasterResult.topPriority && (
                    <p className="text-xs text-red-700 mt-1">
                      Top priority: {disasterResult.topPriority}
                    </p>
                  )}
                </div>
              )}

              {disasterError && (
                <p className="mt-3 bg-red-50 text-red-600 text-sm rounded-xl p-3">
                  {disasterError}
                </p>
              )}
            </div>
            )}

            {/* Stats */}
            <div className="grid grid-cols-4 gap-2">
              {[
                { label: "Total", value: stats.total, color: "bg-blue-50 text-blue-700" },
                { label: "Needs Help", value: stats.needsHelp, color: "bg-red-50 text-red-700" },
                { label: "In Queue", value: stats.inQueue, color: "bg-orange-50 text-orange-700" },
                { label: "Helped", value: stats.helped, color: "bg-green-50 text-green-700" },
              ].map(({ label, value, color }) => (
                <div key={label} className={`${color} rounded-xl p-3 text-center`}>
                  <p className="font-bold text-xl">{value}</p>
                  <p className="text-xs">{label}</p>
                </div>
              ))}
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name or address..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full bg-white border border-gray-200 rounded-xl p-3 pl-9 text-gray-800 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            {/* Filter */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              {["all", "needs_help", "in_progress", "helped"].map(f => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${filter === f ? "bg-red-600 text-white" : "bg-white text-gray-600 border border-gray-200"}`}
                >
                  {f.replace(/_/g, " ").charAt(0).toUpperCase() + f.replace(/_/g, " ").slice(1)}
                </button>
              ))}
            </div>

            {/* Patient List */}
            <div className="space-y-3">
              {filtered.map(patient => (
                <button
                  key={patient.id}
                  onClick={() => setSelectedPatient(patient)}
                  className="w-full bg-white rounded-2xl p-4 shadow-sm border border-gray-100 text-left"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className={`w-3 h-3 rounded-full flex-shrink-0 ${patient.needs_help ? "bg-red-500 animate-pulse" : "bg-green-500"}`} />
                      <p className="font-bold text-gray-800">{patient.name}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-2 py-1 rounded-full ${patient.needs_help ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"}`}>
                        {patient.needs_help ? "Needs Help" : patient.help_status === "helped" ? "Helped ✓" : "OK"}
                      </span>
                      <ChevronRight className="w-4 h-4 text-gray-400" />
                    </div>
                  </div>
                  <div className="flex items-center gap-1 mb-2">
                    <MapPin className="w-3 h-3 text-gray-400" />
                    <p className="text-xs text-gray-400">{patient.address}</p>
                  </div>
                  <div className="flex gap-1 flex-wrap">
                    {patient.disability_type && (
                      <span className="bg-blue-50 text-blue-700 text-xs px-2 py-0.5 rounded-full">{patient.disability_type}</span>
                    )}
                    {patient.devices?.slice(0, 2).map(d => (
                      <span key={d} className="bg-purple-50 text-purple-700 text-xs px-2 py-0.5 rounded-full">{d}</span>
                    ))}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Queue Tab */}
        {activeTab === "overview" && (
          <div className="p-4 space-y-4">
            <p className="font-bold text-gray-800 text-lg">Response Queue</p>

            {queue.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center">
                <CheckCircle className="w-10 h-10 text-green-400 mx-auto mb-3" />
                <p className="text-gray-500">No active cases in queue</p>
              </div>
            ) : (
              queue.map((item, i) => (
                <div key={item.id} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold ${item.status === "in_progress" ? "bg-blue-500" : "bg-orange-500"}`}>
                        {i + 1}
                      </div>
                      <p className="font-bold text-gray-800">{item.users?.name}</p>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full ${item.status === "in_progress" ? "bg-blue-100 text-blue-700" : "bg-orange-100 text-orange-700"}`}>
                      {item.status === "in_progress" ? "In Progress" : "Pending"}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400">Priority Score: {item.priority_score}/100</p>
                  <p className="text-xs text-gray-400">{item.users?.address}</p>
                </div>
              ))
            )}

            {/* Responder Skills */}
            {responder?.skills?.length > 0 && (
              <div className="bg-white rounded-2xl p-4 shadow-sm">
                <p className="font-bold text-gray-800 mb-3">Your Skills</p>
                <div className="flex gap-2 flex-wrap">
                  {responder.skills.map(skill => (
                    <span key={skill} className="bg-red-50 text-red-700 text-xs px-2 py-1 rounded-full border border-red-200">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Activity Tab */}
        {activeTab === "activity" && (
          <div className="p-4 space-y-3">
            <p className="font-bold text-gray-800 text-lg">Recent Activity</p>
            {[
              { time: "2 min ago", event: "🆘 SOS received from a user", type: "danger" },
              { time: "8 min ago", event: "✅ Help completed for previous user", type: "success" },
              { time: "15 min ago", event: "⚡ New disaster alert detected", type: "warning" },
              { time: "22 min ago", event: "🔴 New user marked as critical", type: "danger" },
              { time: "35 min ago", event: "✅ User confirmed safe", type: "success" },
            ].map((item, i) => (
              <div key={i} className="bg-white rounded-xl p-4 shadow-sm flex items-start gap-3">
                <div className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${item.type === "danger" ? "bg-red-500" : item.type === "warning" ? "bg-yellow-500" : "bg-green-500"}`} />
                <div>
                  <p className="text-sm text-gray-800">{item.event}</p>
                  <p className="text-xs text-gray-400 mt-1">{item.time}</p>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>

      {/* Patient Detail Modal */}
      {selectedPatient && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-end justify-center z-50"
          onClick={() => setSelectedPatient(null)}
        >
          <div
            className="bg-white rounded-t-3xl p-6 w-full max-w-2xl max-h-[85vh] overflow-auto"
            onClick={e => e.stopPropagation()}
          >
            <div className="w-12 h-1 bg-gray-200 rounded-full mx-auto mb-4" />
            <div className="flex items-center justify-between mb-4">
              <p className="font-bold text-gray-800 text-xl">{selectedPatient.name}</p>
              <span className={`text-sm px-3 py-1 rounded-full ${selectedPatient.needs_help ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"}`}>
                {selectedPatient.needs_help ? "Needs Help" : "OK"}
              </span>
            </div>

            <div className="space-y-3 mb-6">
              {[
                { label: "Address", value: selectedPatient.address },
                { label: "Disability", value: selectedPatient.disability_type },
                { label: "Mobility", value: selectedPatient.mobility_status },
                { label: "Medical Devices", value: selectedPatient.devices?.join(", ") },
                { label: "Needs Refrigeration", value: selectedPatient.needs_refrigeration ? "Yes ❄" : "No" },
                { label: "Emergency Contact", value: selectedPatient.emergency_contact_name },
                { label: "Contact Phone", value: selectedPatient.emergency_contact_phone },
                { label: "Help Status", value: selectedPatient.help_status || "none" },
              ].map(({ label, value }) => value && (
                <div key={label} className="flex justify-between border-b border-gray-100 pb-2">
                  <p className="text-sm text-gray-400">{label}</p>
                  <p className="text-sm font-medium text-gray-800">{value}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-3">
              <button
                onClick={() => window.location.href = `tel:${selectedPatient.phone}`}
                className="bg-green-500 text-white rounded-xl p-3 flex flex-col items-center gap-1"
              >
                <Phone className="w-5 h-5" />
                <span className="text-xs font-medium">Call</span>
              </button>

              {selectedPatient.needs_help && responder?.status === "free" && (
                <button
                  onClick={() => handleAccept(selectedPatient)}
                  disabled={actionLoading}
                  className="bg-blue-600 text-white rounded-xl p-3 flex flex-col items-center gap-1 disabled:opacity-60"
                >
                  {actionLoading ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <Users className="w-5 h-5" />
                      <span className="text-xs font-medium">Accept</span>
                    </>
                  )}
                </button>
              )}

              {responder?.status === "busy" && (
                <button
                  onClick={() => handleComplete(selectedPatient)}
                  disabled={actionLoading}
                  className="bg-green-600 text-white rounded-xl p-3 flex flex-col items-center gap-1 disabled:opacity-60"
                >
                  {actionLoading ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <CheckCircle className="w-5 h-5" />
                      <span className="text-xs font-medium">Done</span>
                    </>
                  )}
                </button>
              )}

              <button
                onClick={() => markSafe(selectedPatient)}
                className="bg-gray-100 text-gray-700 rounded-xl p-3 flex flex-col items-center gap-1"
              >
                <CheckCircle className="w-5 h-5" />
                <span className="text-xs font-medium">Mark Safe</span>
              </button>
            </div>

            <button
              onClick={() => setSelectedPatient(null)}
              className="w-full mt-4 border border-gray-200 text-gray-500 rounded-xl p-3 text-sm font-medium"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Bottom Nav */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-2xl bg-white border-t border-gray-200 flex justify-around p-3">
        {[
          { id: "triage", icon: Users, label: "Triage" },
          { id: "overview", icon: Map, label: "Queue" },
          { id: "activity", icon: Activity, label: "Activity" },
        ].map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex flex-col items-center gap-1 px-6 py-1 rounded-xl transition-all ${activeTab === id ? "text-red-600" : "text-gray-400"}`}
          >
            <Icon className="w-5 h-5" />
            <span className="text-xs">{label}</span>
          </button>
        ))}
      </div>

    </div>
  );
}
