// import { NextResponse } from "next/server";
// import { createClient } from "@supabase/supabase-js";

// const supabase = createClient(
//   process.env.NEXT_PUBLIC_SUPABASE_URL,
//   process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
// );

// const DEVICE_SCORES = {
//   "ventilator": 50,
//   "oxygen concentrator": 45,
//   "dialysis machine": 40,
//   "heart monitor": 38,
//   "insulin pump": 35,
//   "feeding tube": 30,
//   "cpap machine": 25,
//   "wheelchair (electric)": 20,
//   "wheelchair": 20,
//   "hearing aid": 10,
//   "none": 0,
// };

// const DISABILITY_SCORES = {
//   "mobility impairment": 25,
//   "chronic illness": 22,
//   "cognitive disability": 20,
//   "mental health condition": 18,
//   "visual impairment": 15,
//   "hearing impairment": 10,
//   "other": 10,
// };

// const MOBILITY_SCORES = {
//   "bedridden": 25,
//   "uses wheelchair": 20,
//   "needs assistance": 15,
//   "uses cane/walker": 10,
//   "fully mobile": 0,
// };

// const DISASTER_MULTIPLIERS = {
//   "tornado warning": { mobility: 1.5, devices: 1.2, refrigeration: 1.0 },
//   "flood warning": { mobility: 1.8, devices: 1.3, refrigeration: 1.0 },
//   "hurricane warning": { mobility: 1.5, devices: 1.5, refrigeration: 1.0 },
//   "power outage": { devices: 2.0, mobility: 1.0, refrigeration: 2.0 },
//   "winter storm warning": { mobility: 1.3, devices: 1.2, refrigeration: 1.0 },
//   "extreme heat warning": { devices: 1.4, mobility: 1.0, refrigeration: 1.8 },
//   "earthquake warning": { mobility: 1.6, devices: 1.2, refrigeration: 1.0 },
//   "wildfire warning": { mobility: 1.5, devices: 1.1, refrigeration: 1.0 },
//   "default": { mobility: 1.0, devices: 1.0, refrigeration: 1.0 },
// };

// // State abbreviation to full name mapping
// const STATE_MAP = {
//   "MN": "Minnesota", "TX": "Texas", "CA": "California",
//   "FL": "Florida", "NY": "New York", "IL": "Illinois",
//   "OH": "Ohio", "PA": "Pennsylvania", "GA": "Georgia",
//   "NC": "North Carolina", "MI": "Michigan", "NJ": "New Jersey",
//   "VA": "Virginia", "WA": "Washington", "AZ": "Arizona",
//   "MA": "Massachusetts", "TN": "Tennessee", "IN": "Indiana",
//   "MO": "Missouri", "MD": "Maryland", "WI": "Wisconsin",
//   "CO": "Colorado", "MN": "Minnesota", "AL": "Alabama",
//   "SC": "South Carolina", "LA": "Louisiana", "KY": "Kentucky",
//   "OR": "Oregon", "OK": "Oklahoma", "CT": "Connecticut",
// };

// function extractLocationFromDisaster(disaster) {
//   const area = disaster?.area || "";
//   const title = disaster?.title || "";
//   const combined = `${area} ${title}`.toUpperCase();

//   // Extract state abbreviations
//   const stateAbbrs = Object.keys(STATE_MAP);
//   const foundStates = stateAbbrs.filter(abbr => {
//     const regex = new RegExp(`\\b${abbr}\\b`);
//     return regex.test(combined);
//   });

//   // Extract city names
//   const cities = [];
//   if (combined.includes("MINNEAPOLIS")) cities.push("Minneapolis");
//   if (combined.includes("HOUSTON")) cities.push("Houston");
//   if (combined.includes("SAN FRANCISCO")) cities.push("San Francisco");
//   if (combined.includes("CHICAGO")) cities.push("Chicago");
//   if (combined.includes("NEW YORK")) cities.push("New York");
//   if (combined.includes("LOS ANGELES")) cities.push("Los Angeles");
//   if (combined.includes("DALLAS")) cities.push("Dallas");
//   if (combined.includes("PHOENIX")) cities.push("Phoenix");
//   if (combined.includes("PHILADELPHIA")) cities.push("Philadelphia");
//   if (combined.includes("SAN ANTONIO")) cities.push("San Antonio");

//   return { states: foundStates, cities };
// }

// function userIsInAffectedArea(user, location) {
//   if (!user.address) return false;
//   const userAddress = user.address.toUpperCase();

//   // Check cities
//   for (const city of location.cities) {
//     if (userAddress.includes(city.toUpperCase())) return true;
//   }

//   // Check states
//   for (const state of location.states) {
//     if (userAddress.includes(`, ${state}`) ||
//         userAddress.includes(` ${state} `) ||
//         userAddress.includes(` ${state},`) ||
//         userAddress.includes(STATE_MAP[state]?.toUpperCase() || "")) {
//       return true;
//     }
//   }

//   return false;
// }

// function calculateScore(user, disaster) {
//   const disasterType = disaster?.type?.toLowerCase() || "default";
//   const multipliers = DISASTER_MULTIPLIERS[disasterType] || DISASTER_MULTIPLIERS["default"];

//   const devices = user.devices || [];
//   let deviceScore = 0;
//   devices.forEach(device => {
//     const score = DEVICE_SCORES[device.toLowerCase()] || 0;
//     deviceScore = Math.max(deviceScore, score);
//   });
//   deviceScore = deviceScore * (multipliers.devices || 1.0);

//   const disabilityScore = DISABILITY_SCORES[user.disability_type?.toLowerCase()] || 10;
//   const mobilityScore = (MOBILITY_SCORES[user.mobility_status?.toLowerCase()] || 0) * (multipliers.mobility || 1.0);
//   const refrigerationScore = user.needs_refrigeration ? 15 * (multipliers.refrigeration || 1.0) : 0;

//   const total = Math.min(
//     Math.round(deviceScore + disabilityScore + mobilityScore + refrigerationScore),
//     100
//   );

//   return {
//     total,
//     breakdown: {
//       deviceScore: Math.round(deviceScore),
//       disabilityScore: Math.round(disabilityScore),
//       mobilityScore: Math.round(mobilityScore),
//       refrigerationScore: Math.round(refrigerationScore),
//     }
//   };
// }

// function getRiskLevel(score) {
//   if (score >= 80) return "critical";
//   if (score >= 60) return "high";
//   if (score >= 40) return "medium";
//   return "low";
// }

// function getImmediateNeeds(user, disaster) {
//   const needs = [];
//   const devices = user.devices || [];

//   if (devices.some(d => ["ventilator", "oxygen concentrator", "cpap machine"].includes(d.toLowerCase()))) {
//     needs.push("Backup power source required immediately");
//   }
//   if (devices.some(d => d.toLowerCase().includes("insulin") || d.toLowerCase().includes("dialysis"))) {
//     needs.push("Medical device power backup critical");
//   }
//   if (user.needs_refrigeration) needs.push("Medication refrigeration needed");
//   if (["bedridden", "uses wheelchair", "needs assistance"].includes(user.mobility_status?.toLowerCase())) {
//     needs.push("Physical evacuation assistance required");
//   }
//   if (user.mobility_status?.toLowerCase() === "bedridden") {
//     needs.push("Stretcher or ambulance transport needed");
//   }
//   if (disaster?.type?.toLowerCase().includes("flood")) needs.push("Water rescue may be needed");
//   if (disaster?.type?.toLowerCase().includes("tornado")) needs.push("Shelter in lowest floor required");

//   return needs;
// }

// function getRecommendedAction(score) {
//   if (score >= 80) return "DISPATCH IMMEDIATELY — Life threatening risk";
//   if (score >= 60) return "PRIORITIZE — High risk, respond within 30 minutes";
//   if (score >= 40) return "MONITOR — Medium risk, check in within 1 hour";
//   return "ALERT — Low risk, standard emergency protocols";
// }

// export async function POST(request) {
//   try {
//     const { disaster, singleUser } = await request.json();

//     // Single user SOS — don't filter by location
//     if (singleUser) {
//       const { total, breakdown } = calculateScore(singleUser, { type: "User Emergency SOS" });
//       const riskLevel = getRiskLevel(total);

//       const rankedUser = {
//         userId: singleUser.id,
//         name: singleUser.name,
//         address: singleUser.address,
//         phone: singleUser.phone,
//         email: singleUser.email,
//         disabilityType: singleUser.disability_type,
//         mobilityStatus: singleUser.mobility_status,
//         devices: singleUser.devices,
//         needsRefrigeration: singleUser.needs_refrigeration,
//         emergencyContactName: singleUser.emergency_contact_name,
//         emergencyContactPhone: singleUser.emergency_contact_phone,
//         emergencyContactEmail: singleUser.emergency_contact_email,
//         priorityScore: total,
//         scoreBreakdown: breakdown,
//         riskLevel,
//         immediateNeeds: getImmediateNeeds(singleUser, { type: "SOS" }),
//         recommendedAction: getRecommendedAction(total),
//         communicationPref: singleUser.communication_pref,
//       };

//       return NextResponse.json({
//         success: true,
//         rankedUsers: [rankedUser],
//         summary: {
//           totalUsers: 1,
//           criticalCount: riskLevel === "critical" ? 1 : 0,
//           highCount: riskLevel === "high" ? 1 : 0,
//           mediumCount: riskLevel === "medium" ? 1 : 0,
//           lowCount: riskLevel === "low" ? 1 : 0,
//           averageScore: total,
//           topPriorityUser: rankedUser,
//           locationFiltered: false,
//         },
//         rankedAt: new Date().toISOString(),
//       });
//     }

//     // Extract affected location from disaster
//     const location = extractLocationFromDisaster(disaster);
//     console.log("Disaster location:", location);

//     // Get users already in queue
//     const { data: queuedUsers } = await supabase
//       .from("response_queue")
//       .select("user_id")
//       .in("status", ["pending", "in_progress"]);
//     const queuedUserIds = (queuedUsers || []).map(q => q.user_id);

//     // Pull all users not already helped
//     const { data: users, error } = await supabase
//       .from("users")
//       .select("*")
//       .neq("help_status", "helped");

//     if (error) throw error;

//     // Filter by location AND not in queue
//     let filteredUsers = (users || []).filter(u => !queuedUserIds.includes(u.id));

//     // Apply location filter only if we found specific locations
//     if (location.states.length > 0 || location.cities.length > 0) {
//       const locationFiltered = filteredUsers.filter(u => userIsInAffectedArea(u, location));
//       // Use location filter if it returns results, otherwise use all users
//       if (locationFiltered.length > 0) {
//         filteredUsers = locationFiltered;
//       }
//     }

//     if (!filteredUsers || filteredUsers.length === 0) {
//       return NextResponse.json({
//         success: true,
//         rankedUsers: [],
//         totalUsers: 0,
//         alreadyQueued: queuedUserIds.length,
//         disaster,
//         message: "No users found in affected area or all users already in queue",
//         locationFiltered: true,
//         affectedLocation: location,
//       });
//     }

//     // Score and rank
//     const rankedUsers = filteredUsers
//       .map(user => {
//         const { total, breakdown } = calculateScore(user, disaster);
//         const riskLevel = getRiskLevel(total);

//         return {
//           userId: user.id,
//           name: user.name,
//           address: user.address,
//           phone: user.phone,
//           email: user.email,
//           disabilityType: user.disability_type,
//           mobilityStatus: user.mobility_status,
//           devices: user.devices,
//           needsRefrigeration: user.needs_refrigeration,
//           emergencyContactName: user.emergency_contact_name,
//           emergencyContactPhone: user.emergency_contact_phone,
//           emergencyContactEmail: user.emergency_contact_email,
//           priorityScore: total,
//           scoreBreakdown: breakdown,
//           riskLevel,
//           immediateNeeds: getImmediateNeeds(user, disaster),
//           recommendedAction: getRecommendedAction(total),
//           communicationPref: user.communication_pref,
//         };
//       })
//       .sort((a, b) => b.priorityScore - a.priorityScore);

//     const priorityMap = {
//       critical: rankedUsers.filter(u => u.riskLevel === "critical"),
//       high: rankedUsers.filter(u => u.riskLevel === "high"),
//       medium: rankedUsers.filter(u => u.riskLevel === "medium"),
//       low: rankedUsers.filter(u => u.riskLevel === "low"),
//     };

//     return NextResponse.json({
//       success: true,
//       disaster,
//       rankedUsers,
//       priorityMap,
//       summary: {
//         totalUsers: rankedUsers.length,
//         alreadyQueued: queuedUserIds.length,
//         criticalCount: priorityMap.critical.length,
//         highCount: priorityMap.high.length,
//         mediumCount: priorityMap.medium.length,
//         lowCount: priorityMap.low.length,
//         averageScore: rankedUsers.length > 0
//           ? Math.round(rankedUsers.reduce((sum, u) => sum + u.priorityScore, 0) / rankedUsers.length)
//           : 0,
//         topPriorityUser: rankedUsers[0] || null,
//         locationFiltered: true,
//         affectedLocation: location,
//       },
//       rankedAt: new Date().toISOString(),
//     });

//   } catch (error) {
//     return NextResponse.json({ error: error.message }, { status: 500 });
//   }
// }

// import { NextResponse } from "next/server";
// import { createClient } from "@supabase/supabase-js";

// const supabase =
//   createClient(
//     process.env
//       .NEXT_PUBLIC_SUPABASE_URL,
//     process.env
//       .NEXT_PUBLIC_SUPABASE_ANON_KEY
//   );

// async function getAIRisk(
//   user,
//   disaster
// ) {
//   const baseUrl =
//     process.env
//       .NEXT_PUBLIC_BASE_URL ||
//     "http://localhost:3000";

//   const res =
//     await fetch(
//       `${baseUrl}/api/agent`,
//       {
//         method: "POST",
//         headers: {
//           "Content-Type":
//             "application/json",
//         },
//         body: JSON.stringify({
//           action: "sos",
//           user,
//           disaster,
//         }),
//       }
//     );

//   return await res.json();
// }

// export async function POST(
//   request
// ) {
//   try {
//     const {
//       disaster,
//     } =
//       await request.json();

//     const {
//       data: users,
//     } =
//       await supabase
//         .from("users")
//         .select("*");

//     const rankedUsers =
//       [];

//     for (const user of users || []) {
//       const ai =
//         await getAIRisk(
//           user,
//           disaster
//         );

//       rankedUsers.push({
//         userId:
//           user.id,

//         name:
//           user.name,

//         address:
//           user.address,

//         phone:
//           user.phone,

//         email:
//           user.email,

//         disabilityType:
//           user.disability_type,

//         mobilityStatus:
//           user.mobility_status,

//         devices:
//           user.devices,

//         emergencyContactName:
//           user.emergency_contact_name,

//         emergencyContactPhone:
//           user.emergency_contact_phone,

//         priorityScore:
//           ai.riskScore
//             ?.priorityScore || 50,

//         riskLevel:
//           ai.riskScore
//             ?.riskLevel ||
//           "medium",

//         aiAssessment:
//           ai,
//       });
//     }

//     rankedUsers.sort(
//       (a, b) =>
//         b.priorityScore -
//         a.priorityScore
//     );

//     return NextResponse.json({
//       success: true,

//       rankedUsers,

//       summary: {
//         totalUsers:
//           rankedUsers.length,

//         criticalCount:
//           rankedUsers.filter(
//             u =>
//               u.riskLevel ===
//               "critical"
//           ).length,
//       },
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
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

/* =========================
   🔹 AI Risk Helper
========================= */
async function getAIRisk(user, disaster) {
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
        action: "risk",
        user,
      }),
    });

    return await res.json();
  } catch {
    return null;
  }
}

/* =========================
   🔹 Deterministic Scoring
========================= */
function baseScore(user, disaster) {
  let score = 0;

  const devices = (user.devices || []).map(d => d.toLowerCase());

  if (devices.includes("ventilator")) score += 40;
  if (devices.includes("oxygen concentrator")) score += 35;
  if (devices.includes("dialysis machine")) score += 30;
  if (devices.includes("insulin pump")) score += 25;

  if (user.mobility_status?.toLowerCase().includes("wheelchair")) score += 25;
  if (user.mobility_status?.toLowerCase().includes("bedridden")) score += 30;

  if (user.needs_refrigeration) score += 20;

  if (disaster?.severity === "critical") score += 25;
  if (disaster?.severity === "high") score += 15;

  return Math.min(score, 100);
}

/* =========================
   🔹 Location Filter
========================= */
function isAffected(user, disaster) {
  if (!user.address || !disaster?.area) return true;

  return user.address
    .toLowerCase()
    .includes(disaster.area.toLowerCase());
}

/* =========================
   🚀 MAIN
========================= */
export async function POST(request) {
  try {
    const { disaster, singleUser } = await request.json();

    /* =========================
       SINGLE USER (SOS)
    ========================= */
    if (singleUser) {
      const ai = await getAIRisk(singleUser, disaster);
      const base = baseScore(singleUser, disaster);

      const finalScore = Math.min(
        Math.round(base * 0.7 + (ai?.context?.risk?.priorityScore || 50) * 0.3),
        100
      );

      return NextResponse.json({
        success: true,
        rankedUsers: [
          {
            userId: singleUser.id,
            name: singleUser.name,
            address: singleUser.address,

            priorityScore: finalScore,
            riskLevel: ai?.context?.risk?.riskLevel || "medium",

            explanation: {
              baseScore: base,
              aiScore: ai?.context?.risk?.priorityScore,
              reason: ai?.context?.risk?.reason,
            },
          },
        ],
      });
    }

    /* =========================
       GET USERS
    ========================= */
    const { data: users } = await supabase
      .from("users")
      .select("*");

    /* =========================
       GET QUEUE
    ========================= */
    const { data: queued } = await supabase
      .from("response_queue")
      .select("user_id")
      .in("status", ["pending", "in_progress"]);

    const queuedIds = (queued || []).map(q => q.user_id);

    /* =========================
       FILTER USERS
    ========================= */
    const filtered = (users || [])
      .filter(u => !queuedIds.includes(u.id))
      .filter(u => isAffected(u, disaster));

    const rankedUsers = [];

    /* =========================
       SCORING
    ========================= */
    for (const user of filtered) {
      const ai = await getAIRisk(user, disaster);

      const base = baseScore(user, disaster);

      const aiScore =
        ai?.context?.risk?.priorityScore || 50;

      const finalScore = Math.min(
        Math.round(base * 0.7 + aiScore * 0.3),
        100
      );

      rankedUsers.push({
        userId: user.id,
        name: user.name,
        address: user.address,

        priorityScore: finalScore,
        riskLevel: ai?.context?.risk?.riskLevel || "medium",

        explanation: {
          baseScore: base,
          aiScore,
          reason: ai?.context?.risk?.reason,
        },
      });
    }

    rankedUsers.sort(
      (a, b) => b.priorityScore - a.priorityScore
    );

    return NextResponse.json({
      success: true,
      disaster,
      rankedUsers,

      summary: {
        totalUsers: rankedUsers.length,
        topPriorityUser: rankedUsers[0] || null,
      },
    });

  } catch (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}