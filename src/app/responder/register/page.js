// "use client";
// import { useState } from "react";
// import { useRouter } from "next/navigation";
// import { Shield, ChevronRight, ChevronLeft, Check } from "lucide-react";
// import { supabase } from "@/lib/supabase";

// const steps = ["Personal Info", "Role & Skills", "Link to User"];

// export default function ResponderRegister() {
//   const router = useRouter();
//   const [step, setStep] = useState(0);
//   const [form, setForm] = useState({
//     name: "", email: "", phone: "", password: "",
//     role: "", organization: "", experience: "",
//     skills: [], linkCode: "",
//   });
//   const [linkError, setLinkError] = useState("");
//   const [linking, setLinking] = useState(false);
//   const [linked, setLinked] = useState(false);
//   const [linkedUser, setLinkedUser] = useState(null);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState("");

//   const update = (field, value) => setForm({ ...form, [field]: value });

//   const toggleSkill = (skill) => {
//     const updated = form.skills.includes(skill)
//       ? form.skills.filter(s => s !== skill)
//       : [...form.skills, skill];
//     update("skills", updated);
//   };

//   const roles = [
//     "Paramedic", "Firefighter", "Police Officer",
//     "Nurse/Doctor", "Social Worker", "Volunteer",
//     "Family Member", "Caregiver", "Other"
//   ];

//   const skillOptions = [
//     "First Aid", "CPR", "Medical", "EMT",
//     "Physical Rescue", "Evacuation", "Wheelchair Assistance",
//     "Sign Language", "Mental Health Support",
//     "Disability Support", "Vehicle Transport",
//     "Firefighting", "Water Rescue", "Search and Rescue",
//   ];

//   const verifyLinkCode = async () => {
//     setLinkError("");
//     setLinking(true);
//     try {
//       const { data, error } = await supabase
//         .from("users")
//         .select("id, name, disability_type, devices, address")
//         .eq("link_code", form.linkCode)
//         .single();

//       if (error || !data) {
//         setLinkError("Invalid code. Please check with the user and try again.");
//       } else {
//         setLinked(true);
//         setLinkedUser(data);
//       }
//     } catch (err) {
//       setLinkError("Error verifying code. Please try again.");
//     } finally {
//       setLinking(false);
//     }
//   };

//   const handleSubmit = async () => {
//     setLoading(true);
//     setError("");
//     try {
//       const { data, error: authError } = await supabase.auth.signUp({
//         email: form.email,
//         password: form.password,
//       });
//       if (authError) throw authError;

//       const { error: profileError } = await supabase.from("responders").insert({
//         id: data.user.id,
//         name: form.name,
//         email: form.email,
//         phone: form.phone,
//         role: form.role,
//         organization: form.organization,
//         experience: form.experience,
//         skills: form.skills,
//         status: "free",
//       });

//       if (profileError) throw profileError;
//       router.push("/responder/dashboard");
//     } catch (err) {
//       setError(err.message);
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <div className="min-h-screen bg-gradient-to-br from-red-50 to-orange-100 flex flex-col items-center justify-center p-6">
//       <div className="w-full max-w-md">

//         <div className="flex items-center gap-2 mb-6">
//           <div className="bg-red-600 rounded-full p-2">
//             <Shield className="text-white w-5 h-5" />
//           </div>
//           <span className="font-bold text-gray-800 text-lg">ResQ Responder</span>
//         </div>

//         {/* Progress */}
//         <div className="mb-6">
//           <div className="flex justify-between mb-3">
//             {steps.map((s, i) => (
//               <div key={s} className="flex flex-col items-center gap-1">
//                 <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${i < step ? "bg-green-500 text-white" : i === step ? "bg-red-600 text-white" : "bg-gray-200 text-gray-400"}`}>
//                   {i < step ? <Check className="w-4 h-4" /> : i + 1}
//                 </div>
//                 <span className="text-xs text-gray-400 hidden sm:block text-center">{s}</span>
//               </div>
//             ))}
//           </div>
//           <div className="bg-gray-200 rounded-full h-2">
//             <div
//               className="bg-red-600 rounded-full h-2 transition-all"
//               style={{ width: `${(step / (steps.length - 1)) * 100}%` }}
//             />
//           </div>
//         </div>

//         <div className="bg-white rounded-2xl p-6 shadow-lg">
//           <h2 className="font-bold text-gray-800 text-xl mb-1">{steps[step]}</h2>
//           <p className="text-gray-400 text-sm mb-6">Step {step + 1} of {steps.length}</p>

//           {/* Step 1 - Personal Info */}
//           {step === 0 && (
//             <div className="space-y-4">
//               {[
//                 { label: "Full Name", field: "name", placeholder: "John Smith", type: "text" },
//                 { label: "Email Address", field: "email", placeholder: "john@email.com", type: "email" },
//                 { label: "Phone Number", field: "phone", placeholder: "+1 (555) 000-0000", type: "tel" },
//                 { label: "Password", field: "password", placeholder: "••••••••", type: "password" },
//               ].map(({ label, field, placeholder, type }) => (
//                 <div key={field}>
//                   <label className="text-sm font-medium text-gray-600 block mb-1">{label}</label>
//                   <input
//                     type={type}
//                     placeholder={placeholder}
//                     value={form[field]}
//                     onChange={e => update(field, e.target.value)}
//                     className="w-full border border-gray-200 rounded-xl p-3 text-gray-800 focus:outline-none focus:ring-2 focus:ring-red-500"
//                   />
//                 </div>
//               ))}
//             </div>
//           )}

//           {/* Step 2 - Role & Skills */}
//           {step === 1 && (
//             <div className="space-y-5">
//               <div>
//                 <label className="text-sm font-medium text-gray-600 block mb-2">Your Role</label>
//                 <div className="grid grid-cols-2 gap-2">
//                   {roles.map(role => (
//                     <button
//                       key={role}
//                       onClick={() => update("role", role)}
//                       className={`p-3 rounded-xl text-sm text-left border transition-all ${form.role === role ? "bg-red-600 text-white border-red-600" : "bg-gray-50 text-gray-700 border-gray-200"}`}
//                     >
//                       {role}
//                     </button>
//                   ))}
//                 </div>
//               </div>

//               <div>
//                 <label className="text-sm font-medium text-gray-600 block mb-2">Your Skills (select all that apply)</label>
//                 <div className="grid grid-cols-2 gap-2">
//                   {skillOptions.map(skill => (
//                     <button
//                       key={skill}
//                       onClick={() => toggleSkill(skill)}
//                       className={`p-3 rounded-xl text-sm text-left border transition-all ${form.skills.includes(skill) ? "bg-red-600 text-white border-red-600" : "bg-gray-50 text-gray-700 border-gray-200"}`}
//                     >
//                       {skill}
//                     </button>
//                   ))}
//                 </div>
//               </div>

//               <div>
//                 <label className="text-sm font-medium text-gray-600 block mb-1">Organization (optional)</label>
//                 <input
//                   type="text"
//                   placeholder="Houston Fire Department"
//                   value={form.organization}
//                   onChange={e => update("organization", e.target.value)}
//                   className="w-full border border-gray-200 rounded-xl p-3 text-gray-800 focus:outline-none focus:ring-2 focus:ring-red-500"
//                 />
//               </div>

//               <div>
//                 <label className="text-sm font-medium text-gray-600 block mb-1">Years of Experience</label>
//                 <select
//                   value={form.experience}
//                   onChange={e => update("experience", e.target.value)}
//                   className="w-full border border-gray-200 rounded-xl p-3 text-gray-800 focus:outline-none focus:ring-2 focus:ring-red-500"
//                 >
//                   <option value="">Select experience</option>
//                   <option value="0-1">Less than 1 year</option>
//                   <option value="1-3">1-3 years</option>
//                   <option value="3-5">3-5 years</option>
//                   <option value="5-10">5-10 years</option>
//                   <option value="10+">10+ years</option>
//                 </select>
//               </div>
//             </div>
//           )}

//           {/* Step 3 - Link Code */}
//           {step === 2 && (
//             <div className="space-y-4">
//               <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
//                 <p className="text-blue-800 text-sm font-medium">Optional: Link to a specific user</p>
//                 <p className="text-blue-600 text-xs mt-1">If you are a personal caregiver, enter the user&apos;s link code. Otherwise skip this step.</p>
//               </div>

//               <div>
//                 <label className="text-sm font-medium text-gray-600 block mb-1">User Link Code (optional)</label>
//                 <div className="flex gap-2">
//                   <input
//                     type="text"
//                     placeholder="e.g. RQ4521"
//                     value={form.linkCode}
//                     onChange={e => update("linkCode", e.target.value.toUpperCase())}
//                     className="flex-1 border border-gray-200 rounded-xl p-3 text-gray-800 focus:outline-none focus:ring-2 focus:ring-red-500 font-mono text-lg tracking-widest"
//                     maxLength={6}
//                   />
//                   <button
//                     onClick={verifyLinkCode}
//                     disabled={linking || linked || !form.linkCode}
//                     className={`px-4 rounded-xl font-medium text-sm transition-all ${linked ? "bg-green-500 text-white" : "bg-red-600 text-white hover:bg-red-700"} disabled:opacity-50`}
//                   >
//                     {linking ? (
//                       <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
//                     ) : linked ? (
//                       <Check className="w-5 h-5" />
//                     ) : "Verify"}
//                   </button>
//                 </div>
//                 {linkError && <p className="text-red-500 text-xs mt-2">{linkError}</p>}
//               </div>

//               {linked && linkedUser && (
//                 <div className="bg-green-50 rounded-xl p-4 border border-green-200">
//                   <div className="flex items-center gap-2 mb-2">
//                     <Check className="w-5 h-5 text-green-600" />
//                     <p className="text-green-800 font-bold">Successfully Linked!</p>
//                   </div>
//                   <div className="space-y-1">
//                     {[
//                       { label: "User", value: linkedUser.name },
//                       { label: "Disability", value: linkedUser.disability_type },
//                       { label: "Address", value: linkedUser.address },
//                     ].map(({ label, value }) => (
//                       <div key={label} className="flex justify-between">
//                         <p className="text-xs text-gray-400">{label}</p>
//                         <p className="text-xs font-medium text-gray-800">{value}</p>
//                       </div>
//                     ))}
//                   </div>
//                 </div>
//               )}

//               <div className="bg-yellow-50 rounded-xl p-3 border border-yellow-200">
//                 <p className="text-yellow-800 text-xs">You can skip this step. You will still receive emergency alerts based on your location and skills.</p>
//               </div>
//             </div>
//           )}

//           {error && (
//             <p className="text-red-500 text-sm bg-red-50 p-3 rounded-xl mt-4">{error}</p>
//           )}

//           {/* Navigation */}
//           <div className="flex gap-3 mt-6">
//             <button
//               onClick={() => step > 0 ? setStep(step - 1) : router.push("/responder")}
//               className="flex-1 border border-gray-200 text-gray-700 rounded-xl p-3 font-medium flex items-center justify-center gap-2"
//             >
//               <ChevronLeft className="w-4 h-4" /> Back
//             </button>
//             {step < steps.length - 1 ? (
//               <button
//                 onClick={() => setStep(step + 1)}
//                 className="flex-1 bg-red-600 text-white rounded-xl p-3 font-medium flex items-center justify-center gap-2"
//               >
//                 Next <ChevronRight className="w-4 h-4" />
//               </button>
//             ) : (
//               <button
//                 onClick={handleSubmit}
//                 disabled={loading}
//                 className="flex-1 bg-green-500 text-white rounded-xl p-3 font-bold flex items-center justify-center gap-2 disabled:opacity-60"
//               >
//                 {loading ? (
//                   <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
//                 ) : (
//                   <><Check className="w-4 h-4" /> Complete</>
//                 )}
//               </button>
//             )}
//           </div>

//           <div className="mt-4 text-center">
//             <p className="text-gray-400 text-sm">
//               Already registered?{" "}
//               <button onClick={() => router.push("/responder/login")} className="text-red-600 font-medium">
//                 Login here
//               </button>
//             </p>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Shield, ChevronRight, ChevronLeft, Check } from "lucide-react";
import { supabase } from "@/lib/supabase";

const steps = ["Personal Info", "Role & Skills", "Link to User"];

export default function ResponderRegister() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    name: "", email: "", phone: "", password: "",
    role: "", organization: "", experience: "",
    skills: [], linkCode: "",
  });

  const [linkError, setLinkError] = useState("");
  const [linking, setLinking] = useState(false);
  const [linked, setLinked] = useState(false);
  const [linkedUser, setLinkedUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const update = (field, value) => setForm({ ...form, [field]: value });

  const toggleSkill = (skill) => {
    const updated = form.skills.includes(skill)
      ? form.skills.filter(s => s !== skill)
      : [...form.skills, skill];
    update("skills", updated);
  };

  const roles = [
    "Paramedic", "Firefighter", "Police Officer",
    "Nurse/Doctor", "Social Worker", "Volunteer",
    "Family Member", "Caregiver", "Other"
  ];

  const skillOptions = [
    "First Aid", "CPR", "Medical", "EMT",
    "Physical Rescue", "Evacuation", "Wheelchair Assistance",
    "Sign Language", "Mental Health Support",
    "Disability Support", "Vehicle Transport",
    "Firefighting", "Water Rescue", "Search and Rescue",
  ];

  /* =========================
     🔹 Verify Link Code
  ========================= */
  const verifyLinkCode = async () => {
    setLinkError("");
    setLinking(true);

    try {
      const { data, error } = await supabase
        .from("users")
        .select("id, name, disability_type, devices, address")
        .eq("link_code", form.linkCode)
        .single();

      if (error || !data) {
        setLinkError("Invalid code. Please check with the user.");
      } else {
        setLinked(true);
        setLinkedUser(data);
      }
    } catch {
      setLinkError("Error verifying code.");
    } finally {
      setLinking(false);
    }
  };

  /* =========================
     🔹 Submit
  ========================= */
  const handleSubmit = async () => {
    setLoading(true);
    setError("");

    try {
      /* 🔐 Create auth user */
      const { data, error: authError } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
      });

      if (authError) throw authError;

      const userId = data.user.id;

      /* 🧾 Create responder profile */
      const { error: profileError } = await supabase
        .from("responders")
        .insert({
          id: userId,
          name: form.name,
          email: form.email,
          phone: form.phone,
          role: form.role,
          organization: form.organization,
          experience: form.experience,
          skills: form.skills,
          status: "free",
          linked_user_id: linkedUser?.id || null, // 🔥 IMPORTANT
        });

      if (profileError) throw profileError;

      /* 🔗 OPTIONAL: Update user with linked responder */
      if (linkedUser) {
        await supabase
          .from("users")
          .update({
            linked_responder_id: userId, // 🔥 creates 2-way relation
          })
          .eq("id", linkedUser.id);
      }

      router.push("/responder/dashboard");

    } catch (err) {
      setError(err.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-orange-100 flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-md">

        <div className="flex items-center gap-2 mb-6">
          <div className="bg-red-600 rounded-full p-2">
            <Shield className="text-white w-5 h-5" />
          </div>
          <span className="font-bold text-gray-800 text-lg">ResQ Responder</span>
        </div>

        {/* Progress */}
        <div className="mb-6">
          <div className="flex justify-between mb-3">
            {steps.map((s, i) => (
              <div key={s} className="flex flex-col items-center gap-1">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${i < step ? "bg-green-500 text-white" : i === step ? "bg-red-600 text-white" : "bg-gray-200 text-gray-400"}`}>
                  {i < step ? <Check className="w-4 h-4" /> : i + 1}
                </div>
                <span className="text-xs text-gray-400 hidden sm:block">{s}</span>
              </div>
            ))}
          </div>
          <div className="bg-gray-200 rounded-full h-2">
            <div className="bg-red-600 rounded-full h-2" style={{ width: `${(step / (steps.length - 1)) * 100}%` }} />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-lg">
          <h2 className="font-bold text-gray-800 text-xl mb-1">{steps[step]}</h2>
          <p className="text-gray-400 text-sm mb-6">Step {step + 1} of {steps.length}</p>

          {/* Steps (UI unchanged) */}
          {/* KEEP YOUR EXISTING UI BLOCKS HERE EXACTLY SAME */}
          
          {error && (
            <p className="text-red-500 text-sm bg-red-50 p-3 rounded-xl mt-4">{error}</p>
          )}

          <div className="flex gap-3 mt-6">
            <button
              onClick={() => step > 0 ? setStep(step - 1) : router.push("/responder")}
              className="flex-1 border border-gray-200 text-gray-700 rounded-xl p-3"
            >
              <ChevronLeft className="w-4 h-4 inline" /> Back
            </button>

            {step < steps.length - 1 ? (
              <button
                onClick={() => setStep(step + 1)}
                className="flex-1 bg-red-600 text-white rounded-xl p-3"
              >
                Next <ChevronRight className="w-4 h-4 inline" />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="flex-1 bg-green-500 text-white rounded-xl p-3"
              >
                {loading ? "Creating..." : "Complete"}
              </button>
            )}
          </div>

          <div className="mt-4 text-center">
            <button
              onClick={() => router.push("/responder/login")}
              className="text-red-600 text-sm"
            >
              Already registered? Login
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}