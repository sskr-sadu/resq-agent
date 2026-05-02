// import { NextResponse } from "next/server";

// async function fetchNWSAlerts() {
//   try {
//     const res = await fetch("https://api.weather.gov/alerts/active", {
//       headers: { "User-Agent": "ResQAgent/1.0 (emergency@resqagent.com)" },
//       next: { revalidate: 0 },
//     });
//     const data = await res.json();
//     return data.features || [];
//   } catch (err) {
//     console.error("NWS fetch error:", err);
//     return [];
//   }
// }

// function parseSeverity(severity) {
//   switch (severity?.toLowerCase()) {
//     case "extreme": return "critical";
//     case "severe": return "high";
//     case "moderate": return "medium";
//     default: return "low";
//   }
// }

// function parseAlert(feature) {
//   const props = feature.properties;
//   return {
//     id: feature.id,
//     type: props.event || "Unknown",
//     severity: parseSeverity(props.severity),
//     title: props.headline || props.event,
//     description: props.description?.substring(0, 300) || "",
//     area: props.areaDesc || "Unknown area",
//     state: props.areaDesc?.split(",").pop()?.trim() || "US",
//     sent: props.sent,
//     expires: props.expires,
//     source: "NWS",
//     isDemo: false,
//   };
// }

// export async function GET(request) {
//   const { searchParams } = new URL(request.url);
//   const action = searchParams.get("action");

//   if (action === "demo") {
//     const demoDisaster = {
//       id: `demo-minneapolis-tornado-${Date.now()}`,
//       type: "Tornado Warning",
//       severity: "critical",
//       title: "Tornado Warning — Minneapolis, MN",
//       description: "A tornado warning has been issued for Minneapolis and surrounding Hennepin County areas. A large and extremely dangerous tornado has been confirmed moving northeast at 35mph. Take shelter immediately in the lowest floor of a sturdy building. Avoid windows.",
//       area: "Minneapolis, Hennepin County, MN",
//       state: "MN",
//       sent: new Date().toISOString(),
//       expires: new Date(Date.now() + 3600000).toISOString(),
//       source: "DEMO",
//       isDemo: true,
//       affectedState: "MN",
//       affectedCity: "Minneapolis",
//     };

//     return NextResponse.json({
//       success: true,
//       alert: demoDisaster,
//       message: "Demo tornado triggered in Minneapolis!",
//     });
//   }

//   if (action === "fetch") {
//     const features = await fetchNWSAlerts();
//     const alerts = features.slice(0, 50).map(parseAlert);
//     return NextResponse.json({
//       success: true,
//       alerts,
//       total: features.length,
//       fetchedAt: new Date().toISOString(),
//     });
//   }

//   return NextResponse.json({ error: "Invalid action" }, { status: 400 });
// }
// import { NextResponse } from "next/server";

// async function getAIAnalysis(location, demo = false) {
//   try {
//     const baseUrl =
//       process.env.NEXT_PUBLIC_BASE_URL ||
//       "http://localhost:3000";

//     const res = await fetch(
//       `${baseUrl}/api/agent`,
//       {
//         method: "POST",
//         headers: {
//           "Content-Type":
//             "application/json",
//         },
//         body: JSON.stringify({
//           action: demo
//             ? "demo"
//             : "monitor",
//           user: {
//             address: location,
//           },
//         }),
//       }
//     );

//     return await res.json();
//   } catch {
//     return null;
//   }
// }

// export async function GET(request) {
//   try {
//     const { searchParams } =
//       new URL(request.url);

//     const action =
//       searchParams.get(
//         "action"
//       );

//     const location =
//       searchParams.get(
//         "location"
//       ) || "Minneapolis";

//     const isDemo =
//       action === "demo";

//     const ai =
//       await getAIAnalysis(
//         location,
//         isDemo
//       );

//     const disaster =
//       ai?.disaster
//         ?.activeDisasters?.[0] || {
//         type:
//           "Tornado Warning",
//         severity:
//           "critical",
//         eta: "ongoing",
//         description:
//           "AI simulated disaster",
//         affectedAreas: [
//           location,
//         ],
//       };

//     return NextResponse.json({
//       success: true,

//       alert: {
//         id: `alert-${Date.now()}`,
//         type:
//           disaster.type,
//         severity:
//           disaster.severity,
//         title: `${disaster.type} — ${location}`,
//         description:
//           disaster.description,
//         area: location,
//         eta:
//           disaster.eta,
//         source: "AI",
//         isDemo,
//       },

//       ai,

//       monitoredAt:
//         new Date().toISOString(),
//     });
//   } catch (error) {
//     return NextResponse.json(
//       {
//         error:
//           error.message,
//       },
//       {
//         status: 500,
//       }
//     );
//   }
// }
import { NextResponse } from "next/server";

/* =========================
   🔹 Fetch Real NWS Alerts
========================= */
async function fetchNWSAlerts() {
  try {
    const res = await fetch(
      "https://api.weather.gov/alerts/active",
      {
        headers: {
          "User-Agent": "ResQAgent/1.0 (emergency@resqagent.com)",
        },
        cache: "no-store",
      }
    );

    const data = await res.json();
    return data.features || [];
  } catch (err) {
    console.error("NWS fetch error:", err);
    return [];
  }
}

/* =========================
   🔹 Parse Alert
========================= */
function parseAlert(feature) {
  const props = feature.properties;

  return {
    id: feature.id,
    type: props.event || "Unknown",
    severity: props.severity?.toLowerCase() || "unknown",
    description: props.description?.slice(0, 300) || "",
    area: props.areaDesc || "",
    sent: props.sent,
    expires: props.expires,
    source: "NWS",
  };
}

/* =========================
   🔹 AI Enhancement (optional)
========================= */
async function enhanceWithAI(alert) {
  try {
    const baseUrl =
      process.env.NEXT_PUBLIC_BASE_URL ||
      "http://localhost:3000";

    const res = await fetch(`${baseUrl}/api/agent`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        action: "monitor",
        user: { address: alert.area },
      }),
    });

    const ai = await res.json();

    return {
      ...alert,
      aiInsights: {
        severity: ai?.context?.risk?.riskLevel,
        explanation: ai?.context?.risk?.reason,
      },
    };
  } catch {
    return alert;
  }
}

/* =========================
   🚀 MAIN HANDLER
========================= */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);

    const action = searchParams.get("action");
    const location = searchParams.get("location") || "Minneapolis";

    /* =========================
       DEMO MODE
    ========================= */
    if (action === "demo") {
      const demo = {
        id: `demo-${Date.now()}`,
        type: "Tornado Warning",
        severity: "critical",
        description: "Severe tornado detected. Take shelter immediately.",
        area: location,
        source: "DEMO",
      };

      const enhanced = await enhanceWithAI(demo);

      return NextResponse.json({
        success: true,
        alert: enhanced,
        isDemo: true,
      });
    }

    /* =========================
       REAL ALERTS
    ========================= */
    const features = await fetchNWSAlerts();

    const alerts = features
      .map(parseAlert)
      .filter(a =>
        a.area.toLowerCase().includes(location.toLowerCase())
      );

    if (alerts.length === 0) {
      return NextResponse.json({
        success: true,
        alert: null,
        message: "No active alerts",
      });
    }

    const enhanced = await enhanceWithAI(alerts[0]);

    return NextResponse.json({
      success: true,
      alert: enhanced,
      total: alerts.length,
    });

  } catch (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}