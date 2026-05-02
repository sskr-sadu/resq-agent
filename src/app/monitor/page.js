"use client";
import { useState, useEffect, useRef } from "react";
import { sendEmergencyEmail } from "@/lib/emailjs";
import {
  Shield, Activity, RefreshCw,
  MapPin, Clock, Zap, Bell, Play, Square
} from "lucide-react";

const severityConfig = {
  critical: { color: "bg-red-100 border-red-300 text-red-800", dot: "bg-red-500", badge: "bg-red-500 text-white" },
  high: { color: "bg-orange-100 border-orange-300 text-orange-800", dot: "bg-orange-500", badge: "bg-orange-500 text-white" },
  medium: { color: "bg-yellow-100 border-yellow-300 text-yellow-800", dot: "bg-yellow-500", badge: "bg-yellow-500 text-white" },
  low: { color: "bg-blue-100 border-blue-300 text-blue-800", dot: "bg-blue-500", badge: "bg-blue-500 text-white" },
};

export default function MonitorDashboard() {
  const [notificationResult, setNotificationResult] = useState(null);
  const [notificationLoading, setNotificationLoading] = useState(false);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [monitoring, setMonitoring] = useState(true);
  const [lastFetched, setLastFetched] = useState(null);
  const [totalAlerts, setTotalAlerts] = useState(0);
  const [demoTriggered, setDemoTriggered] = useState(false);
  const [demoAlert, setDemoAlert] = useState(null);
  const [filter, setFilter] = useState("all");
  const [countdown, setCountdown] = useState(30);
  const [rankingResult, setRankingResult] = useState(null);
  const [rankingLoading, setRankingLoading] = useState(false);
  const [decisionResult, setDecisionResult] = useState(null);
  const [decisionLoading, setDecisionLoading] = useState(false);
  const [emailsSent, setEmailsSent] = useState([]);
  const intervalRef = useRef(null);
  const countdownRef = useRef(null);

  const fetchAlerts = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/monitor?action=fetch");
      const data = await res.json();
      if (data.success) {
        setAlerts(prev => {
          const demoAlerts = prev.filter(a => a.isDemo);
          const newAlerts = data.alerts.filter(a => !demoAlerts.find(d => d.id === a.id));
          return [...demoAlerts, ...newAlerts];
        });
        setTotalAlerts(data.total);
        setLastFetched(new Date().toLocaleTimeString());
      }
    } catch (err) {
      console.error("Failed to fetch alerts:", err);
    } finally {
      setLoading(false);
    }
  };

  const triggerDemo = async () => {
  try {

    const res = await fetch("/api/monitor?action=demo");

    if (!res.ok) {
      throw new Error("Demo API failed");
    }

    const data = await res.json();

    if (data.success) {

      setDemoAlert(data.alert);
      setDemoTriggered(true);
      setAlerts(prev => [
        data.alert,
        ...prev.filter(a => !a.isDemo),
      ]);

      setRankingLoading(true);
      setRankingResult(null);
      setDecisionResult(null);
      setNotificationResult(null);
      setEmailsSent([]);

      try {

        const rankRes = await fetch(
          "/api/ranking",
          {
            method: "POST",
            headers: {
              "Content-Type":
                "application/json",
            },
            body: JSON.stringify({
              disaster: data.alert,
            }),
          }
        );

        if (!rankRes.ok) {
          throw new Error(
            "Ranking API failed"
          );
        }

        const rankData =
          await rankRes.json();

        if (rankData.success) {

          setRankingResult(
            rankData
          );

          setRankingLoading(
            false
          );

          setDecisionLoading(
            true
          );

          try {

            const decisionRes =
              await fetch(
                "/api/decision",
                {
                  method: "POST",
                  headers: {
                    "Content-Type":
                      "application/json",
                  },
                  body: JSON.stringify(
                    {
                      rankedUsers:
                        rankData.rankedUsers,
                      disaster:
                        data.alert,
                    }
                  ),
                }
              );

            if (
              !decisionRes.ok
            ) {
              throw new Error(
                "Decision API failed"
              );
            }

            const decisionData =
              await decisionRes.json();

            if (
              decisionData.success
            ) {

              setDecisionResult(
                decisionData
              );

              setDecisionLoading(
                false
              );

              setNotificationLoading(
                true
              );

              try {

                const notifRes =
                  await fetch(
                    "/api/notification",
                    {
                      method:
                        "POST",
                      headers:
                        {
                          "Content-Type":
                            "application/json",
                        },
                      body: JSON.stringify(
                        {
                          action:
                            "notify",
                          decisionMap:
                            decisionData.decisionMap,
                          disaster:
                            data.alert,
                        }
                      ),
                    }
                  );

                if (
                  !notifRes.ok
                ) {
                  throw new Error(
                    "Notification API failed"
                  );
                }

                const notifData =
                  await notifRes.json();

                if (
                  notifData.success
                ) {

                  setNotificationResult(
                    notifData
                  );

                  const sentEmails =
                    [];

                  for (const decision of decisionData.decisionMap) {

                    if (
                      decision.hasEmergencyContact
                    ) {

                      const ecStep =
                        decision.decisionChain?.find(
                          s =>
                            s.type ===
                            "contact_emergency"
                        );

                      if (
                        ecStep
                          ?.target
                          ?.email
                      ) {

                        let emailResult =
                          {
                            success:
                              false,
                          };

                        try {

                          emailResult =
                            await sendEmergencyEmail(
                              {
                                toEmail:
                                  ecStep
                                    .target
                                    .email,

                                toName:
                                  ecStep
                                    .target
                                    .name,

                                userName:
                                  decision.userName,

                                disasterType:
                                  data
                                    .alert
                                    .type,

                                userAddress:
                                  decision.userAddress,

                                priorityScore:
                                  decision.priorityScore,

                                disabilityType:
                                  decision.disabilityType,

                                message:
                                  ecStep.message,
                              }
                            );

                        } catch (
                          err
                        ) {

                          console.error(
                            "Email failed:",
                            err
                          );

                        }

                        sentEmails.push(
                          {
                            to: ecStep
                              .target
                              .name,

                            email:
                              ecStep
                                .target
                                .email,

                            user: decision.userName,

                            success:
                              emailResult.success,

                            error:
                              emailResult.error,
                          }
                        );
                      }
                    }
                  }

                  setEmailsSent(
                    sentEmails
                  );
                }

              } catch (
                err
              ) {

                console.error(
                  "Notification agent error:",
                  err
                );

              } finally {

                setNotificationLoading(
                  false
                );

              }
            }

          } catch (
            err
          ) {

            console.error(
              "Decision agent error:",
              err
            );

            setDecisionLoading(
              false
            );

          }
        }

      } catch (err) {

        console.error(
          "Ranking agent error:",
          err
        );

        setRankingLoading(
          false
        );

      }
    }

  } catch (err) {

    console.error(
      "Demo trigger error:",
      err
    );

  }
};

  const stopMonitoring = () => {
    setMonitoring(false);
    clearInterval(intervalRef.current);
    clearInterval(countdownRef.current);
  };

  const startMonitoring = () => {
    setMonitoring(true);
    fetchAlerts();
    setCountdown(30);
    intervalRef.current = setInterval(() => { fetchAlerts(); setCountdown(30); }, 30000);
    countdownRef.current = setInterval(() => {
      setCountdown(prev => (prev <= 1 ? 30 : prev - 1));
    }, 1000);
  };

  useEffect(() => {
    const initialFetch = setTimeout(() => {
      fetchAlerts();
      setCountdown(30);
    }, 0);
    intervalRef.current = setInterval(() => { fetchAlerts(); setCountdown(30); }, 30000);
    countdownRef.current = setInterval(() => {
      setCountdown(prev => (prev <= 1 ? 30 : prev - 1));
    }, 1000);
    return () => {
      clearTimeout(initialFetch);
      clearInterval(intervalRef.current);
      clearInterval(countdownRef.current);
    };
  }, []);

  const filtered = filter === "all" ? alerts : alerts.filter(a => a.severity === filter);
  const stats = {
    critical: alerts.filter(a => a.severity === "critical").length,
    high: alerts.filter(a => a.severity === "high").length,
    medium: alerts.filter(a => a.severity === "medium").length,
    total: alerts.length,
  };

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Header */}
      <div className="bg-slate-900 text-white p-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-red-500 rounded-full p-2">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-lg">ResQ Disaster Monitor</p>
              <p className="text-slate-400 text-xs">Powered by National Weather Service — Live US Alerts</p>
            </div>
          </div>
          {monitoring && (
            <div className="flex items-center gap-2 bg-green-500/20 rounded-full px-3 py-1">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
              <span className="text-green-400 text-xs font-bold">LIVE — {countdown}s</span>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-4 space-y-4">

        {/* Control Panel */}
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <p className="font-bold text-gray-800 mb-3">Monitoring Control</p>
          <div className="grid grid-cols-3 gap-3">
            <button
              onClick={monitoring ? stopMonitoring : startMonitoring}
              className={`flex flex-col items-center gap-2 p-4 rounded-xl font-medium text-sm transition-all ${
                monitoring ? "bg-red-100 text-red-700 border border-red-200" : "bg-green-100 text-green-700 border border-green-200"
              }`}
            >
              {monitoring ? <Square className="w-6 h-6" /> : <Play className="w-6 h-6" />}
              {monitoring ? "Stop Monitor" : "Start Monitor"}
            </button>
            <button
              onClick={fetchAlerts}
              disabled={loading}
              className="flex flex-col items-center gap-2 p-4 rounded-xl bg-blue-100 text-blue-700 border border-blue-200 font-medium text-sm transition-all disabled:opacity-60"
            >
              <RefreshCw className={`w-6 h-6 ${loading ? "animate-spin" : ""}`} />
              Fetch Now
            </button>
            <button
              onClick={triggerDemo}
              className="flex flex-col items-center gap-2 p-4 rounded-xl bg-orange-100 text-orange-700 border border-orange-200 font-medium text-sm transition-all active:scale-95"
            >
              <Zap className="w-6 h-6" />
              Demo Disaster
            </button>
          </div>
          {lastFetched && (
            <p className="text-gray-400 text-xs mt-3 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Last updated: {lastFetched} — {totalAlerts} total active alerts in US
            </p>
          )}
        </div>

        {/* Demo Alert Banner */}
        {demoTriggered && demoAlert && (
          <div className="bg-red-600 text-white rounded-2xl p-4 border-2 border-red-400">
            <div className="flex items-center gap-2 mb-2">
              <Bell className="w-5 h-5 animate-bounce" />
              <p className="font-bold text-lg">🚨 DEMO DISASTER TRIGGERED</p>
            </div>
            <p className="font-bold">{demoAlert.title}</p>
            <p className="text-red-100 text-sm mt-1">{demoAlert.description}</p>
            <div className="mt-2 flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              <p className="text-sm">{demoAlert.area}</p>
            </div>
            <div className="mt-3 bg-red-700 rounded-xl p-3 space-y-1">
              <p className="text-sm font-medium">✓ Monitoring Agent detected disaster</p>
              <p className="text-red-200 text-xs">→ Calling Risk Ranking Agent...</p>
              <p className="text-red-200 text-xs">→ Calculating priority for all registered users...</p>
            </div>
          </div>
        )}

        {/* Ranking Result */}
        {(rankingLoading || rankingResult) && (
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <Activity className="w-5 h-5 text-blue-600" />
              <p className="font-bold text-gray-800">Risk Ranking Agent Results</p>
              {rankingLoading && <RefreshCw className="w-4 h-4 text-blue-500 animate-spin ml-auto" />}
            </div>

            {rankingLoading && (
              <div className="space-y-2">
                {["Pulling users from database...", "Calculating disability scores...", "Applying disaster multipliers...", "Ranking by priority score...", "Building priority map..."].map((step, i) => (
                  <div key={i} className="flex items-center gap-2 bg-blue-50 rounded-xl p-3">
                    <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" />
                    <p className="text-blue-700 text-sm">{step}</p>
                  </div>
                ))}
              </div>
            )}

            {rankingResult && !rankingLoading && (
              <div className="space-y-4">
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { label: "Total Users", value: rankingResult.summary?.totalUsers ?? 0, color: "bg-blue-50 text-blue-700" },
                    { label: "Critical", value: rankingResult.summary?.criticalCount ?? 0, color: "bg-red-50 text-red-700" },
                    { label: "High", value: rankingResult.summary?.highCount ?? 0, color: "bg-orange-50 text-orange-700" },
                    { label: "Medium", value: rankingResult.summary?.mediumCount ?? 0, color: "bg-yellow-50 text-yellow-700" },
                  ].map(({ label, value, color }) => (
                    <div key={label} className={`${color} rounded-xl p-3 text-center`}>
                      <p className="font-bold text-xl">{value}</p>
                      <p className="text-xs">{label}</p>
                    </div>
                  ))}
                </div>

                <div className="space-y-3">
                  {rankingResult.rankedUsers.map((user, i) => (
                    <div key={user.userId} className={`rounded-xl p-4 border ${
                      user.riskLevel === "critical" ? "bg-red-50 border-red-200" :
                      user.riskLevel === "high" ? "bg-orange-50 border-orange-200" :
                      user.riskLevel === "medium" ? "bg-yellow-50 border-yellow-200" :
                      "bg-green-50 border-green-200"
                    }`}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className={`w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold ${
                            user.riskLevel === "critical" ? "bg-red-500" :
                            user.riskLevel === "high" ? "bg-orange-500" :
                            user.riskLevel === "medium" ? "bg-yellow-500" : "bg-green-500"
                          }`}>{i + 1}</div>
                          <p className="font-bold text-gray-800">{user.name}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-2xl text-gray-800">{user.priorityScore}</p>
                          <p className="text-xs text-gray-400">/ 100</p>
                        </div>
                      </div>

                      <div className="bg-gray-200 rounded-full h-2 mb-3">
                        <div className={`h-2 rounded-full ${
                          user.riskLevel === "critical" ? "bg-red-500" :
                          user.riskLevel === "high" ? "bg-orange-500" :
                          user.riskLevel === "medium" ? "bg-yellow-500" : "bg-green-500"
                        }`} style={{ width: `${user.priorityScore}%` }} />
                      </div>

                      <div className="grid grid-cols-2 gap-2 mb-2 text-xs">
                        <div><p className="text-gray-400">Disability</p><p className="font-medium text-gray-700">{user.disabilityType || "Not set"}</p></div>
                        <div><p className="text-gray-400">Mobility</p><p className="font-medium text-gray-700">{user.mobilityStatus || "Not set"}</p></div>
                        <div><p className="text-gray-400">Devices</p><p className="font-medium text-gray-700">{user.devices?.join(", ") || "None"}</p></div>
                        <div><p className="text-gray-400">Refrigeration</p><p className="font-medium text-gray-700">{user.needsRefrigeration ? "Yes ❄" : "No"}</p></div>
                      </div>

                      <div className="bg-white/60 rounded-lg p-2 mb-2 text-xs">
                        <p className="text-gray-500 mb-1 font-medium">Score breakdown:</p>
                        <div className="flex gap-3 flex-wrap">
                          <span>Device: <b>{user.scoreBreakdown.deviceScore}</b></span>
                          <span>Disability: <b>{user.scoreBreakdown.disabilityScore}</b></span>
                          <span>Mobility: <b>{user.scoreBreakdown.mobilityScore}</b></span>
                          <span>Fridge: <b>{user.scoreBreakdown.refrigerationScore}</b></span>
                        </div>
                      </div>

                      {user.immediateNeeds?.length > 0 && (
                        <div className="space-y-1 mb-2">
                          {user.immediateNeeds.map((need, j) => (
                            <p key={j} className="text-xs text-red-700">⚠ {need}</p>
                          ))}
                        </div>
                      )}

                      <div className={`rounded-lg p-2 text-xs font-bold ${
                        user.riskLevel === "critical" ? "bg-red-100 text-red-700" :
                        user.riskLevel === "high" ? "bg-orange-100 text-orange-700" :
                        user.riskLevel === "medium" ? "bg-yellow-100 text-yellow-700" :
                        "bg-green-100 text-green-700"
                      }`}>→ {user.recommendedAction}</div>
                    </div>
                  ))}
                </div>

                {rankingResult.rankedUsers.length === 0 && (
                  <div className="text-center py-6 bg-gray-50 rounded-xl">
                    <p className="text-gray-500 text-sm">No users found in affected area.</p>
                  </div>
                )}

                <div className="bg-blue-50 rounded-xl p-3 border border-blue-200">
                  <p className="text-blue-800 text-sm font-medium">✓ Priority map created successfully</p>
                  <p className="text-blue-600 text-xs mt-1">→ Sending to Decision Making Agent...</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Decision Making Agent Results */}
        {(decisionLoading || decisionResult) && (
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <Zap className="w-5 h-5 text-orange-600" />
              <p className="font-bold text-gray-800">Decision Making Agent Results</p>
              {decisionLoading && <RefreshCw className="w-4 h-4 text-orange-500 animate-spin ml-auto" />}
            </div>

            {decisionLoading && (
              <div className="space-y-2">
                {["Analyzing ranked user list...", "Matching users with responders by skill...", "Checking emergency contacts...", "Determining if special services needed...", "Building sequential decision chains..."].map((step, i) => (
                  <div key={i} className="flex items-center gap-2 bg-orange-50 rounded-xl p-3">
                    <div className="w-2 h-2 bg-orange-400 rounded-full animate-pulse" />
                    <p className="text-orange-700 text-sm">{step}</p>
                  </div>
                ))}
              </div>
            )}

            {decisionResult && !decisionLoading && (
              <div className="space-y-4">

                {/* Summary */}
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: "Total Users", value: decisionResult.summary?.totalUsers ?? 0, color: "bg-blue-50 text-blue-700" },
                    { label: "Have Emergency Contact", value: decisionResult.summary?.hasEmergencyContact ?? 0, color: "bg-purple-50 text-purple-700" },
                    { label: "Need Ambulance Now", value: decisionResult.summary?.needsAmbulance ?? 0, color: "bg-red-50 text-red-700" },
                    { label: "Free Responders", value: decisionResult.summary?.availableResponders ?? 0, color: "bg-green-50 text-green-700" },
                  ].map(({ label, value, color }) => (
                    <div key={label} className={`${color} rounded-xl p-3 text-center`}>
                      <p className="font-bold text-xl">{value}</p>
                      <p className="text-xs">{label}</p>
                    </div>
                  ))}
                </div>

                {/* Police last resort note */}
                <div className="bg-gray-50 rounded-xl p-3 border border-gray-200 flex items-start gap-2">
                  <span className="text-lg">👮</span>
                  <p className="text-gray-600 text-xs">
                    Police are automatically alerted <b>only if</b> all emergency contacts and responders fail to respond.
                  </p>
                </div>

                {/* Ambulance note */}
                {(decisionResult.summary?.needsAmbulance ?? 0) > 0 && (
                  <div className="bg-red-50 rounded-xl p-3 border border-red-200 flex items-start gap-2">
                    <span className="text-lg">🚑</span>
                    <p className="text-red-700 text-xs">
                      <b>{decisionResult.summary.needsAmbulance} user(s)</b> require immediate ambulance due to life-critical medical devices.
                    </p>
                  </div>
                )}

                {/* Decision chains per user */}
                {decisionResult.decisionMap.map((decision, i) => (
                  <div key={decision.userId} className={`rounded-xl border p-4 ${
                    decision.riskLevel === "critical" ? "border-red-200 bg-red-50" :
                    decision.riskLevel === "high" ? "border-orange-200 bg-orange-50" :
                    decision.riskLevel === "medium" ? "border-yellow-200 bg-yellow-50" :
                    "border-green-200 bg-green-50"
                  }`}>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold ${
                          decision.riskLevel === "critical" ? "bg-red-500" :
                          decision.riskLevel === "high" ? "bg-orange-500" :
                          decision.riskLevel === "medium" ? "bg-yellow-500" : "bg-green-500"
                        }`}>{i + 1}</div>
                        <div>
                          <p className="font-bold text-gray-800">{decision.userName}</p>
                          <p className="text-gray-500 text-xs">{decision.userAddress}</p>
                        </div>
                      </div>
                      <span className={`text-xs px-2 py-1 rounded-full font-bold ${
                        decision.riskLevel === "critical" ? "bg-red-500 text-white" :
                        decision.riskLevel === "high" ? "bg-orange-500 text-white" :
                        decision.riskLevel === "medium" ? "bg-yellow-500 text-white" : "bg-green-500 text-white"
                      }`}>{decision.priorityScore}/100</span>
                    </div>

                    {/* Overall Decision */}
                    <div className="bg-white rounded-lg p-3 mb-3 border border-gray-100">
                      <p className="text-xs text-gray-400 mb-1">Overall Decision</p>
                      <p className="text-sm font-bold text-gray-800">
                        {decision.overallDecision === "AMBULANCE_REQUIRED" ? "🚨 Ambulance Required + Contact Chain" :
                         decision.overallDecision === "CONTACT_EMERGENCY_CONTACT_FIRST" ? "📞 Contact Emergency Contact First" :
                         "🚑 Send Best Matched Responder"}
                      </p>
                      {decision.reasoning && (
                        <p className="text-xs text-gray-500 mt-1 italic">{decision.reasoning}</p>
                      )}
                      <p className="text-xs text-blue-600 mt-1 font-medium">⏱ {decision.estimatedResponseTime}</p>
                    </div>

                    {/* Matched Responders */}
                    {decision.matchedResponders?.length > 0 && (
                      <div className="mb-3">
                        <p className="text-xs font-bold text-gray-600 mb-1">Best Matched Responders:</p>
                        <div className="space-y-1">
                          {decision.matchedResponders.map((r, k) => (
                            <div key={k} className="flex items-center justify-between bg-white rounded-lg px-3 py-1.5 border border-gray-100">
                              <div className="flex items-center gap-2">
                                <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${k === 0 ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
                                  {k === 0 ? "Best" : `#${k + 1}`}
                                </span>
                                <p className="text-xs font-medium text-gray-700">{r.name}</p>
                                <p className="text-xs text-gray-400">{r.role}</p>
                              </div>
                              <span className="text-xs text-blue-600 font-bold">Score: {r.matchScore}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Sequential Decision Chain */}
                    <p className="text-xs font-bold text-gray-600 mb-2">Sequential Response Chain:</p>
                    <div className="space-y-2">
                      {decision.decisionChain.map((step, j) => (
                        <div key={j} className="flex items-start gap-2">
                          <div className="flex flex-col items-center">
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-white text-xs flex-shrink-0 font-bold ${
                              step.status === "immediate" ? "bg-red-500" :
                              step.status === "fallback" ? "bg-gray-400" :
                              step.type === "contact_emergency" ? "bg-purple-500" :
                              step.type === "contact_responder" ? "bg-blue-500" :
                              step.type === "contact_ambulance" ? "bg-red-600" :
                              step.type === "contact_police" ? "bg-gray-600" : "bg-orange-500"
                            }`}>{step.order}</div>
                            {j < decision.decisionChain.length - 1 && (
                              <div className="w-0.5 h-3 bg-gray-200 mt-0.5" />
                            )}
                          </div>
                          <div className={`flex-1 rounded-lg p-2 border mb-1 ${
                            step.status === "immediate" ? "bg-red-50 border-red-200" :
                            step.status === "fallback" ? "bg-gray-50 border-gray-200" :
                            "bg-white border-gray-100"
                          }`}>
                            <div className="flex items-center justify-between">
                              <p className="text-xs font-bold text-gray-700">
                                {step.type === "contact_emergency" ? "📞 " :
                                 step.type === "contact_responder" ? "🚑 " :
                                 step.type === "contact_ambulance" ? "🚨 " :
                                 step.type === "contact_police" ? "👮 " : "🚒 "}
                                {step.label || step.type}
                              </p>
                              <div className="flex gap-1">
                                {step.status === "immediate" && (
                                  <span className="bg-red-500 text-white text-xs px-1.5 py-0.5 rounded font-bold">NOW</span>
                                )}
                                {step.status === "fallback" && (
                                  <span className="bg-gray-400 text-white text-xs px-1.5 py-0.5 rounded">IF ALL FAIL</span>
                                )}
                              </div>
                            </div>
                            <p className="text-xs text-gray-600 mt-0.5">→ {step.target?.name}</p>
                            {step.target?.phone && step.target.phone !== "911" && (
                              <p className="text-xs text-gray-400">{step.target.phone}</p>
                            )}
                            {step.target?.role && (
                              <p className="text-xs text-blue-500">
                                {step.target.role}{step.target.matchScore ? ` • Match: ${step.target.matchScore}` : ""}
                              </p>
                            )}
                            {step.target?.skills?.length > 0 && (
                              <p className="text-xs text-green-600 mt-0.5">
                                Skills: {step.target.skills.slice(0, 3).join(", ")}
                              </p>
                            )}
                            {step.waitMinutes > 0 && (
                              <div className="mt-1 flex items-center gap-1">
                                <span className="text-orange-500 text-xs">⏱ Wait {step.waitMinutes} min</span>
                                <span className="text-gray-400 text-xs">→ if no response: {step.ifNoResponse?.replace(/_/g, " ")}</span>
                              </div>
                            )}
                            {step.reason && (
                              <p className="text-xs text-red-600 mt-0.5">⚠ {step.reason}</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}

                {decisionResult.decisionMap.length === 0 && (
                  <div className="text-center py-6 bg-gray-50 rounded-xl">
                    <p className="text-gray-500 text-sm">No decisions to make.</p>
                  </div>
                )}

                <div className="bg-orange-50 rounded-xl p-3 border border-orange-200">
                  <p className="text-orange-800 text-sm font-medium">✓ Sequential decision chains created</p>
                  <p className="text-orange-600 text-xs mt-1">→ Notification Agent will follow this chain in order</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Notification Agent Results */}
        {(notificationLoading || notificationResult) && (
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <Bell className="w-5 h-5 text-green-600" />
              <p className="font-bold text-gray-800">Notification Agent Results</p>
              {notificationLoading && <RefreshCw className="w-4 h-4 text-green-500 animate-spin ml-auto" />}
            </div>

            {notificationLoading && (
              <div className="space-y-2">
                {["Sending SMS to emergency contacts...", "Making automated phone calls...", "Alerting matched responders...", "Sending emails via EmailJS...", "Updating response queue..."].map((step, i) => (
                  <div key={i} className="flex items-center gap-2 bg-green-50 rounded-xl p-3">
                    <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                    <p className="text-green-700 text-sm">{step}</p>
                  </div>
                ))}
              </div>
            )}

            {notificationResult && !notificationLoading && (
              <div className="space-y-4">
                <div className="bg-green-50 rounded-xl p-3 border border-green-200">
                  <p className="text-green-800 font-bold text-sm">
                    ✓ {notificationResult.totalNotified} user(s) notified
                  </p>
                  <p className="text-green-600 text-xs mt-1">
                    {new Date(notificationResult.notifiedAt).toLocaleTimeString()}
                  </p>
                </div>

                {/* Email Results */}
                {emailsSent.length > 0 && (
                  <div className="bg-blue-50 rounded-xl p-3 border border-blue-200">
                    <p className="text-blue-800 text-sm font-bold mb-2">📧 Email Notifications</p>
                    {emailsSent.map((e, i) => (
                      <div key={i} className="flex items-center justify-between py-1 border-b border-blue-100 last:border-0">
                        <div>
                          <p className="text-xs font-medium text-blue-700">To: {e.to}</p>
                          <p className="text-xs text-blue-500">For: {e.user} — {e.email}</p>
                        </div>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${e.success ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                          {e.success ? "✓ Sent" : "✗ Failed"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {notificationResult.results?.map((result, i) => (
                  <div key={i} className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                    <p className="font-bold text-gray-800 mb-3">{result.userName}</p>
                    <div className="space-y-2">
                      {result.notifications?.map((notif, j) => (
                        <div key={j} className={`rounded-lg p-3 border ${
                          notif.type === "emergency_contact" ? "bg-purple-50 border-purple-200" :
                          notif.type === "responder" ? "bg-blue-50 border-blue-200" :
                          notif.type === "ambulance" ? "bg-red-50 border-red-200" :
                          notif.type === "police" ? "bg-gray-50 border-gray-200" :
                          "bg-orange-50 border-orange-200"
                        }`}>
                          <div className="flex items-center justify-between mb-1">
                            <p className="text-xs font-bold text-gray-700">
                              {notif.type === "emergency_contact" ? "📞 Emergency Contact" :
                               notif.type === "responder" ? "🚑 Responder" :
                               notif.type === "ambulance" ? "🚨 Ambulance" :
                               notif.type === "police" ? "👮 Police (Standby)" : "🚒 Fire Dept"}
                            </p>
                            <span className={`text-xs px-1.5 py-0.5 rounded ${
                              notif.status === "on_standby" ? "bg-gray-100 text-gray-600" : "bg-green-100 text-green-700"
                            }`}>
                              {notif.status === "on_standby" ? "Standby" : "✓ Notified"}
                            </span>
                          </div>
                          <p className="text-xs text-gray-600">→ {notif.target}</p>
                          {notif.message && (
                            <p className="text-xs text-gray-400 mt-0.5 italic">{notif.message}</p>
                          )}
                          <div className="flex gap-2 mt-1">
                            {notif.sms && (
                              <span className={`text-xs px-2 py-0.5 rounded-full ${notif.sms.success ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                                SMS {notif.sms.success ? "✓" : "✗"}
                              </span>
                            )}
                            {notif.call && (
                              <span className={`text-xs px-2 py-0.5 rounded-full ${notif.call.success ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                                Call {notif.call.success ? "✓" : "✗"}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}

                <div className="bg-green-50 rounded-xl p-3 border border-green-200">
                  <p className="text-green-800 text-sm font-medium">✓ All notifications dispatched</p>
                  <p className="text-green-600 text-xs mt-1">→ Monitoring for responses and escalating if needed...</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: "Total", value: stats.total, color: "bg-blue-50 text-blue-700" },
            { label: "Critical", value: stats.critical, color: "bg-red-50 text-red-700" },
            { label: "High", value: stats.high, color: "bg-orange-50 text-orange-700" },
            { label: "Medium", value: stats.medium, color: "bg-yellow-50 text-yellow-700" },
          ].map(({ label, value, color }) => (
            <div key={label} className={`${color} rounded-xl p-3 text-center`}>
              <p className="font-bold text-2xl">{value}</p>
              <p className="text-xs">{label}</p>
            </div>
          ))}
        </div>

        {/* Filter */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {["all", "critical", "high", "medium", "low"].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                filter === f ? "bg-slate-900 text-white" : "bg-white text-gray-600 border border-gray-200"
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>

        {/* Alerts List */}
        <div className="space-y-3">
          {loading && alerts.length === 0 && (
            <div className="bg-white rounded-2xl p-8 text-center">
              <RefreshCw className="w-8 h-8 text-blue-500 animate-spin mx-auto mb-3" />
              <p className="text-gray-500">Fetching live disaster alerts from NWS...</p>
            </div>
          )}

          {!loading && filtered.length === 0 && (
            <div className="bg-white rounded-2xl p-8 text-center">
              <Activity className="w-8 h-8 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No alerts found</p>
              <p className="text-gray-400 text-sm">Monitoring is active — alerts will appear automatically</p>
            </div>
          )}

          {filtered.map((alert, i) => (
            <div key={alert.id || i} className={`rounded-2xl p-4 border ${
              severityConfig[alert.severity]?.color || "bg-gray-50 border-gray-200 text-gray-800"
            } ${alert.isDemo ? "ring-2 ring-red-400" : ""}`}>
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full flex-shrink-0 ${severityConfig[alert.severity]?.dot || "bg-gray-400"}`} />
                  <p className="font-bold text-sm">{alert.type}</p>
                  {alert.isDemo && (
                    <span className="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">DEMO</span>
                  )}
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full ${severityConfig[alert.severity]?.badge || "bg-gray-400 text-white"}`}>
                  {alert.severity?.toUpperCase()}
                </span>
              </div>
              <p className="text-sm font-medium mb-1">{alert.title}</p>
              <div className="flex items-center gap-1 mb-2">
                <MapPin className="w-3 h-3 opacity-60" />
                <p className="text-xs opacity-70">{alert.area}</p>
              </div>
              {alert.description && (
                <p className="text-xs opacity-70 line-clamp-2">{alert.description}</p>
              )}
              <div className="flex items-center justify-between mt-2">
                <p className="text-xs opacity-50">Source: {alert.source}</p>
                {alert.sent && (
                  <p className="text-xs opacity-50">{new Date(alert.sent).toLocaleTimeString()}</p>
                )}
              </div>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}

