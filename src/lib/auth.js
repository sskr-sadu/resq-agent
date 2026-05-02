// import { supabase } from './supabase'

// export function generateLinkCode() {
//   return Math.random().toString(36).substring(2, 8).toUpperCase()
// }

// export async function registerUser(form) {
//   const { data, error } = await supabase.auth.signUp({
//     email: form.email,
//     password: form.password,
//   })
//   if (error) throw error

//   const linkCode = generateLinkCode()

//   const { error: profileError } = await supabase.from('users').insert({
//     id: data.user.id,
//     name: form.name,
//     email: form.email,
//     phone: form.phone,
//     address: form.address,
//     disability_type: form.disabilityType,
//     mobility_status: form.mobilityStatus,
//     communication_pref: form.communicationPref,
//     devices: form.devices,
//     medications: form.medications,
//     needs_refrigeration: form.needsRefrigeration,
//     emergency_contact_name: form.emergencyContactName,
//     emergency_contact_phone: form.emergencyContactPhone,
//     emergency_contact_email: form.emergencyContactEmail,
//     emergency_contact_relation: form.emergencyContactRelation,
//     link_code: linkCode,
//   })

//   if (profileError) throw profileError
//   return { user: data.user, linkCode }
// }

// export async function loginUser(email, password) {
//   const { data, error } = await supabase.auth.signInWithPassword({
//     email,
//     password,
//   })
//   if (error) throw error
//   return data
// }

// export async function registerResponder(form) {
//   const { data, error } = await supabase.auth.signUp({
//     email: form.email,
//     password: form.password,
//   })
//   if (error) throw error

//   const { error: profileError } = await supabase.from('responders').insert({
//     id: data.user.id,
//     name: form.name,
//     email: form.email,
//     phone: form.phone,
//     role: form.role,
//     organization: form.organization,
//     experience: form.experience,
//   })

//   if (profileError) throw profileError
//   return data
// }

// export async function loginResponder(email, password) {
//   const { data, error } = await supabase.auth.signInWithPassword({
//     email,
//     password,
//   })
//   if (error) throw error
//   return data
// }

// export async function verifyAndLink(linkCode, responderId) {
//   const { data: userData, error } = await supabase
//     .from('users')
//     .select('id, name, disability_type, devices, address')
//     .eq('link_code', linkCode)
//     .single()

//   if (error || !userData) throw new Error('Invalid link code')

//   const { error: linkError } = await supabase
//     .from('responder_user_links')
//     .insert({
//       responder_id: responderId,
//       user_id: userData.id,
//     })

//   if (linkError) throw linkError
//   return userData
// }

// export async function sendSOS(userId, message = 'EMERGENCY SOS') {
//   const { error } = await supabase.from('sos_alerts').insert({
//     user_id: userId,
//     message,
//     status: 'active',
//   })
//   if (error) throw error
// }

// export async function getUserProfile() {
//   const { data: { user } } = await supabase.auth.getUser()
//   if (!user) return null

//   const { data, error } = await supabase
//     .from('users')
//     .select('*')
//     .eq('id', user.id)
//     .single()

//   if (error) return null
//   return data
// }

// export async function updateUserProfile(updates) {
//   const { data: { user } } = await supabase.auth.getUser()
//   if (!user) throw new Error('Not logged in')

//   const { error } = await supabase
//     .from('users')
//     .update(updates)
//     .eq('id', user.id)

//   if (error) throw error
// }

// export async function getResponderProfile() {
//   const { data: { user } } = await supabase.auth.getUser()
//   if (!user) return null

//   const { data, error } = await supabase
//     .from('responders')
//     .select('*')
//     .eq('id', user.id)
//     .single()

//   if (error) return null
//   return data
// }

// export async function logout() {
//   await supabase.auth.signOut()
// }
import { supabase } from "./supabase";

/* =========================
   🔹 UTIL
========================= */
export function generateLinkCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

/* =========================
   🔹 USER REGISTER
========================= */
export async function registerUser(form) {
  const { data, error } = await supabase.auth.signUp({
    email: form.email,
    password: form.password,
  });

  if (error) throw error;

  const linkCode = generateLinkCode();

  const { error: profileError } = await supabase.from("users").insert({
    id: data.user.id,
    name: form.name,
    email: form.email,
    phone: form.phone,
    address: form.address,
    disability_type: form.disabilityType,
    mobility_status: form.mobilityStatus,
    communication_pref: form.communicationPref,
    devices: form.devices || [],
    medications: form.medications || "",
    needs_refrigeration: form.needsRefrigeration || false,
    emergency_contact_name: form.emergencyContactName,
    emergency_contact_phone: form.emergencyContactPhone,
    emergency_contact_email: form.emergencyContactEmail,
    emergency_contact_relation: form.emergencyContactRelation,
    link_code: linkCode,
    help_status: "idle", // 🔥 important
  });

  if (profileError) throw profileError;

  return { user: data.user, linkCode };
}

/* =========================
   🔹 USER LOGIN
========================= */
export async function loginUser(email, password) {
  const { data, error } =
    await supabase.auth.signInWithPassword({
      email,
      password,
    });

  if (error) throw error;

  /* 🔥 Return FULL PROFILE (not just auth) */
  const { data: profile } = await supabase
    .from("users")
    .select("*")
    .eq("id", data.user.id)
    .single();

  return profile;
}

/* =========================
   🔹 RESPONDER REGISTER
========================= */
export async function registerResponder(form) {
  const { data, error } = await supabase.auth.signUp({
    email: form.email,
    password: form.password,
  });

  if (error) throw error;

  const { error: profileError } = await supabase
    .from("responders")
    .insert({
      id: data.user.id,
      name: form.name,
      email: form.email,
      phone: form.phone,
      role: form.role,
      organization: form.organization,
      experience: form.experience,
      skills: form.skills || [],
      status: "free", // 🔥 important
    });

  if (profileError) throw profileError;

  return data;
}

/* =========================
   🔹 RESPONDER LOGIN
========================= */
export async function loginResponder(email, password) {
  const { data, error } =
    await supabase.auth.signInWithPassword({
      email,
      password,
    });

  if (error) throw error;

  /* 🔥 Set responder active */
  await supabase
    .from("responders")
    .update({ status: "free" })
    .eq("id", data.user.id);

  const { data: profile } = await supabase
    .from("responders")
    .select("*")
    .eq("id", data.user.id)
    .single();

  return profile;
}

/* =========================
   🔹 LINK RESPONDER ↔ USER
========================= */
export async function verifyAndLink(
  linkCode,
  responderId
) {
  const { data: userData, error } = await supabase
    .from("users")
    .select("id, name, disability_type, devices, address")
    .eq("link_code", linkCode)
    .single();

  if (error || !userData)
    throw new Error("Invalid link code");

  /* 🔥 Store relationship BOTH SIDES */
  await supabase
    .from("responders")
    .update({
      linked_user_id: userData.id,
    })
    .eq("id", responderId);

  await supabase
    .from("users")
    .update({
      linked_responder_id: responderId,
    })
    .eq("id", userData.id);

  return userData;
}

/* =========================
   🔹 SOS TRIGGER
========================= */
export async function sendSOS(
  userId,
  message = "EMERGENCY SOS"
) {
  const { error } = await supabase
    .from("sos_alerts")
    .insert({
      user_id: userId,
      message,
      status: "active",
    });

  if (error) throw error;

  /* 🔥 Trigger AI pipeline */
  await fetch("/api/ranking", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      singleUser: { id: userId },
    }),
  });
}

/* =========================
   🔹 USER PROFILE
========================= */
export async function getUserProfile() {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data } = await supabase
    .from("users")
    .select("*")
    .eq("id", user.id)
    .single();

  return data;
}

export async function updateUserProfile(updates) {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("Not logged in");

  const { error } = await supabase
    .from("users")
    .update(updates)
    .eq("id", user.id);

  if (error) throw error;

  /* 🔥 Re-trigger AI after update */
  await fetch("/api/agent", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      action: "update_profile",
      user: updates,
    }),
  });
}

/* =========================
   🔹 RESPONDER PROFILE
========================= */
export async function getResponderProfile() {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data } = await supabase
    .from("responders")
    .select("*")
    .eq("id", user.id)
    .single();

  return data;
}

/* =========================
   🔹 LOGOUT
========================= */
export async function logout() {
  await supabase.auth.signOut();
}