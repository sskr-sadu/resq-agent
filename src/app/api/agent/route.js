// import { NextResponse } from "next/server";

// const CLAUDE_API = "https://api.anthropic.com/v1/messages";
// const MODEL = "claude-sonnet-4-20250514";

// // Call Claude API
// async function callClaude(systemPrompt, userMessage, tools = []) {
//   const body = {
//     model: MODEL,
//     max_tokens: 1000,
//     system: systemPrompt,
//     messages: [{ role: "user", content: userMessage }],
//   };
//   if (tools.length > 0) body.tools = tools;

//   const res = await fetch(CLAUDE_API, {
//     method: "POST",
//     headers: {
//       "Content-Type": "application/json",
//       "x-api-key": process.env.ANTHROPIC_API_KEY,
//       "anthropic-version": "2023-06-01",
//     },
//     body: JSON.stringify(body),
//   });

//   const data = await res.json();
//   const text = data.content?.find(c => c.type === "text")?.text || "";
//   try {
//     return JSON.parse(text.replace(/```json|```/g, "").trim());
//   } catch {
//     return { raw: text };
//   }
// }

// // Agent 1: Disaster Monitor Agent
// async function disasterMonitorAgent(location) {
//   return callClaude(
//     `You are a disaster monitoring agent. Given a location, assess current disaster risks. 
//      Return ONLY valid JSON with this structure:
//      {
//        "activeDisasters": [
//          {
//            "type": "Hurricane/Flood/Earthquake/Fire/Tornado",
//            "severity": "low/medium/high/critical",
//            "eta": "time until impact or 'ongoing'",
//            "description": "brief description",
//            "affectedAreas": ["area1", "area2"]
//          }
//        ],
//        "powerOutageRisk": "low/medium/high",
//        "evacuationRequired": true/false,
//        "disasterScore": 0-100
//      }`,
//     `Assess disaster risks for location: ${location}. 
//      Simulate realistic current disaster conditions for this area.`
//   );
// }

// // Agent 2: Risk Scoring Agent
// async function riskScoringAgent(user, disaster) {
//   return callClaude(
//     `You are a risk scoring agent for emergency response. 
//      Calculate priority scores for individuals with disabilities during disasters.
//      Return ONLY valid JSON:
//      {
//        "priorityScore": 0-100,
//        "riskLevel": "low/medium/high/critical",
//        "riskFactors": ["factor1", "factor2"],
//        "immediateThreats": ["threat1", "threat2"],
//        "timeToAct": "immediate/30min/1hour/2hours",
//        "requiresEvacuation": true/false,
//        "requiresAmbulance": false,
//        "requiresFireTruck": false,
//        "requiresPolice": false,
//        "specialEquipmentNeeded": ["item1"]
//      }`,
//     `User profile:
//      - Name: ${user.name}
//      - Disability: ${user.disability_type}
//      - Mobility: ${user.mobility_status}
//      - Medical Devices: ${user.devices?.join(", ")}
//      - Needs Refrigeration: ${user.needs_refrigeration}
//      - Address: ${user.address}
     
//      Active Disaster: ${JSON.stringify(disaster)}`
//   );
// }

// // Agent 3: Action Planning Agent
// async function actionPlanningAgent(user, disaster, riskScore) {
//   return callClaude(
//     `You are an action planning agent for emergency response.
//      Create a personalized, accessible action plan.
//      Return ONLY valid JSON:
//      {
//        "immediateActions": [
//          {"step": 1, "action": "text", "priority": "critical/high/medium", "timeframe": "now/5min/30min"}
//        ],
//        "shelterRecommendation": {
//          "name": "shelter name",
//          "distance": "X miles",
//          "accessible": true,
//          "hasPower": true,
//          "address": "address"
//        },
//        "resourcesNeeded": ["resource1"],
//        "estimatedSafetyTime": "time in minutes",
//        "voiceAlert": "Short spoken alert message for the user",
//        "smsAlert": "Short SMS message"
//      }`,
//     `Create action plan for:
//      Name: ${user.name}
//      Disability: ${user.disability_type}
//      Devices: ${user.devices?.join(", ")}
//      Mobility: ${user.mobility_status}
//      Communication Preference: ${user.communication_pref}
//      Address: ${user.address}
     
//      Disaster: ${JSON.stringify(disaster)}
//      Risk Score: ${JSON.stringify(riskScore)}`
//   );
// }

// // Agent 4: Alert & Notification Agent
// async function alertNotificationAgent(user, riskScore, actionPlan, disaster) {
//   return callClaude(
//     `You are an alert and notification agent.
//      Determine who needs to be notified and what messages to send.
//      Return ONLY valid JSON:
//      {
//        "notifyUser": true,
//        "notifyCaregiver": true,
//        "notifyResponders": true,
//        "notifyPolice": false,
//        "notifyAmbulance": false,
//        "notifyFireTruck": false,
//        "userMessage": "Accessible message for user",
//        "caregiverMessage": "Message for caregiver",
//        "responderMessage": "Message for emergency responder",
//        "servicesMessage": "Message for emergency services",
//        "alertPriority": "low/medium/high/critical",
//        "escalationTimer": 10,
//        "rescueTeamType": "standard/medical/search-and-rescue/hazmat"
//      }`,
//     `Determine notifications for:
//      User: ${user.name} (${user.disability_type})
//      Emergency Contact: ${user.emergency_contact_name}
//      Risk Level: ${riskScore.riskLevel}
//      Priority Score: ${riskScore.priorityScore}
//      Requires Ambulance: ${riskScore.requiresAmbulance}
//      Requires Police: ${riskScore.requiresPolice}
//      Action Plan: ${JSON.stringify(actionPlan)}
//      Disaster: ${JSON.stringify(disaster)}`
//   );
// }

// // Agent 5: Escalation Agent
// async function escalationAgent(user, riskScore, notifications, minutesElapsed) {
//   return callClaude(
//     `You are an escalation agent. Determine if emergency response needs escalation.
//      Return ONLY valid JSON:
//      {
//        "shouldEscalate": true/false,
//        "escalationLevel": 1-5,
//        "escalationReason": "reason",
//        "escalationActions": ["action1", "action2"],
//        "dispatchImmediately": true/false,
//        "escalationMessage": "message"
//      }`,
//     `User: ${user.name}
//      Risk Level: ${riskScore.riskLevel}
//      Priority Score: ${riskScore.priorityScore}
//      Minutes since alert: ${minutesElapsed}
//      Response received: false
//      Notifications sent: ${JSON.stringify(notifications)}`
//   );
// }

// // Main POST handler - orchestrates all agents
// export async function POST(request) {
//   try {
//     const { action, user, minutesElapsed = 0 } = await request.json();

//     if (action === "monitor") {
//       // Run all agents in sequence
//       const disaster = await disasterMonitorAgent(user.address);
//       const riskScore = await riskScoringAgent(user, disaster.activeDisasters?.[0] || {});
//       const actionPlan = await actionPlanningAgent(user, disaster.activeDisasters?.[0] || {}, riskScore);
//       const notifications = await alertNotificationAgent(user, riskScore, actionPlan, disaster.activeDisasters?.[0] || {});
//       const escalation = await escalationAgent(user, riskScore, notifications, minutesElapsed);

//       return NextResponse.json({
//         success: true,
//         disaster,
//         riskScore,
//         actionPlan,
//         notifications,
//         escalation,
//       });
//     }

//     if (action === "sos") {
//       const disaster = { activeDisasters: [{ type: "User Emergency SOS", severity: "critical" }] };
//       const riskScore = await riskScoringAgent(user, disaster.activeDisasters[0]);
//       const actionPlan = await actionPlanningAgent(user, disaster.activeDisasters[0], riskScore);
//       const notifications = await alertNotificationAgent(user, riskScore, actionPlan, disaster.activeDisasters[0]);
//       const escalation = await escalationAgent(user, riskScore, notifications, 0);

//       return NextResponse.json({
//         success: true,
//         disaster,
//         riskScore,
//         actionPlan,
//         notifications,
//         escalation,
//       });
//     }

//     return NextResponse.json({ error: "Invalid action" }, { status: 400 });
//   } catch (error) {
//     return NextResponse.json({ error: error.message }, { status: 500 });
//   }
// }

import { NextResponse } from "next/server";

const CLAUDE_API = "https://api.anthropic.com/v1/messages";
const MODEL = "claude-sonnet-4-20250514";

/* =========================
   🔹 Claude Helper
========================= */
async function callClaude(systemPrompt, userMessage) {
  const res = await fetch(CLAUDE_API, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 800,
      system: systemPrompt,
      messages: [{ role: "user", content: userMessage }],
    }),
  });

  const data = await res.json();
  const text = data.content?.find(c => c.type === "text")?.text || "";

  try {
    return JSON.parse(text.replace(/```json|```/g, "").trim());
  } catch {
    return { raw: text };
  }
}

/* =========================
   🤖 Agent 1: Disaster Analyzer
========================= */
async function disasterAgent(location) {
  return callClaude(
    `You are a disaster analysis AI.
     Analyze risk realistically for a given location.
     Return ONLY JSON:
     {
       "type": "string",
       "severity": "low/medium/high/critical",
       "description": "short explanation",
       "impactFactors": ["factor1", "factor2"],
       "urgencyScore": 0-100
     }`,
    `Location: ${location}
     Consider realistic disasters (tornado, flood, outage etc).
     Respond based on likely risk.`
  );
}

/* =========================
   🤖 Agent 2: Risk Intelligence
========================= */
async function riskAgent(user, disaster) {
  return callClaude(
    `You are an emergency risk AI.
     Evaluate how dangerous this situation is for the user.
     Return ONLY JSON:
     {
       "priorityScore": 0-100,
       "riskLevel": "low/medium/high/critical",
       "reason": "why this user is at risk",
       "keyRisks": ["risk1","risk2"],
       "requiresMedical": true/false,
       "requiresEvacuation": true/false
     }`,
    `User:
     disability: ${user.disability_type}
     mobility: ${user.mobility_status}
     devices: ${user.devices}
     refrigeration: ${user.needs_refrigeration}

     Disaster:
     ${JSON.stringify(disaster)}`
  );
}

/* =========================
   🤖 Agent 3: Action Planner
========================= */
async function actionAgent(user, disaster, risk) {
  return callClaude(
    `You are an emergency planning AI.
     Create simple, actionable steps.
     Return ONLY JSON:
     {
       "steps": ["step1","step2"],
       "userMessage": "simple instruction",
       "responderNote": "technical instruction"
     }`,
    `User: ${user.name}
     Mobility: ${user.mobility_status}
     Devices: ${user.devices}

     Risk: ${risk.priorityScore}
     Disaster: ${JSON.stringify(disaster)}`
  );
}

/* =========================
   🤖 Agent 4: Notification Intelligence
========================= */
async function notificationAgent(user, risk) {
  return callClaude(
    `You are an emergency communication AI.
     Create clear and urgent messages.
     Return ONLY JSON:
     {
       "userMessage": "short message",
       "responderMessage": "instruction",
       "urgency": "LOW/MEDIUM/HIGH/CRITICAL"
     }`,
    `User: ${user.name}
     Risk Score: ${risk.priorityScore}
     Risk Reason: ${risk.reason}`
  );
}

/* =========================
   🤖 Agent 5: Decision Logic
========================= */
async function decisionAgent(user, risk) {
  return callClaude(
    `You are a decision AI for emergency response.
     Decide what action path to take.
     Return ONLY JSON:
     {
       "primaryAction": "contact_emergency_contact/contact_responder/immediate_services",
       "explanation": "why this path",
       "confidence": 0-100
     }`,
    `User:
     hasEmergencyContact: ${!!user.emergency_contact_phone}
     riskScore: ${risk.priorityScore}
     requiresMedical: ${risk.requiresMedical}`
  );
}

/* =========================
   🚀 MAIN HANDLER
========================= */
export async function POST(request) {
  try {
    const { action, user } = await request.json();

    if (!user) {
      return NextResponse.json({ error: "User required" }, { status: 400 });
    }

    /* =========================
       SHARED CONTEXT
    ========================= */
    const context = { user };

    /* =========================
       1. DISASTER
    ========================= */
    const disaster = await disasterAgent(user.address || "unknown");
    context.disaster = disaster;

    /* =========================
       2. RISK
    ========================= */
    const risk = await riskAgent(user, disaster);
    context.risk = risk;

    /* =========================
       3. ACTION PLAN
    ========================= */
    const actions = await actionAgent(user, disaster, risk);
    context.actions = actions;

    /* =========================
       4. NOTIFICATIONS
    ========================= */
    const notification = await notificationAgent(user, risk);
    context.notification = notification;

    /* =========================
       5. DECISION
    ========================= */
    const decision = await decisionAgent(user, risk);
    context.decision = decision;

    /* =========================
       FINAL RESPONSE
    ========================= */
    return NextResponse.json({
      success: true,
      context,
      summary: {
        priorityScore: risk.priorityScore,
        riskLevel: risk.riskLevel,
        urgency: notification.urgency,
        mainAction: decision.primaryAction,
      },
    });

  } catch (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}