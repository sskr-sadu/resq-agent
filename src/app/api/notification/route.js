// import { NextResponse } from "next/server";
// import { createClient } from "@supabase/supabase-js";
// import twilio from "twilio";

// const supabase = createClient(
//   process.env.NEXT_PUBLIC_SUPABASE_URL,
//   process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
// );

// const twilioClient = twilio(
//   process.env.TWILIO_ACCOUNT_SID,
//   process.env.TWILIO_AUTH_TOKEN
// );

// const TWILIO_PHONE = process.env.TWILIO_PHONE_NUMBER;

// async function sendSMS(to, message) {
//   try {
//     if (!to || to === TWILIO_PHONE) return { success: false, error: "Invalid number" };
//     const msg = await twilioClient.messages.create({
//       body: message,
//       from: TWILIO_PHONE,
//       to: to,
//     });
//     return { success: true, sid: msg.sid };
//   } catch (err) {
//     console.error("SMS error:", err.message);
//     return { success: false, error: err.message };
//   }
// }

// async function makeCall(to, message) {
//   try {
//     if (!to || to === TWILIO_PHONE) return { success: false, error: "Invalid number" };
//     const call = await twilioClient.calls.create({
//       twiml: `<Response><Say voice="alice" rate="slow">${message}</Say><Pause length="1"/></Response>`,
//       from: TWILIO_PHONE,
//       to: to,
//     });
//     return { success: true, sid: call.sid };
//   } catch (err) {
//     console.error("Call error:", err.message);
//     return { success: false, error: err.message };
//   }
// }

// async function addToQueue(userId, disasterId, priorityScore) {
//   const { data: existing } = await supabase
//     .from("response_queue")
//     .select("id")
//     .eq("user_id", userId)
//     .in("status", ["pending", "in_progress"])
//     .maybeSingle();

//   if (!existing) {
//     await supabase.from("response_queue").insert({
//       user_id: userId,
//       disaster_id: disasterId,
//       priority_score: priorityScore,
//       status: "pending",
//     });
//   }
// }

// export async function POST(request) {
//   try {
//     const body = await request.json();
//     const { action, decisionMap, disaster, responderId, userId, responders, userData } = body;

//     // ─── Handle responder accepting help ───────────────────────────────
//     if (action === "accept") {
//       await supabase.from("responders")
//         .update({ status: "busy" })
//         .eq("id", responderId);

//       await supabase.from("response_queue")
//         .update({ status: "in_progress", assigned_responder_id: responderId })
//         .eq("user_id", userId);

//       await supabase.from("users")
//         .update({ needs_help: true, help_status: "in_progress" })
//         .eq("id", userId);

//       return NextResponse.json({ success: true, message: "Responder marked as busy" });
//     }

//     // ─── Handle help completion ────────────────────────────────────────
//     if (action === "complete") {
//       await supabase.from("responders")
//         .update({ status: "free" })
//         .eq("id", responderId);

//       await supabase.from("response_queue")
//         .update({ status: "completed" })
//         .eq("user_id", userId);

//       await supabase.from("users")
//         .update({ needs_help: false, help_status: "helped" })
//         .eq("id", userId);

//       return NextResponse.json({ success: true, message: "Help completed" });
//     }

//     // ─── Handle notify responders after EC declined ───────────────────
//     if (action === "notify_responders") {
//       if (responders && responders.length > 0) {
//         for (const responder of responders) {
//           if (responder.phone) {
//             const msg = `🚑 URGENT DISPATCH from ResQ Agent: ${userData?.name || "A person"} needs help at ${userData?.address || "their location"}. Their emergency contact declined. Please respond immediately and check your ResQ dashboard.`;
//             await sendSMS(responder.phone, msg);
//           }
//         }
//       }
//       return NextResponse.json({ success: true, message: "Responders notified" });
//     }

//     // ─── Main notification chain ──────────────────────────────────────
//     if (action === "notify" && decisionMap) {
//       const results = [];

//       for (const decision of decisionMap) {
//         const userResult = {
//           userId: decision.userId,
//           userName: decision.userName,
//           notifications: [],
//           status: "pending",
//         };

//         // Add to queue and mark needs help
//         await addToQueue(decision.userId, disaster?.id || "demo", decision.priorityScore);
//         await supabase.from("users")
//           .update({ needs_help: true, help_status: "pending" })
//           .eq("id", decision.userId);

//         for (const step of decision.decisionChain) {

//           // Skip police fallback — only triggered manually
//           if (step.status === "fallback") {
//             userResult.notifications.push({
//               type: "police",
//               target: "Police (Last Resort)",
//               status: "on_standby",
//               message: "Will only be triggered if all contacts fail",
//             });
//             continue;
//           }

//           // ── Emergency Contact ──────────────────────────────────────
//           if (step.type === "contact_emergency") {
//             const phone = step.target?.phone;
//             if (!phone) continue;

//             const smsMsg = `🚨 EMERGENCY ALERT from ResQ Agent\n\n${step.target.name}, you are the emergency contact for ${decision.userName}.\n\nDisaster: ${disaster?.type || "Emergency"}\nLocation: ${decision.userAddress}\nPriority: ${decision.priorityScore}/100\n\nPlease respond immediately. An email has been sent to you with Accept/Decline options.`;

//             const callMsg = `This is ResQ Agent emergency alert. You are the emergency contact for ${decision.userName} who needs immediate help at ${decision.userAddress}. Please check your email to accept or decline this request.`;

//             const smsResult = await sendSMS(phone, smsMsg);
//             const callResult = await makeCall(phone, callMsg);

//             userResult.notifications.push({
//               type: "emergency_contact",
//               target: step.target.name,
//               phone,
//               sms: smsResult,
//               call: callResult,
//               status: "notified",
//               message: "Emergency contact notified via SMS, call and email.",
//             });

//             await new Promise(r => setTimeout(r, 1500));
//           }

//           // ── Responder ─────────────────────────────────────────────
//           if (step.type === "contact_responder") {
//             const phone = step.target?.phone;
//             if (!phone) continue;

//             const smsMsg = `🚑 DISPATCH ALERT from ResQ Agent\n\nYou are needed as emergency responder!\n\nUser: ${decision.userName}\nDisability: ${decision.disabilityType}\nPriority: ${decision.priorityScore}/100\nLocation: ${decision.userAddress}\nDisaster: ${disaster?.type}\nMatched skills: ${step.target?.skills?.slice(0, 3).join(", ")}\n\nPlease check your ResQ dashboard to accept or decline.`;

//             const callMsg = `ResQ Agent emergency dispatch. ${decision.userName} with ${decision.disabilityType} needs your help at ${decision.userAddress}. Please check your ResQ dashboard to accept or decline this request.`;

//             const smsResult = await sendSMS(phone, smsMsg);
//             const callResult = await makeCall(phone, callMsg);

//             userResult.notifications.push({
//               type: "responder",
//               target: step.target.name,
//               phone,
//               role: step.target.role,
//               matchScore: step.target.matchScore,
//               sms: smsResult,
//               call: callResult,
//               status: "notified",
//               message: `Responder ${step.label} notified.`,
//             });

//             await new Promise(r => setTimeout(r, 1000));
//           }

//           // ── Ambulance ─────────────────────────────────────────────
//           if (step.type === "contact_ambulance") {
//             const alertMsg = `🚑 MEDICAL EMERGENCY: ${decision.userName} at ${decision.userAddress} requires immediate ambulance. Reason: ${step.reason}. Disability: ${decision.disabilityType}.`;
//             console.log("AMBULANCE ALERT:", alertMsg);

//             userResult.notifications.push({
//               type: "ambulance",
//               target: "Emergency Medical Services (911)",
//               status: "alerted",
//               reason: step.reason,
//               message: "Ambulance dispatch triggered — call 911",
//             });
//           }

//           // ── Fire ──────────────────────────────────────────────────
//           if (step.type === "contact_fire") {
//             userResult.notifications.push({
//               type: "fire",
//               target: "Fire Department (911)",
//               status: "alerted",
//               reason: step.reason,
//               message: "Fire department alert triggered",
//             });
//           }
//         }

//         userResult.status = "notified";
//         results.push(userResult);
//       }

//       return NextResponse.json({
//         success: true,
//         results,
//         totalNotified: results.length,
//         notifiedAt: new Date().toISOString(),
//       });
//     }

//     return NextResponse.json({ error: "Invalid action" }, { status: 400 });

//   } catch (error) {
//     console.error("Notification error:", error);
//     return NextResponse.json({ error: error.message }, { status: 500 });
//   }
// }

// import { NextResponse } from "next/server";

// export async function POST(
//   request
// ) {
//   try {
//     const {
//       decisionMap,
//     } =
//       await request.json();

//     const baseUrl =
//       process.env
//         .NEXT_PUBLIC_BASE_URL ||
//       "http://localhost:3000";

//     const notifications =
//       [];

//     for (const user of decisionMap) {
//       const primary =
//         user
//           .decisionChain?.[0];

//       if (!primary)
//         continue;

//       const acceptUrl =
//         `${baseUrl}/api/respond?action=accept&userId=${user.userId}`;

//       const declineUrl =
//         `${baseUrl}/api/respond?action=decline&userId=${user.userId}`;

//       notifications.push({
//         userId:
//           user.userId,

//         sentTo:
//           primary.target,

//         channel:
//           "email",

//         acceptUrl,

//         declineUrl,

//         status:
//           "sent",
//       });
//     }

//     return NextResponse.json({
//       success: true,

//       notifications,

//       sent:
//         notifications
//           .length,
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
   🔹 Generate AI Message
========================= */
async function generateAIMessage(user) {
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
        action: "notify",
        user,
      }),
    });

    return await res.json();
  } catch {
    return null;
  }
}

/* =========================
   🚀 MAIN HANDLER
========================= */
export async function POST(request) {
  try {
    const { decisionMap } = await request.json();

    const baseUrl =
      process.env.NEXT_PUBLIC_BASE_URL ||
      "http://localhost:3000";

    const notifications = [];

    for (const user of decisionMap) {
      const primary = user.decisionChain?.[0];
      if (!primary) continue;

      /* =========================
         AI MESSAGE
      ========================= */
      const ai = await generateAIMessage(user);

      const urgency =
        user.priorityScore > 80
          ? "CRITICAL"
          : user.priorityScore > 60
          ? "HIGH"
          : "MEDIUM";

      /* =========================
         LINKS
      ========================= */
      const acceptUrl =
        `${baseUrl}/api/respond?action=accept&userId=${user.userId}`;

      const declineUrl =
        `${baseUrl}/api/respond?action=decline&userId=${user.userId}`;

      /* =========================
         MESSAGE PAYLOAD
      ========================= */
      const message = {
        userId: user.userId,
        to: primary.target,

        channel: "email",

        urgency,

        subject: `🚨 ${urgency} Emergency Assignment`,

        body: {
          userName: user.name,
          location: user.address,
          priorityScore: user.priorityScore,

          aiReason:
            ai?.context?.risk?.reason ||
            "User requires urgent assistance",

          instructions:
            ai?.context?.actions?.userMessage ||
            "Proceed immediately",

          responderNote:
            ai?.context?.actions?.responderNote ||
            "Assist based on user condition",
        },

        acceptUrl,
        declineUrl,

        status: "sent",
      };

      notifications.push(message);
    }

    return NextResponse.json({
      success: true,
      notifications,
      sent: notifications.length,
      generatedAt: new Date().toISOString(),
    });

  } catch (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}