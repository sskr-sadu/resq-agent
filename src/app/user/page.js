"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Shield, Phone, User, Home,
  Activity, CheckCircle, Edit,
  Loader, LogOut, Heart, AlertTriangle
} from "lucide-react";
import { getUserProfile, updateUserProfile, logout } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { sendEmergencyEmail } from "@/lib/emailjs";

export default function UserDashboard() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("home");
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sosPressed, setSosPressed] = useState(false);
  const [agentRunning, setAgentRunning] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [saveLoading, setSaveLoading] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [helpStatus, setHelpStatus] = useState("idle");
  const [helperName, setHelperName] = useState("");
  const [helpHistory, setHelpHistory] = useState([]);
  const [actionPlan, setActionPlan] = useState([
    { id: 1, done: false, text: "Charge all backup devices now" },
    { id: 2, done: false, text: "Contact your emergency contact" },
    { id: 3, done: false, text: "Pack 3-day medication supply" },
    { id: 4, done: false, text: "Head to nearest accessible shelter" },
    { id: 5, done: false, text: "Notify family of your location" },
  ]);

  const userRef = useRef(null);

  async function checkStatus() {
    try {
      const currentUser = userRef.current;
      if (!currentUser?.id) return;

      const { data: userData } = await supabase
        .from("users")
        .select("help_status, needs_help")
        .eq("id", currentUser.id)
        .single();

      if (!userData) return;

      console.log("help_status:", userData.help_status);

      if (userData.help_status?.startsWith("in_progress_by_")) {
        const name = userData.help_status
          .replace("in_progress_by_", "")
          .replace(/_/g, " ");
        setHelpStatus("help_coming");
        setHelperName(name);
      } else if (userData.help_status === "finding_responder") {
        setHelpStatus("asking");
        setHelperName("");
      } else if (userData.help_status === "helped") {
        setHelpStatus("helped");
        setHelperName("");
        // Auto reset to idle after 10 seconds
        setTimeout(() => setHelpStatus("idle"), 10000);
      } else if (userData.help_status === "pending") {
        setHelpStatus("asking");
      } else {
        setHelpStatus("idle");
        setHelperName("");
      }

      // Also check response queue for responder assignment
      const { data: queueData } = await supabase
        .from("response_queue")
        .select("*, responders(*)")
        .eq("user_id", currentUser.id)
        .eq("status", "in_progress")
        .maybeSingle();

      if (queueData?.responders) {
        setHelpStatus("help_coming");
        setHelperName(queueData.responders.name);
      }

    } catch (err) {
      console.error("Check status error:", err);
    }
  }

  async function loadProfile() {
    setLoading(true);
    try {
      const profile = await getUserProfile();
      if (!profile) { router.push("/login"); return; }
      setUser(profile);
      userRef.current = profile;
      setEditForm({
        name: profile.name || "",
        address: profile.address || "",
        phone: profile.phone || "",
        medications: profile.medications || "",
        emergency_contact_name: profile.emergency_contact_name || "",
        emergency_contact_phone: profile.emergency_contact_phone || "",
        emergency_contact_email: profile.emergency_contact_email || "",
        emergency_contact_relation: profile.emergency_contact_relation || "",
        needs_refrigeration: profile.needs_refrigeration || false,
      });

      // Load help history
      const { data: history } = await supabase
        .from("help_history")
        .select("*")
        .eq("user_id", profile.id)
        .order("timestamp", { ascending: false })
        .limit(10);
      setHelpHistory(history || []);

    } catch (err) {
      console.error("Load profile error:", err);
      router.push("/login");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const profileTimer = setTimeout(() => {
      loadProfile();
    }, 0);

    return () => clearTimeout(profileTimer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!user) return;
    userRef.current = user;

    const statusTimer = setTimeout(() => {
      checkStatus();
    }, 0);
    const interval = setInterval(checkStatus, 5000);

    return () => {
      clearTimeout(statusTimer);
      clearInterval(interval);
    };
  }, [user]);

  const handleSOS = async () => {
    setSosPressed(true);
    setAgentRunning(true);
    setHelpStatus("asking");

    try {
      const currentUser = userRef.current;

      // Ranking Agent
      const rankRes = await fetch("/api/ranking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          singleUser: { ...currentUser },
          disaster: { type: "User Emergency SOS", severity: "critical" },
        }),
      });
      const rankData = await rankRes.json();

      if (rankData.success) {
        // Decision Agent
        const decisionRes = await fetch("/api/decision", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            rankedUsers: rankData.rankedUsers,
            disaster: { type: "User Emergency SOS", severity: "critical" },
          }),
        });
        const decisionData = await decisionRes.json();

        if (decisionData.success) {
          // Notification Agent
          await fetch("/api/notification", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "notify",
              decisionMap: decisionData.decisionMap,
              disaster: { type: "User Emergency SOS" },
            }),
          });

          // Send email with Accept/Decline links
          if (currentUser?.emergency_contact_email && currentUser?.emergency_contact_name) {
            await sendEmergencyEmail({
              toEmail: currentUser.emergency_contact_email,
              toName: currentUser.emergency_contact_name,
              userName: currentUser.name,
              disasterType: "User Emergency SOS",
              userAddress: currentUser.address,
              priorityScore: rankData.rankedUsers[0]?.priorityScore,
              disabilityType: currentUser.disability_type,
              message: `${currentUser.name} has pressed the emergency SOS button and needs immediate assistance at ${currentUser.address}.`,
              userId: currentUser.id,
            });
          }

          if (rankData.rankedUsers?.[0]?.immediateNeeds?.length > 0) {
            setActionPlan(rankData.rankedUsers[0].immediateNeeds.map((need, i) => ({
              id: i + 1, done: false, text: need,
            })));
          }
        }
      }
    } catch (err) {
      console.error("SOS error:", err);
      setHelpStatus("idle");
    }

    setAgentRunning(false);
    setTimeout(() => setSosPressed(false), 3000);
  };

  const handleSaveProfile = async () => {
    setSaveLoading(true);
    setSaveError("");
    try {
      await updateUserProfile({
        name: editForm.name,
        address: editForm.address,
        phone: editForm.phone,
        medications: editForm.medications,
        emergency_contact_name: editForm.emergency_contact_name,
        emergency_contact_phone: editForm.emergency_contact_phone,
        emergency_contact_email: editForm.emergency_contact_email,
        emergency_contact_relation: editForm.emergency_contact_relation,
        needs_refrigeration: editForm.needs_refrigeration,
      });
      setUser({ ...user, ...editForm });
      userRef.current = { ...user, ...editForm };
      setEditMode(false);
    } catch (err) {
      setSaveError(err.message);
    } finally {
      setSaveLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  const toggleStep = (id) => {
    setActionPlan(actionPlan.map(s => s.id === id ? { ...s, done: !s.done } : s));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader className="w-10 h-10 text-blue-600 animate-spin" />
      </div>
    );
  }

  const statusConfig = {
    idle: null,
    asking: {
      bg: "bg-yellow-500",
      icon: "🔍",
      title: "Help Requested",
      subtitle: "Contacting your emergency contact and responders...",
      pulse: true,
    },
    help_coming: {
      bg: "bg-green-600",
      icon: "🚑",
      title: "Help is Coming!",
      subtitle: helperName
        ? `${helperName} is on the way to help you`
        : "A responder is on the way",
      pulse: false,
    },
    helped: {
      bg: "bg-blue-600",
      icon: "✅",
      title: "Help Provided",
      subtitle: "You have received help. Stay safe!",
      pulse: false,
    },
  };

  const currentStatus = statusConfig[helpStatus];

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col max-w-md mx-auto">

      {/* Header */}
      <div className="bg-red-600 text-white p-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield className="w-6 h-6" />
          <span className="font-bold text-lg">ResQ Agent</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="bg-red-500 rounded-full px-3 py-1 text-xs font-bold">⚠ ACTIVE</div>
          <button onClick={handleLogout}><LogOut className="w-5 h-5" /></button>
        </div>
      </div>

      <div className="flex-1 overflow-auto pb-20">

        {/* HOME TAB */}
        {activeTab === "home" && (
          <div className="p-4 space-y-4">

            {/* Welcome */}
            <div className="bg-white rounded-2xl p-4 shadow-sm">
              <p className="text-gray-500 text-sm">Welcome back,</p>
              <p className="text-gray-800 font-bold text-xl">{user?.name}</p>
              <p className="text-gray-400 text-xs mt-1">{user?.address}</p>
              <div className="mt-2 flex gap-2 flex-wrap">
                {user?.disability_type && (
                  <span className="bg-blue-100 text-blue-700 text-xs px-2 py-0.5 rounded-full">
                    {user.disability_type}
                  </span>
                )}
                {user?.mobility_status && (
                  <span className="bg-purple-100 text-purple-700 text-xs px-2 py-0.5 rounded-full">
                    {user.mobility_status}
                  </span>
                )}
              </div>
            </div>

            {/* Help Status Banner */}
            {currentStatus && (
              <div className={`${currentStatus.bg} rounded-2xl p-5 text-white shadow-lg`}>
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-3xl">{currentStatus.icon}</span>
                  <div>
                    <p className="font-bold text-xl">{currentStatus.title}</p>
                    <p className="text-white/80 text-sm">{currentStatus.subtitle}</p>
                  </div>
                </div>
                {currentStatus.pulse && (
                  <div className="flex items-center gap-2 bg-white/10 rounded-xl p-2 mt-2">
                    <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                    <p className="text-xs">Waiting for response from your contacts...</p>
                  </div>
                )}
                {helpStatus === "help_coming" && (
                  <div className="flex items-center gap-2 bg-white/10 rounded-xl p-2 mt-2">
                    <div className="w-2 h-2 bg-green-300 rounded-full animate-pulse" />
                    <p className="text-xs font-medium">Stay calm — help is on the way!</p>
                  </div>
                )}
                {helpStatus === "helped" && (
                  <div className="flex items-center gap-2 bg-white/10 rounded-xl p-2 mt-2">
                    <p className="text-xs">This will reset in a few seconds...</p>
                  </div>
                )}
              </div>
            )}

            {/* Quick Info Cards */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white rounded-2xl p-4 shadow-sm">
                <p className="text-xs text-gray-400 mb-1">Medical Devices</p>
                <p className="font-bold text-gray-800 text-sm">
                  {user?.devices?.filter(d => d !== "None").join(", ") || "None"}
                </p>
              </div>
              <div className="bg-white rounded-2xl p-4 shadow-sm">
                <p className="text-xs text-gray-400 mb-1">Medications</p>
                <p className="font-bold text-gray-800 text-sm">
                  {user?.medications || "None listed"}
                </p>
              </div>
              <div className="bg-white rounded-2xl p-4 shadow-sm">
                <p className="text-xs text-gray-400 mb-1">Refrigeration Needed</p>
                <p className="font-bold text-gray-800 text-sm">
                  {user?.needs_refrigeration ? "Yes ❄️" : "No"}
                </p>
              </div>
              <div className="bg-white rounded-2xl p-4 shadow-sm">
                <p className="text-xs text-gray-400 mb-1">Emergency Contact</p>
                <p className="font-bold text-gray-800 text-sm">
                  {user?.emergency_contact_name || "Not set"}
                </p>
              </div>
            </div>

            {/* SOS Button */}
            <button
              onClick={handleSOS}
              disabled={agentRunning || helpStatus === "asking" || helpStatus === "help_coming"}
              className={`w-full rounded-2xl p-6 font-bold text-2xl text-white shadow-lg transition-all active:scale-95 disabled:opacity-70 ${
                agentRunning ? "bg-orange-500" :
                helpStatus === "asking" ? "bg-yellow-500" :
                helpStatus === "help_coming" ? "bg-green-500" :
                helpStatus === "helped" ? "bg-blue-500" :
                "bg-red-600 hover:bg-red-700"
              }`}
            >
              {agentRunning ? "🔄 Sending Alert..." :
               helpStatus === "asking" ? "🔍 Finding Help..." :
               helpStatus === "help_coming" ? "✓ Help Coming!" :
               helpStatus === "helped" ? "✅ Help Provided" :
               "🆘 EMERGENCY SOS"}
            </button>

            {/* Emergency Contact */}
            {user?.emergency_contact_name ? (
              <div className="bg-white rounded-2xl p-4 shadow-sm">
                <p className="font-bold text-gray-800 mb-3 flex items-center gap-2">
                  <Heart className="w-4 h-4 text-red-500" />
                  Emergency Contact
                </p>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="bg-purple-100 rounded-full w-10 h-10 flex items-center justify-center">
                      <span className="text-purple-600 font-bold text-sm">
                        {user.emergency_contact_name?.split(" ").map(n => n[0]).join("").toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-800">{user.emergency_contact_name}</p>
                      <p className="text-xs text-gray-400">
                        {user.emergency_contact_relation} • {user.emergency_contact_phone}
                      </p>
                      {user.emergency_contact_email && (
                        <p className="text-xs text-blue-400">{user.emergency_contact_email}</p>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => window.location.href = `tel:${user.emergency_contact_phone}`}
                    className="bg-green-500 rounded-full p-2"
                  >
                    <Phone className="w-5 h-5 text-white" />
                  </button>
                </div>
                {!user.emergency_contact_email && (
                  <div className="mt-2 bg-yellow-50 rounded-xl p-2 border border-yellow-200">
                    <p className="text-yellow-700 text-xs">
                      ⚠ Add email in Profile to enable Accept/Decline email alerts
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-yellow-50 rounded-2xl p-4 border border-yellow-200">
                <p className="text-yellow-800 font-medium text-sm">⚠ No emergency contact set</p>
                <button
                  onClick={() => setActiveTab("profile")}
                  className="mt-2 bg-yellow-500 text-white text-xs px-3 py-1.5 rounded-lg font-medium"
                >
                  Add Now
                </button>
              </div>
            )}

            {/* Help History */}
            {helpHistory.length > 0 && (
              <div className="bg-white rounded-2xl p-4 shadow-sm">
                <p className="font-bold text-gray-800 mb-3">Help History</p>
                <div className="space-y-2">
                  {helpHistory.map((h, i) => (
                    <div key={i} className={`flex items-center justify-between p-3 rounded-xl ${
                      h.action === "completed" ? "bg-green-50" :
                      h.action === "accepted" ? "bg-blue-50" :
                      h.action === "declined" ? "bg-red-50" : "bg-gray-50"
                    }`}>
                      <div>
                        <p className={`text-xs font-bold ${
                          h.action === "completed" ? "text-green-700" :
                          h.action === "accepted" ? "text-blue-700" :
                          h.action === "declined" ? "text-red-700" : "text-gray-700"
                        }`}>
                          {h.action === "completed" ? "✅ Help Completed" :
                           h.action === "accepted" ? "✓ Help Accepted" :
                           h.action === "declined" ? "✗ Contact Declined" : h.action}
                        </p>
                        <p className="text-xs text-gray-500">{h.helper_name}</p>
                      </div>
                      <p className="text-xs text-gray-400">
                        {new Date(h.timestamp).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        )}

        {/* ACTION PLAN TAB */}
        {activeTab === "plan" && (
          <div className="p-4 space-y-3">
            <p className="font-bold text-gray-800 text-lg">Your Action Plan</p>
            <p className="text-gray-500 text-sm">Steps to follow during an emergency</p>
            {actionPlan.map(step => (
              <button
                key={step.id}
                onClick={() => toggleStep(step.id)}
                className="w-full bg-white rounded-2xl p-4 shadow-sm flex items-center gap-3 text-left"
              >
                <div className={`rounded-full w-6 h-6 flex items-center justify-center flex-shrink-0 ${
                  step.done ? "bg-green-500" : "border-2 border-gray-300"
                }`}>
                  {step.done && <CheckCircle className="w-4 h-4 text-white" />}
                </div>
                <p className={`text-sm ${step.done ? "line-through text-gray-400" : "text-gray-800"}`}>
                  {step.text}
                </p>
              </button>
            ))}
            <div className="bg-blue-50 rounded-2xl p-4 border border-blue-200">
              <p className="text-blue-800 text-sm font-medium">
                ✓ {actionPlan.filter(s => s.done).length} of {actionPlan.length} steps completed
              </p>
            </div>
          </div>
        )}

        {/* ALERTS TAB */}
        {activeTab === "alerts" && (
          <div className="p-4 space-y-3">
            <p className="font-bold text-gray-800 text-lg">Active Alerts</p>
            <div className="bg-yellow-50 rounded-2xl p-4 border border-yellow-200">
              <p className="font-bold text-yellow-800">Stay Prepared</p>
              <p className="text-yellow-700 text-sm mt-1">
                Keep your emergency contact info and email up to date for instant alerts.
              </p>
            </div>
            {helpStatus !== "idle" && (
              <div className={`rounded-2xl p-4 border ${
                helpStatus === "asking" ? "bg-yellow-50 border-yellow-200" :
                helpStatus === "help_coming" ? "bg-green-50 border-green-200" :
                "bg-blue-50 border-blue-200"
              }`}>
                <p className="font-bold text-sm">
                  {helpStatus === "asking" ? "🔍 Help being arranged..." :
                   helpStatus === "help_coming" ? `🚑 ${helperName} is coming to help` :
                   "✅ Help has been provided"}
                </p>
              </div>
            )}
          </div>
        )}

        {/* PROFILE TAB */}
        {activeTab === "profile" && (
          <div className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <p className="font-bold text-gray-800 text-lg">My Profile</p>
              <button
                onClick={() => { setEditMode(!editMode); setSaveError(""); }}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-sm font-medium transition-all ${
                  editMode ? "bg-gray-100 text-gray-600" : "bg-blue-600 text-white"
                }`}
              >
                <Edit className="w-4 h-4" />
                {editMode ? "Cancel" : "Edit"}
              </button>
            </div>

            {!editMode ? (
              <div className="space-y-3">
                <div className="bg-white rounded-2xl p-4 shadow-sm space-y-3">
                  <p className="font-bold text-gray-700 text-sm">Personal Info</p>
                  {[
                    { label: "Name", value: user?.name },
                    { label: "Email", value: user?.email },
                    { label: "Phone", value: user?.phone },
                    { label: "Address", value: user?.address },
                  ].map(({ label, value }) => (
                    <div key={label} className="border-b border-gray-100 pb-2 last:border-0">
                      <p className="text-xs text-gray-400">{label}</p>
                      <p className="text-gray-800 font-medium text-sm">{value || "Not set"}</p>
                    </div>
                  ))}
                </div>

                <div className="bg-white rounded-2xl p-4 shadow-sm space-y-3">
                  <p className="font-bold text-gray-700 text-sm">Medical Info</p>
                  {[
                    { label: "Disability Type", value: user?.disability_type },
                    { label: "Mobility Status", value: user?.mobility_status },
                    { label: "Medical Devices", value: user?.devices?.filter(d => d !== "None").join(", ") || "None" },
                    { label: "Medications", value: user?.medications },
                    { label: "Needs Refrigeration", value: user?.needs_refrigeration ? "Yes ❄️" : "No" },
                  ].map(({ label, value }) => (
                    <div key={label} className="border-b border-gray-100 pb-2 last:border-0">
                      <p className="text-xs text-gray-400">{label}</p>
                      <p className="text-gray-800 font-medium text-sm">{value || "Not set"}</p>
                    </div>
                  ))}
                </div>

                <div className="bg-white rounded-2xl p-4 shadow-sm space-y-3">
                  <p className="font-bold text-gray-700 text-sm">🚨 Emergency Contact</p>
                  {[
                    { label: "Name", value: user?.emergency_contact_name },
                    { label: "Phone", value: user?.emergency_contact_phone },
                    { label: "Email", value: user?.emergency_contact_email },
                    { label: "Relationship", value: user?.emergency_contact_relation },
                  ].map(({ label, value }) => (
                    <div key={label} className="border-b border-gray-100 pb-2 last:border-0">
                      <p className="text-xs text-gray-400">{label}</p>
                      <p className="text-gray-800 font-medium text-sm">{value || "Not set"}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="bg-white rounded-2xl p-4 shadow-sm space-y-4">
                  <p className="font-bold text-gray-700 text-sm">Personal Info</p>
                  {[
                    { label: "Name", field: "name", type: "text" },
                    { label: "Phone", field: "phone", type: "tel" },
                    { label: "Address", field: "address", type: "text" },
                  ].map(({ label, field, type }) => (
                    <div key={field}>
                      <label className="text-xs text-gray-400 block mb-1">{label}</label>
                      <input
                        type={type}
                        value={editForm[field] || ""}
                        onChange={e => setEditForm({ ...editForm, [field]: e.target.value })}
                        className="w-full border border-gray-200 rounded-xl p-3 text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                      />
                    </div>
                  ))}
                </div>

                <div className="bg-white rounded-2xl p-4 shadow-sm space-y-4">
                  <p className="font-bold text-gray-700 text-sm">Medical Info</p>
                  <div>
                    <label className="text-xs text-gray-400 block mb-1">Medications</label>
                    <textarea
                      value={editForm.medications || ""}
                      onChange={e => setEditForm({ ...editForm, medications: e.target.value })}
                      placeholder="List your medications..."
                      className="w-full border border-gray-200 rounded-xl p-3 text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                      rows={3}
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setEditForm({ ...editForm, needs_refrigeration: !editForm.needs_refrigeration })}
                      className={`w-12 h-6 rounded-full transition-all relative ${
                        editForm.needs_refrigeration ? "bg-blue-600" : "bg-gray-300"
                      }`}
                    >
                      <div className={`w-5 h-5 bg-white rounded-full shadow absolute top-0.5 transition-all ${
                        editForm.needs_refrigeration ? "left-6" : "left-0.5"
                      }`} />
                    </button>
                    <label className="text-sm text-gray-700">Medications need refrigeration</label>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-4 shadow-sm space-y-4">
                  <p className="font-bold text-gray-700 text-sm">🚨 Emergency Contact</p>
                  <div className="bg-blue-50 rounded-xl p-3 border border-blue-200">
                    <p className="text-blue-700 text-xs">
                      📧 Add their email to receive Accept/Decline links during emergencies!
                    </p>
                  </div>
                  {[
                    { label: "Contact Name", field: "emergency_contact_name", type: "text" },
                    { label: "Contact Phone (+1...)", field: "emergency_contact_phone", type: "tel" },
                    { label: "Contact Email ← Required for Accept/Decline emails", field: "emergency_contact_email", type: "email" },
                    { label: "Relationship", field: "emergency_contact_relation", type: "text" },
                  ].map(({ label, field, type }) => (
                    <div key={field}>
                      <label className="text-xs text-gray-400 block mb-1">{label}</label>
                      <input
                        type={type}
                        value={editForm[field] || ""}
                        onChange={e => setEditForm({ ...editForm, [field]: e.target.value })}
                        className={`w-full border rounded-xl p-3 text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm ${
                          field === "emergency_contact_email"
                            ? "border-blue-300 bg-blue-50"
                            : "border-gray-200"
                        }`}
                      />
                    </div>
                  ))}
                </div>

                {saveError && (
                  <p className="text-red-500 text-sm bg-red-50 p-3 rounded-xl">{saveError}</p>
                )}

                <button
                  onClick={handleSaveProfile}
                  disabled={saveLoading}
                  className="w-full bg-green-500 text-white rounded-xl p-3 font-bold flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {saveLoading ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <><CheckCircle className="w-4 h-4" /> Save Changes</>
                  )}
                </button>
              </div>
            )}
          </div>
        )}

      </div>

      {/* Bottom Nav */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white border-t border-gray-200 flex justify-around p-3">
        {[
          { id: "home", icon: Home, label: "Home" },
          { id: "alerts", icon: AlertTriangle, label: "Alerts" },
          { id: "plan", icon: Activity, label: "Action Plan" },
          { id: "profile", icon: User, label: "Profile" },
        ].map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex flex-col items-center gap-1 px-3 py-1 rounded-xl transition-all ${
              activeTab === id ? "text-blue-600" : "text-gray-400"
            }`}
          >
            <Icon className="w-5 h-5" />
            <span className="text-xs">{label}</span>
          </button>
        ))}
      </div>

    </div>
  );
}
