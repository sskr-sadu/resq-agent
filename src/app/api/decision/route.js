// import { NextResponse } from "next/server";
// import { createClient } from "@supabase/supabase-js";

// const supabase = createClient(
//   process.env.NEXT_PUBLIC_SUPABASE_URL,
//   process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
// );

// const DECISIONS = {
//   CONTACT_EMERGENCY: "contact_emergency",
//   CONTACT_RESPONDER: "contact_responder",
//   CONTACT_AMBULANCE: "contact_ambulance",
//   CONTACT_POLICE: "contact_police",
//   CONTACT_FIRE: "contact_fire",
// };

// // Only add special services if SPECIFICALLY needed
// function determineSpecialServices(user, disaster) {
//   const services = [];
//   const devices = (user.devices || []).map(d => d.toLowerCase());
//   const disasterType = disaster?.type?.toLowerCase() || "";

//   // Ambulance ONLY if life-critical medical device
//   const needsAmbulance =
//     devices.some(d => ["ventilator", "oxygen concentrator", "dialysis machine"].includes(d)) ||
//     user.mobilityStatus?.toLowerCase() === "bedridden";

//   if (needsAmbulance) {
//     services.push({
//       type: "ambulance",
//       reason: devices.includes("ventilator")
//         ? "Patient on ventilator — requires medical transport"
//         : devices.includes("oxygen concentrator")
//         ? "Patient on oxygen — requires medical transport"
//         : devices.includes("dialysis machine")
//         ? "Dialysis patient — requires medical transport"
//         : "Bedridden patient — requires ambulance",
//       priority: "critical",
//       triggerImmediately: true,
//     });
//   }

//   // Fire dept ONLY if fire/wildfire disaster
//   const needsFire =
//     disasterType.includes("fire") ||
//     disasterType.includes("wildfire") ||
//     disasterType.includes("explosion");

//   if (needsFire) {
//     services.push({
//       type: "fire",
//       reason: "Fire disaster requires fire department response",
//       priority: "high",
//       triggerImmediately: true,
//     });
//   }

//   // Police is the LAST RESORT fallback — not added here
//   // Police is automatically added to chain if all responders fail

//   return services;
// }

// // Match responder skills to user needs
// function matchResponderToUser(user, responders) {
//   const devices = (user.devices || []).map(d => d.toLowerCase());
//   const disability = user.disabilityType?.toLowerCase() || "";

//   const needsMedical =
//     devices.some(d => ["ventilator", "oxygen concentrator", "dialysis machine",
//       "heart monitor", "insulin pump", "feeding tube"].includes(d)) ||
//     disability.includes("chronic") ||
//     disability.includes("respiratory");

//   const needsPhysical =
//     ["bedridden", "uses wheelchair", "needs assistance"].includes(
//       user.mobilityStatus?.toLowerCase()
//     );

//   const needsSignLanguage =
//     disability.includes("hearing") ||
//     (user.communicationPref || "").toLowerCase().includes("sign");

//   const scored = responders
//     .filter(r => r.status === "free")
//     .map(r => {
//       const skills = (r.skills || []).map(s => s.toLowerCase());
//       let matchScore = 0;

//       // Medical skills match
//       if (needsMedical) {
//         if (skills.some(s => ["paramedic", "nurse", "doctor", "emt", "medical",
//           "first aid", "ventilator support", "dialysis care", "cardiac care"].includes(s))) {
//           matchScore += 50;
//         }
//         if (["paramedic", "nurse/doctor"].includes(r.role?.toLowerCase())) {
//           matchScore += 30;
//         }
//       }

//       // Physical rescue skills match
//       if (needsPhysical) {
//         if (skills.some(s => ["physical rescue", "evacuation", "wheelchair assistance",
//           "search and rescue"].includes(s))) {
//           matchScore += 40;
//         }
//         if (r.role?.toLowerCase() === "firefighter") matchScore += 20;
//       }

//       // Sign language match
//       if (needsSignLanguage && skills.includes("sign language")) {
//         matchScore += 30;
//       }

//       // General caregiver bonus
//       if (skills.includes("disability support")) matchScore += 15;

//       // Base score for any responder
//       matchScore += 10;

//       return { ...r, matchScore };
//     })
//     .sort((a, b) => b.matchScore - a.matchScore);

//   return scored;
// }

// // Build SEQUENTIAL decision chain
// function buildDecisionChain(user, matchedResponders, disaster) {
//   const chain = [];
//   let order = 1;
//   const specialServices = determineSpecialServices(user, disaster);

//   // STEP 1: Emergency contact FIRST (if exists)
//   if (user.emergencyContactName && user.emergencyContactPhone) {
//     chain.push({
//       order: order++,
//       type: DECISIONS.CONTACT_EMERGENCY,
//       label: "Call Emergency Contact",
//       target: {
//         name: user.emergencyContactName,
//         phone: user.emergencyContactPhone,
//         email: user.emergencyContactEmail || null,
//         relation: user.emergencyContactRelation,
//       },
//       message: `URGENT: ${user.name} needs emergency help! Disaster: ${disaster?.type || "Emergency"}. Location: ${user.address}. Please respond immediately or decline so we can find next available help.`,
//       waitMinutes: 5,
//       ifNoResponse: "escalate_to_responder_1",
//       ifDeclined: "escalate_to_responder_1",
//       status: "pending",
//     });
//   }

//   // STEPS 2-4: Responders SEQUENTIALLY (one at a time)
//   const top3 = matchedResponders.slice(0, 3);
//   top3.forEach((responder, i) => {
//     const isLast = i === top3.length - 1;
//     chain.push({
//       order: order++,
//       type: DECISIONS.CONTACT_RESPONDER,
//       label: `Call Responder ${i + 1}${i === 0 ? " (Best Match)" : " (Backup)"}`,
//       target: {
//         name: responder.name,
//         phone: responder.phone,
//         email: responder.email,
//         role: responder.role,
//         organization: responder.organization,
//         skills: responder.skills,
//         matchScore: responder.matchScore,
//         responderId: responder.id,
//       },
//       message: `EMERGENCY DISPATCH: ${user.name} (${user.disabilityType}) needs help. Priority: ${user.priorityScore}/100. Address: ${user.address}. Disaster: ${disaster?.type}. Please accept or decline.`,
//       waitMinutes: 3,
//       ifNoResponse: isLast ? "escalate_to_police" : `escalate_to_responder_${i + 2}`,
//       ifDeclined: isLast ? "escalate_to_police" : `escalate_to_responder_${i + 2}`,
//       status: "pending",
//     });
//   });

//   // FINAL FALLBACK: Police (always added — triggers if all responders fail)
//   chain.push({
//     order: order++,
//     type: DECISIONS.CONTACT_POLICE,
//     label: "Alert Police — Last Resort",
//     target: {
//       name: "Local Police Department",
//       phone: "911",
//       service: "police",
//     },
//     message: `EMERGENCY: ${user.name} at ${user.address} has not received help after all contacts attempted. Immediate police assistance required.`,
//     waitMinutes: 0,
//     ifNoResponse: "911_direct",
//     ifDeclined: "911_direct",
//     status: "fallback",
//     reason: "All emergency contacts and responders failed to respond",
//     triggerCondition: "only_if_all_fail",
//   });

//   // IMMEDIATE SERVICES: Only if specifically needed (ambulance/fire)
//   specialServices.forEach(service => {
//     if (service.type === "ambulance") {
//       chain.push({
//         order: order++,
//         type: DECISIONS.CONTACT_AMBULANCE,
//         label: "Dispatch Ambulance — Medical Emergency",
//         target: {
//           name: "Emergency Medical Services",
//           phone: "911",
//           service: "ambulance",
//         },
//         message: `MEDICAL EMERGENCY: ${user.name} at ${user.address}. ${service.reason}. Immediate ambulance required.`,
//         waitMinutes: 0,
//         ifNoResponse: "911_direct",
//         status: "immediate",
//         reason: service.reason,
//         triggerCondition: "immediate",
//       });
//     }

//     if (service.type === "fire") {
//       chain.push({
//         order: order++,
//         type: DECISIONS.CONTACT_FIRE,
//         label: "Alert Fire Department",
//         target: {
//           name: "Fire Department",
//           phone: "911",
//           service: "fire",
//         },
//         message: `FIRE EMERGENCY: ${user.name} at ${user.address} needs fire department assistance.`,
//         waitMinutes: 0,
//         ifNoResponse: "911_direct",
//         status: "immediate",
//         reason: service.reason,
//         triggerCondition: "immediate",
//       });
//     }
//   });

//   return chain;
// }

// export async function POST(request) {
//   try {
//     const { rankedUsers, disaster } = await request.json();

//     if (!rankedUsers || rankedUsers.length === 0) {
//       return NextResponse.json({
//         success: true,
//         decisionMap: [],
//         message: "No users to process",
//       });
//     }

//     // Fetch ALL responders
//     const { data: responders } = await supabase
//       .from("responders")
//       .select("*");

//     const allResponders = responders || [];

//     const decisionMap = rankedUsers.map(user => {
//       const matchedResponders = matchResponderToUser(user, allResponders);
//       const specialServices = determineSpecialServices(user, disaster);
//       const decisionChain = buildDecisionChain(user, matchedResponders, disaster);

//       // Determine overall decision
//       const hasEmergencyContact = !!(user.emergencyContactName && user.emergencyContactPhone);
//       const needsImmediateAmbulance = specialServices.some(s => s.type === "ambulance");
//       const needsFireDept = specialServices.some(s => s.type === "fire");

//       let overallDecision = "";
//       let reasoning = "";

//       if (needsImmediateAmbulance) {
//         overallDecision = "AMBULANCE_REQUIRED";
//         reasoning = `Patient requires ambulance due to: ${specialServices.find(s => s.type === "ambulance")?.reason}`;
//       } else if (hasEmergencyContact) {
//         overallDecision = "CONTACT_EMERGENCY_CONTACT_FIRST";
//         reasoning = "Emergency contact will be called first. Responders on standby.";
//       } else {
//         overallDecision = "CONTACT_NEAREST_RESPONDER";
//         reasoning = "No emergency contact. Best matched responder will be contacted.";
//       }

//       return {
//         userId: user.userId,
//         userName: user.name,
//         userAddress: user.address,
//         priorityScore: user.priorityScore,
//         riskLevel: user.riskLevel,
//         disabilityType: user.disabilityType,
//         mobilityStatus: user.mobilityStatus,
//         devices: user.devices,
//         immediateNeeds: user.immediateNeeds,
//         recommendedAction: user.recommendedAction,
//         hasEmergencyContact,
//         specialServices,
//         needsAmbulance: needsImmediateAmbulance,
//         needsFire: needsFireDept,
//         // Police is always last resort — NOT a special service
//         policeIsLastResort: true,
//         decisionChain,
//         matchedResponders: matchedResponders.slice(0, 3).map(r => ({
//           name: r.name,
//           role: r.role,
//           skills: r.skills,
//           matchScore: r.matchScore,
//           organization: r.organization,
//         })),
//         overallDecision,
//         reasoning,
//         estimatedResponseTime: needsImmediateAmbulance
//           ? "Immediate — Ambulance dispatched"
//           : hasEmergencyContact
//           ? "5 min (emergency contact) → 3 min per responder if needed"
//           : "3 min per responder",
//         totalSteps: decisionChain.length,
//       };
//     });

//     const summary = {
//       totalUsers: decisionMap.length,
//       needsAmbulance: decisionMap.filter(d => d.needsAmbulance).length,
//       needsFire: decisionMap.filter(d => d.needsFire).length,
//       hasEmergencyContact: decisionMap.filter(d => d.hasEmergencyContact).length,
//       noEmergencyContact: decisionMap.filter(d => !d.hasEmergencyContact).length,
//       availableResponders: allResponders.filter(r => r.status === "free").length,
//       // No "immediateDispatch" anymore — police is last resort only
//     };

//     return NextResponse.json({
//       success: true,
//       disaster,
//       decisionMap,
//       summary,
//       decidedAt: new Date().toISOString(),
//     });

//   } catch (error) {
//     return NextResponse.json({ error: error.message }, { status: 500 });
//   }
// }

// import { NextResponse } from "next/server";
// import { createClient } from "@supabase/supabase-js";

// const supabase = createClient(
//   process.env.NEXT_PUBLIC_SUPABASE_URL,
//   process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
// );

// function matchResponders(user, responders) {
//   const devices = (user.devices || []).map(d => d.toLowerCase());

//   return responders
//     .filter(r => r.status === "free")
//     .map(responder => {
//       let score = 0;

//       const skills = (responder.skills || []).map(s =>
//         s.toLowerCase()
//       );

//       if (
//         devices.some(d =>
//           ["ventilator", "oxygen concentrator", "dialysis machine"].includes(d)
//         )
//       ) {
//         if (
//           skills.some(s =>
//             ["medical", "emt", "paramedic", "nurse"].includes(s)
//           )
//         ) {
//           score += 50;
//         }
//       }

//       if (
//         ["bedridden", "uses wheelchair", "needs assistance"].includes(
//           user.mobilityStatus?.toLowerCase()
//         )
//       ) {
//         if (
//           skills.some(s =>
//             ["evacuation", "physical rescue"].includes(s)
//           )
//         ) {
//           score += 40;
//         }
//       }

//       score += 10;

//       return {
//         ...responder,
//         matchScore: score,
//       };
//     })
//     .sort((a, b) => b.matchScore - a.matchScore);
// }

// async function getAIDecision(user, disaster) {
//   try {
//     const baseUrl =
//       process.env.NEXT_PUBLIC_BASE_URL ||
//       "http://localhost:3000";

//     const res = await fetch(`${baseUrl}/api/agent`, {
//       method: "POST",
//       headers: {
//         "Content-Type": "application/json",
//       },
//       body: JSON.stringify({
//         action: "decision",
//         user,
//         disaster,
//       }),
//     });

//     return await res.json();
//   } catch (err) {
//     console.error("AI decision error:", err);

//     return {
//       riskScore: {
//         requiresAmbulance: false,
//         requiresFireTruck: false,
//         requiresPolice: false,
//       },
//     };
//   }
// }

// function buildChain(
//   user,
//   responders,
//   aiDecision
// ) {
//   const chain = [];

//   let order = 1;

//   if (
//     user.emergencyContactName &&
//     user.emergencyContactPhone
//   ) {
//     chain.push({
//       order: order++,
//       type: "emergency_contact",
//       target: user.emergencyContactName,
//       phone: user.emergencyContactPhone,
//       waitMinutes: 5,
//     });
//   }

//   responders.slice(0, 3).forEach(r => {
//     chain.push({
//       order: order++,
//       type: "responder",
//       responderId: r.id,
//       target: r.name,
//       phone: r.phone,
//       role: r.role,
//       matchScore: r.matchScore,
//       waitMinutes: 3,
//     });
//   });

//   if (
//     aiDecision.riskScore?.requiresAmbulance
//   ) {
//     chain.push({
//       order: order++,
//       type: "ambulance",
//       target: "911",
//       waitMinutes: 0,
//     });
//   }

//   if (
//     aiDecision.riskScore?.requiresFireTruck
//   ) {
//     chain.push({
//       order: order++,
//       type: "fire_department",
//       target: "911",
//       waitMinutes: 0,
//     });
//   }

//   chain.push({
//     order: order++,
//     type: "police_fallback",
//     target: "911",
//     waitMinutes: 0,
//   });

//   return chain;
// }

// export async function POST(request) {
//   try {
//     const {
//       rankedUsers,
//       disaster,
//     } = await request.json();

//     if (
//       !rankedUsers ||
//       rankedUsers.length === 0
//     ) {
//       return NextResponse.json({
//         success: true,
//         decisionMap: [],
//       });
//     }

//     const { data: responders } =
//       await supabase
//         .from("responders")
//         .select("*");

//     const allResponders =
//       responders || [];

//     const decisionMap = [];

//     for (const user of rankedUsers) {
//       const aiDecision =
//         await getAIDecision(
//           user,
//           disaster
//         );

//       const matched =
//         matchResponders(
//           user,
//           allResponders
//         );

//       const chain =
//         buildChain(
//           user,
//           matched,
//           aiDecision
//         );

//       decisionMap.push({
//         userId: user.userId,
//         name: user.name,
//         priorityScore:
//           user.priorityScore,
//         riskLevel:
//           user.riskLevel,

//         aiAssessment:
//           aiDecision,

//         matchedResponders:
//           matched
//             .slice(0, 3)
//             .map(r => ({
//               id: r.id,
//               name: r.name,
//               role: r.role,
//               matchScore:
//                 r.matchScore,
//             })),

//         decisionChain:
//           chain,

//         estimatedResponse:
//           `${chain.length * 3} mins`,
//       });
//     }

//     return NextResponse.json({
//       success: true,
//       disaster,
//       decisionMap,

//       summary: {
//         totalUsers:
//           decisionMap.length,

//         respondersAvailable:
//           allResponders.filter(
//             r =>
//               r.status ===
//               "free"
//           ).length,
//       },

//       decidedAt:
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
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

/* =========================
   🔹 Fetch AI Decision
========================= */
async function getAIDecision(user, disaster) {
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
        action: "decision",
        user,
      }),
    });

    return await res.json();
  } catch (err) {
    console.error("AI error:", err);
    return null;
  }
}

/* =========================
   🔹 Smart Responder Matching
========================= */
function matchResponders(user, responders, aiRisk) {
  const devices = (user.devices || []).map(d => d.toLowerCase());

  return responders
    .filter(r => r.status === "free")
    .map(responder => {
      let score = 0;

      const skills = (responder.skills || []).map(s =>
        s.toLowerCase()
      );

      /* 🔥 MEDICAL MATCH */
      if (aiRisk?.requiresMedical) {
        if (
          skills.some(s =>
            ["medical", "emt", "paramedic", "nurse"].includes(s)
          )
        ) {
          score += 50;
        }
      }

      /* 🔥 DEVICE MATCH */
      if (
        devices.some(d =>
          ["ventilator", "oxygen", "dialysis"].some(x => d.includes(x))
        )
      ) {
        score += 20;
      }

      /* 🔥 MOBILITY MATCH */
      if (
        ["bedridden", "uses wheelchair", "needs assistance"].includes(
          user.mobilityStatus?.toLowerCase()
        )
      ) {
        if (
          skills.some(s =>
            ["evacuation", "physical rescue", "wheelchair"].includes(s)
          )
        ) {
          score += 40;
        }
      }

      /* 🔥 BASE */
      score += 10;

      return {
        ...responder,
        matchScore: score,
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore);
}

/* =========================
   🔹 Build Decision Chain
========================= */
function buildChain(user, responders, ai) {
  const chain = [];
  let order = 1;

  const risk = ai?.context?.risk || {};

  /* STEP 1: Emergency Contact */
  if (user.emergencyContactName && user.emergencyContactPhone) {
    chain.push({
      order: order++,
      type: "emergency_contact",
      target: user.emergencyContactName,
      phone: user.emergencyContactPhone,
      waitMinutes: 5,
      reason: "Primary trusted contact",
    });
  }

  /* STEP 2: Responders */
  responders.slice(0, 3).forEach((r, i) => {
    chain.push({
      order: order++,
      type: "responder",
      responderId: r.id,
      target: r.name,
      phone: r.phone,
      role: r.role,
      matchScore: r.matchScore,
      waitMinutes: 3,
      reason: `Matched based on skills (${r.skills?.slice(0, 2).join(", ")})`,
    });
  });

  /* STEP 3: Emergency Services (AI-driven) */
  if (risk.requiresMedical) {
    chain.push({
      order: order++,
      type: "ambulance",
      target: "911",
      waitMinutes: 0,
      reason: "AI detected medical urgency",
    });
  }

  if (risk.requiresEvacuation) {
    chain.push({
      order: order++,
      type: "fire_department",
      target: "911",
      waitMinutes: 0,
      reason: "Evacuation required",
    });
  }

  /* STEP 4: Final fallback */
  chain.push({
    order: order++,
    type: "police_fallback",
    target: "911",
    waitMinutes: 0,
    reason: "Last resort if no response",
  });

  return chain;
}

/* =========================
   🚀 MAIN HANDLER
========================= */
export async function POST(request) {
  try {
    const { rankedUsers, disaster } = await request.json();

    if (!rankedUsers || rankedUsers.length === 0) {
      return NextResponse.json({
        success: true,
        decisionMap: [],
      });
    }

    /* =========================
       Fetch Responders
    ========================= */
    const { data: responders } =
      await supabase.from("responders").select("*");

    const allResponders = responders || [];

    const decisionMap = [];

    for (const user of rankedUsers) {
      /* =========================
         AI Decision
      ========================= */
      const ai = await getAIDecision(user, disaster);

      /* =========================
         Matching
      ========================= */
      const matched = matchResponders(
        user,
        allResponders,
        ai?.context?.risk
      );

      /* =========================
         Build Chain
      ========================= */
      const chain = buildChain(user, matched, ai);

      decisionMap.push({
        userId: user.userId,
        name: user.name,
        address: user.address,

        priorityScore: user.priorityScore,
        riskLevel: user.riskLevel,

        /* 🔥 AI EXPLANATION */
        aiSummary: {
          reason: ai?.context?.risk?.reason,
          urgency: ai?.context?.notification?.urgency,
          mainAction: ai?.context?.decision?.primaryAction,
        },

        /* 🔥 MATCHED RESPONDERS */
        matchedResponders: matched
          .slice(0, 3)
          .map(r => ({
            id: r.id,
            name: r.name,
            role: r.role,
            matchScore: r.matchScore,
          })),

        /* 🔥 EXECUTION PLAN */
        decisionChain: chain,

        estimatedResponse: `${chain.length * 3} mins`,
      });
    }

    return NextResponse.json({
      success: true,
      disaster,
      decisionMap,

      summary: {
        totalUsers: decisionMap.length,
        respondersAvailable: allResponders.filter(
          r => r.status === "free"
        ).length,
      },

      decidedAt: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}
