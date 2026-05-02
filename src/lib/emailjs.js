import emailjs from "@emailjs/browser";

/* =========================
   🔹 CONFIG
========================= */
const SERVICE_ID =
  process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID;

const TEMPLATE_ID =
  process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID;

const PUBLIC_KEY =
  process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY;

/* =========================
   🔹 BASE URL
========================= */
const getBaseUrl = () => {
  if (typeof window !== "undefined") {
    return window.location.origin;
  }
  return (
    process.env.NEXT_PUBLIC_BASE_URL ||
    "http://localhost:3000"
  );
};

/* =========================
   🔹 MAIN EMAIL FUNCTION
========================= */
export async function sendEmergencyEmail({
  toEmail,
  toName,

  userName,
  disasterType,
  userAddress,
  priorityScore,
  disabilityType,

  message,

  userId,
  responderId = null, // 🔥 important
}) {
  try {
    if (!toEmail) {
      throw new Error("Missing recipient email");
    }

    const baseUrl = getBaseUrl();

    /* =========================
       🔗 ACTION URLS
    ========================= */
    const params = new URLSearchParams({
      userId,
    });

    if (responderId) {
      params.append("responderId", responderId);
    }

    const acceptUrl = `${baseUrl}/api/respond?action=accept&${params.toString()}`;
    const declineUrl = `${baseUrl}/api/respond?action=decline&${params.toString()}`;
    const doneUrl = `${baseUrl}/api/respond?action=done&${params.toString()}`;

    /* =========================
       🧠 PRIORITY LABEL
    ========================= */
    const urgency =
      priorityScore >= 85
        ? "CRITICAL"
        : priorityScore >= 65
        ? "HIGH"
        : priorityScore >= 40
        ? "MEDIUM"
        : "LOW";

    /* =========================
       📧 MESSAGE FALLBACK
    ========================= */
    const finalMessage =
      message ||
      `Emergency assistance required for ${userName}. Immediate attention needed.`;

    /* =========================
       🚀 SEND EMAIL
    ========================= */
    emailjs.init(PUBLIC_KEY);

    const result = await emailjs.send(
      SERVICE_ID,
      TEMPLATE_ID,
      {
        to_email: toEmail,
        contact_name: toName,

        user_name: userName,
        disaster_type: disasterType,
        user_address: userAddress,
        priority_score: priorityScore,
        disability_type: disabilityType,

        urgency,
        message: finalMessage,

        time: new Date().toLocaleString(),

        accept_url: acceptUrl,
        decline_url: declineUrl,
        done_url: doneUrl,
      }
    );

    return {
      success: true,
      result,
      meta: {
        urgency,
        responderId,
        userId,
      },
    };
  } catch (err) {
    console.error("EmailJS error:", err);

    return {
      success: false,
      error: err.message,
    };
  }
}