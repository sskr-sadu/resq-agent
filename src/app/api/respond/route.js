// // import { NextResponse } from "next/server";
// // import { createClient } from "@supabase/supabase-js";
// // import { sendEmergencyEmail } from "@/lib/emailjs";

// // const supabase = createClient(
// //   process.env.NEXT_PUBLIC_SUPABASE_URL,
// //   process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
// // );

// // export async function GET(request) {
// //   const { searchParams } = new URL(request.url);
// //   const action = searchParams.get("action");
// //   const userId = searchParams.get("userId");
// //   const contactName = searchParams.get("contactName");
// //   const responderId = searchParams.get("responderId");

// //   if (!action || !userId) {
// //     return new Response(page("❌ Invalid Link", "This link is invalid or expired.", "red"), {
// //       headers: { "Content-Type": "text/html" },
// //     });
// //   }

// //   try {
// //     // Get user info for all actions
// //     const { data: userData } = await supabase
// //       .from("users")
// //       .select("*")
// //       .eq("id", userId)
// //       .single();

// //     if (!userData) {
// //       return new Response(page("❌ User Not Found", "Could not find this user.", "red"), {
// //         headers: { "Content-Type": "text/html" },
// //       });
// //     }

// //     // ── ACCEPT ──────────────────────────────────────────────────────
// //     if (action === "accept") {
// //       const helperName = contactName || "Emergency Contact";

// //       await supabase.from("users")
// //         .update({
// //           needs_help: true,
// //           help_status: `in_progress_by_${helperName.replace(/\s+/g, "_")}`,
// //         })
// //         .eq("id", userId);

// //       const { data: existing } = await supabase
// //         .from("response_queue")
// //         .select("id")
// //         .eq("user_id", userId)
// //         .maybeSingle();

// //       if (existing) {
// //         await supabase.from("response_queue")
// //           .update({ status: "in_progress" })
// //           .eq("user_id", userId);
// //       } else {
// //         await supabase.from("response_queue").insert({
// //           user_id: userId,
// //           disaster_id: "sos",
// //           priority_score: 80,
// //           status: "in_progress",
// //         });
// //       }

// //       try {
// //         await supabase.from("help_history").insert({
// //           user_id: userId,
// //           helper_name: helperName,
// //           helper_type: responderId ? "responder" : "emergency_contact",
// //           action: "accepted",
// //           timestamp: new Date().toISOString(),
// //         });
// //       } catch(e) {}

// //       return new Response(page(
// //         "✅ Help Accepted!",
// //         `Thank you ${helperName}! <strong>${userData.name}</strong> has been notified you are coming.<br><br>📍 Go to: <strong>${userData.address}</strong><br><br>Please call them if needed.`,
// //         "green",
// //         `When you are done helping, click: <a href="${request.url.replace('action=accept', 'action=done')}" style="color:#16a34a;font-weight:bold;">✔️ Mark Help as Done</a>`
// //       ), { headers: { "Content-Type": "text/html" } });
// //     }

// //     // ── DECLINE ─────────────────────────────────────────────────────
// //     if (action === "decline") {
// //       const declinerName = contactName || "Emergency Contact";

// //       // Update user status
// //       await supabase.from("users")
// //         .update({ help_status: "finding_responder", needs_help: true })
// //         .eq("id", userId);

// //       // Save decline to history
// //       try {
// //         await supabase.from("help_history").insert({
// //           user_id: userId,
// //           helper_name: declinerName,
// //           helper_type: responderId ? "responder" : "emergency_contact",
// //           action: "declined",
// //           timestamp: new Date().toISOString(),
// //         });
// //       } catch(e) {}

// //       // Find next available responders (free, near same state)
// //       const userState = userData.address?.match(/,\s*([A-Z]{2})/)?.[1] || "";

// //       let { data: responders } = await supabase
// //         .from("responders")
// //         .select("*")
// //         .eq("status", "free")
// //         .limit(5);

// //       // Filter by same state if possible
// //       if (userState && responders?.length > 0) {
// //         const sameState = responders.filter(r =>
// //           r.address?.includes(userState) || r.city?.includes(userState)
// //         );
// //         if (sameState.length > 0) responders = sameState;
// //       }

// //       // Skip the current responder if it's a responder declining
// //       if (responderId) {
// //         responders = responders?.filter(r => r.id !== responderId) || [];
// //       }

// //       const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
// //       let notifiedCount = 0;

// //       if (responders && responders.length > 0) {
// //         // Send email to top 2 responders
// //         for (const responder of responders.slice(0, 2)) {
// //           if (responder.email) {
// //             const acceptUrl = `${baseUrl}/api/respond?action=accept&userId=${userId}&contactName=${encodeURIComponent(responder.name)}&responderId=${responder.id}`;
// //             const declineUrl = `${baseUrl}/api/respond?action=decline&userId=${userId}&contactName=${encodeURIComponent(responder.name)}&responderId=${responder.id}`;
// //             const doneUrl = `${baseUrl}/api/respond?action=done&userId=${userId}&contactName=${encodeURIComponent(responder.name)}&responderId=${responder.id}`;

// //             try {
// //               // Import and use emailjs directly via fetch to emailjs API
// //               const emailBody = {
// //                 service_id: process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID,
// //                 template_id: process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID,
// //                 user_id: process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY,
// //                 template_params: {
// //                   to_email: responder.email,
// //                   contact_name: responder.name,
// //                   user_name: userData.name,
// //                   disaster_type: "Emergency SOS — Contact Declined",
// //                   user_address: userData.address,
// //                   priority_score: "HIGH",
// //                   disability_type: userData.disability_type || "Not specified",
// //                   message: `${declinerName} declined to help ${userData.name}. You are the next available responder. Please respond immediately.`,
// //                   time: new Date().toLocaleString(),
// //                   accept_url: acceptUrl,
// //                   decline_url: declineUrl,
// //                   done_url: doneUrl,
// //                 }
// //               };

// //               await fetch("https://api.emailjs.com/api/v1.0/email/send", {
// //                 method: "POST",
// //                 headers: { "Content-Type": "application/json" },
// //                 body: JSON.stringify(emailBody),
// //               });

// //               notifiedCount++;
// //             } catch(e) {
// //               console.error("Email to responder failed:", e);
// //             }
// //           }

// //           // Also update queue with this responder
// //           await supabase.from("response_queue")
// //             .update({ status: "pending", assigned_responder_id: responder.id })
// //             .eq("user_id", userId)
// //             .maybeSingle();
// //         }
// //       }

// //       return new Response(page(
// //         "📋 Response Recorded",
// //         `Thank you for letting us know, ${declinerName}.<br><br>${notifiedCount > 0
// //           ? `✅ We have automatically notified <strong>${notifiedCount} responder(s)</strong> in the area who will receive an Accept/Decline email.`
// //           : "⚠️ We are searching for available responders in your area."}`,
// //         "orange",
// //         "You can close this page."
// //       ), { headers: { "Content-Type": "text/html" } });
// //     }

// //     // ── DONE ────────────────────────────────────────────────────────
// //     if (action === "done") {
// //       const helperName = contactName || "Helper";

// //       await supabase.from("users")
// //         .update({ needs_help: false, help_status: "helped" })
// //         .eq("id", userId);

// //       await supabase.from("response_queue")
// //         .update({ status: "completed" })
// //         .eq("user_id", userId);

// //       if (responderId) {
// //         await supabase.from("responders")
// //           .update({ status: "free" })
// //           .eq("id", responderId);
// //       }

// //       try {
// //         await supabase.from("help_history").insert({
// //           user_id: userId,
// //           helper_name: helperName,
// //           helper_type: responderId ? "responder" : "emergency_contact",
// //           action: "completed",
// //           timestamp: new Date().toISOString(),
// //         });
// //       } catch(e) {}

// //       // Reset to idle after 15 seconds
// //       setTimeout(async () => {
// //         try {
// //           await supabase.from("users")
// //             .update({ needs_help: false, help_status: "none" })
// //             .eq("id", userId);
// //         } catch(e) {}
// //       }, 15000);

// //       return new Response(page(
// //         "✅ Help Completed!",
// //         `Thank you <strong>${helperName}</strong>! You helped <strong>${userData.name}</strong> today. You are a hero! 🦸<br><br>The user's dashboard has been updated to show help was provided.`,
// //         "green",
// //         "You can close this page."
// //       ), { headers: { "Content-Type": "text/html" } });
// //     }

// //   } catch (err) {
// //     console.error("Respond error:", err);
// //     return new Response(page("❌ Error", err.message, "red"), {
// //       headers: { "Content-Type": "text/html" },
// //     });
// //   }

// //   return new Response(page("❌ Unknown", "Unknown action.", "red"), {
// //     headers: { "Content-Type": "text/html" },
// //   });
// // }

// // function page(title, message, color, note = "") {
// //   const c = {
// //     green: { bg: "#f0fdf4", border: "#86efac", text: "#166534", icon: "✅" },
// //     orange: { bg: "#fff7ed", border: "#fdba74", text: "#9a3412", icon: "📋" },
// //     red: { bg: "#fef2f2", border: "#fca5a5", text: "#991b1b", icon: "❌" },
// //   }[color] || { bg: "#f0fdf4", border: "#86efac", text: "#166534", icon: "✅" };

// //   return `<!DOCTYPE html>
// // <html lang="en">
// // <head>
// //   <meta charset="UTF-8">
// //   <meta name="viewport" content="width=device-width, initial-scale=1.0">
// //   <title>ResQ Agent</title>
// //   <style>
// //     * { margin: 0; padding: 0; box-sizing: border-box; }
// //     body {
// //       font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
// //       background: linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%);
// //       min-height: 100vh;
// //       display: flex;
// //       align-items: center;
// //       justify-content: center;
// //       padding: 20px;
// //     }
// //     .card {
// //       background: white;
// //       border-radius: 24px;
// //       padding: 48px 40px;
// //       max-width: 460px;
// //       width: 100%;
// //       text-align: center;
// //       box-shadow: 0 25px 60px rgba(0,0,0,0.3);
// //     }
// //     .icon { font-size: 56px; margin-bottom: 16px; }
// //     .title { font-size: 26px; font-weight: 800; color: #1e293b; margin-bottom: 14px; }
// //     .message { font-size: 15px; color: #475569; line-height: 1.8; margin-bottom: 24px; }
// //     .status-box {
// //       background: ${c.bg};
// //       border: 2px solid ${c.border};
// //       color: ${c.text};
// //       padding: 14px 20px;
// //       border-radius: 16px;
// //       font-size: 14px;
// //       font-weight: 600;
// //       margin-bottom: 16px;
// //     }
// //     .note {
// //       font-size: 13px;
// //       color: #64748b;
// //       margin-top: 16px;
// //       padding: 12px;
// //       background: #f8fafc;
// //       border-radius: 12px;
// //       line-height: 1.6;
// //     }
// //     .brand {
// //       margin-top: 28px;
// //       font-size: 12px;
// //       color: #94a3b8;
// //       font-weight: 600;
// //       letter-spacing: 1px;
// //     }
// //   </style>
// // </head>
// // <body>
// //   <div class="card">
// //     <div class="icon">${c.icon}</div>
// //     <div class="title">${title}</div>
// //     <div class="message">${message}</div>
// //     <div class="status-box">${title}</div>
// //     ${note ? `<div class="note">${note}</div>` : ""}
// //     <div class="brand">🛡️ ResQ Agent AI Emergency System</div>
// //   </div>
// // </body>
// // </html>`;
// // }

// import { NextResponse } from "next/server";

// const BASE_URL =
//   process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

// export async function POST(request) {
//   try {
//     const { action = "demo", user, singleUser } =
//       await request.json();

//     if (!user && !singleUser) {
//       return NextResponse.json(
//         { error: "User data required" },
//         { status: 400 }
//       );
//     }

//     const activeUser = singleUser || user;

//     // ==========================================
//     // STEP 1: DISASTER MONITOR
//     // ==========================================
//     const monitorRes = await fetch(
//       `${BASE_URL}/api/monitor?action=${action}`,
//       {
//         method: "GET",
//         cache: "no-store",
//       }
//     );

//     const monitorData = await monitorRes.json();

//     if (!monitorData.success) {
//       throw new Error("Monitor failed");
//     }

//     const disaster =
//       monitorData.alert ||
//       monitorData.disaster ||
//       monitorData;

//     // ==========================================
//     // STEP 2: RISK RANKING
//     // ==========================================
//     const rankingRes = await fetch(
//       `${BASE_URL}/api/ranking`,
//       {
//         method: "POST",
//         headers: {
//           "Content-Type": "application/json",
//         },
//         body: JSON.stringify({
//           disaster,
//           singleUser: activeUser,
//         }),
//       }
//     );

//     const rankingData = await rankingRes.json();

//     if (!rankingData.success) {
//       throw new Error("Ranking failed");
//     }

//     const rankedUsers =
//       rankingData.rankedUsers || [];

//     // ==========================================
//     // STEP 3: DECISION ENGINE
//     // ==========================================
//     const decisionRes = await fetch(
//       `${BASE_URL}/api/decision`,
//       {
//         method: "POST",
//         headers: {
//           "Content-Type": "application/json",
//         },
//         body: JSON.stringify({
//           rankedUsers,
//           disaster,
//         }),
//       }
//     );

//     const decisionData =
//       await decisionRes.json();

//     if (!decisionData.success) {
//       throw new Error("Decision failed");
//     }

//     // ==========================================
//     // STEP 4: AI NOTIFICATION
//     // ==========================================
//     const notificationRes = await fetch(
//       `${BASE_URL}/api/notification`,
//       {
//         method: "POST",
//         headers: {
//           "Content-Type": "application/json",
//         },
//         body: JSON.stringify({
//           action,
//           user: activeUser,
//         }),
//       }
//     );

//     const notificationData =
//       await notificationRes.json();

//     if (!notificationData.success) {
//       throw new Error(
//         "Notification failed"
//       );
//     }

//     // ==========================================
//     // FINAL AI RESPONSE
//     // ==========================================
//     return NextResponse.json({
//       success: true,

//       platform: "ResQ Agent AI",

//       workflow: {
//         disasterDetected: true,
//         usersRanked: true,
//         respondersMatched: true,
//         alertsGenerated: true,
//       },

//       disaster,

//       ranking: rankingData,

//       decision: decisionData,

//       intelligence: notificationData,

//       summary: {
//         disasterType:
//           disaster.type ||
//           disaster.activeDisasters?.[0]
//             ?.type,

//         severity:
//           disaster.severity ||
//           disaster.activeDisasters?.[0]
//             ?.severity,

//         topPriorityUser:
//           rankedUsers[0] || null,

//         totalUsers:
//           rankedUsers.length,

//         timestamp:
//           new Date().toISOString(),
//       },
//     });
//   } catch (error) {
//     console.error(
//       "Agent orchestration error:",
//       error
//     );

//     return NextResponse.json(
//       {
//         success: false,
//         error: error.message,
//       },
//       { status: 500 }
//     );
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

// export async function GET(
//   request
// ) {
//   const {
//     searchParams,
//   } =
//     new URL(
//       request.url
//     );

//   const action =
//     searchParams.get(
//       "action"
//     );

//   const userId =
//     searchParams.get(
//       "userId"
//     );

//   if (
//     !action ||
//     !userId
//   ) {
//     return Response.json({
//       error:
//         "Invalid request",
//     });
//   }

//   if (
//     action ===
//     "accept"
//   ) {
//     await supabase
//       .from("users")
//       .update({
//         help_status:
//           "in_progress",
//       })
//       .eq(
//         "id",
//         userId
//       );

//     return Response.json({
//       success: true,
//       message:
//         "Help accepted",
//     });
//   }

//   if (
//     action ===
//     "decline"
//   ) {
//     await supabase
//       .from("users")
//       .update({
//         help_status:
//           "searching_next_helper",
//       })
//       .eq(
//         "id",
//         userId
//       );

//     return Response.json({
//       success: true,
//       message:
//         "Searching next responder",
//     });
//   }

//   return Response.json({
//     success: false,
//   });
// }
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const BASE_URL =
  process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

/* =========================
   🔹 Notify Next Responder
========================= */
async function notifyNext(userId) {
  try {
    const { data: queue } = await supabase
      .from("response_queue")
      .select("*")
      .eq("user_id", userId)
      .single();

    if (!queue) return;

    const { data: responders } = await supabase
      .from("responders")
      .select("*")
      .eq("status", "free");

    if (!responders || responders.length === 0) return;

    const next = responders[0];

    const acceptUrl = `${BASE_URL}/api/respond?action=accept&userId=${userId}&responderId=${next.id}`;
    const declineUrl = `${BASE_URL}/api/respond?action=decline&userId=${userId}&responderId=${next.id}`;

    console.log("Next responder notified:", next.name);

    // (Here you can plug EmailJS later)

    await supabase
      .from("response_queue")
      .update({
        assigned_responder_id: next.id,
        status: "pending",
      })
      .eq("user_id", userId);

  } catch (err) {
    console.error("Next responder error:", err);
  }
}

/* =========================
   🚀 MAIN
========================= */
export async function GET(request) {
  const { searchParams } = new URL(request.url);

  const action = searchParams.get("action");
  const userId = searchParams.get("userId");
  const responderId = searchParams.get("responderId");

  if (!action || !userId) {
    return NextResponse.json({
      error: "Invalid request",
    });
  }

  try {
    /* =========================
       ACCEPT
    ========================= */
    if (action === "accept") {
      if (responderId) {
        await supabase
          .from("responders")
          .update({ status: "busy" })
          .eq("id", responderId);
      }

      await supabase
        .from("users")
        .update({ help_status: "in_progress" })
        .eq("id", userId);

      await supabase
        .from("response_queue")
        .update({
          status: "in_progress",
          assigned_responder_id: responderId || null,
        })
        .eq("user_id", userId);

      return NextResponse.json({
        success: true,
        message: "Help accepted",
      });
    }

    /* =========================
       DECLINE
    ========================= */
    if (action === "decline") {
      await supabase
        .from("users")
        .update({
          help_status: "searching_next_helper",
        })
        .eq("id", userId);

      await notifyNext(userId);

      return NextResponse.json({
        success: true,
        message: "Trying next responder",
      });
    }

    return NextResponse.json({
      success: false,
    });

  } catch (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}