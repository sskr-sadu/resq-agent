"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { ArrowLeft, Save } from "lucide-react";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export default function ProfilePage() {
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: "",
    address: "",
    disability_type: "",
    mobility_status: "",
    devices: "",
    needs_refrigeration: false,
    emergency_contact_name: "",
    emergency_contact_phone: "",
    emergency_contact_email: "",
  });

  /* =========================
     🔹 Fetch User Profile
  ========================= */
  useEffect(() => {
    const fetchUser = async () => {
      const { data } = await supabase.auth.getUser();

      if (!data?.user) {
        router.push("/login");
        return;
      }

      const { data: profile } = await supabase
        .from("users")
        .select("*")
        .eq("email", data.user.email)
        .single();

      if (profile) {
        setUser(profile);

        setForm({
          name: profile.name || "",
          address: profile.address || "",
          disability_type: profile.disability_type || "",
          mobility_status: profile.mobility_status || "",
          devices: (profile.devices || []).join(", "),
          needs_refrigeration: profile.needs_refrigeration || false,
          emergency_contact_name: profile.emergency_contact_name || "",
          emergency_contact_phone: profile.emergency_contact_phone || "",
          emergency_contact_email: profile.emergency_contact_email || "",
        });
      }

      setLoading(false);
    };

    fetchUser();
  }, []);

  /* =========================
     🔹 Handle Save
  ========================= */
  const handleSave = async () => {
    setSaving(true);

    try {
      const devicesArray = form.devices
        .split(",")
        .map(d => d.trim())
        .filter(Boolean);

      await supabase
        .from("users")
        .update({
          name: form.name,
          address: form.address,
          disability_type: form.disability_type,
          mobility_status: form.mobility_status,
          devices: devicesArray,
          needs_refrigeration: form.needs_refrigeration,
          emergency_contact_name: form.emergency_contact_name,
          emergency_contact_phone: form.emergency_contact_phone,
          emergency_contact_email: form.emergency_contact_email,
        })
        .eq("id", user.id);

      // 🔥 Trigger AI re-evaluation
      await fetch("/api/agent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "update_profile",
          user: {
            ...form,
            devices: devicesArray,
          },
        }),
      });

      alert("Profile updated successfully!");

    } catch (err) {
      console.error(err);
      alert("Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 text-center text-gray-500">
        Loading profile...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-xl mx-auto bg-white rounded-2xl p-6 shadow">

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => router.push("/user")}>
            <ArrowLeft />
          </button>
          <h2 className="text-xl font-bold">Your Profile</h2>
        </div>

        {/* Form */}
        <div className="space-y-4">

          <input
            placeholder="Full Name"
            value={form.name}
            onChange={e =>
              setForm({ ...form, name: e.target.value })
            }
            className="w-full border p-3 rounded-xl"
          />

          <input
            placeholder="Address"
            value={form.address}
            onChange={e =>
              setForm({ ...form, address: e.target.value })
            }
            className="w-full border p-3 rounded-xl"
          />

          <input
            placeholder="Disability Type"
            value={form.disability_type}
            onChange={e =>
              setForm({
                ...form,
                disability_type: e.target.value,
              })
            }
            className="w-full border p-3 rounded-xl"
          />

          <input
            placeholder="Mobility Status (e.g. wheelchair, walking)"
            value={form.mobility_status}
            onChange={e =>
              setForm({
                ...form,
                mobility_status: e.target.value,
              })
            }
            className="w-full border p-3 rounded-xl"
          />

          <input
            placeholder="Devices (comma separated)"
            value={form.devices}
            onChange={e =>
              setForm({
                ...form,
                devices: e.target.value,
              })
            }
            className="w-full border p-3 rounded-xl"
          />

          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.needs_refrigeration}
              onChange={e =>
                setForm({
                  ...form,
                  needs_refrigeration: e.target.checked,
                })
              }
            />
            Needs refrigeration (medication)
          </label>

          <hr />

          <h3 className="font-semibold text-gray-700">
            Emergency Contact
          </h3>

          <input
            placeholder="Name"
            value={form.emergency_contact_name}
            onChange={e =>
              setForm({
                ...form,
                emergency_contact_name: e.target.value,
              })
            }
            className="w-full border p-3 rounded-xl"
          />

          <input
            placeholder="Phone"
            value={form.emergency_contact_phone}
            onChange={e =>
              setForm({
                ...form,
                emergency_contact_phone: e.target.value,
              })
            }
            className="w-full border p-3 rounded-xl"
          />

          <input
            placeholder="Email"
            value={form.emergency_contact_email}
            onChange={e =>
              setForm({
                ...form,
                emergency_contact_email: e.target.value,
              })
            }
            className="w-full border p-3 rounded-xl"
          />

          {/* Save Button */}
          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full bg-blue-600 text-white p-3 rounded-xl font-bold flex items-center justify-center gap-2"
          >
            {saving ? (
              "Saving..."
            ) : (
              <>
                <Save className="w-4 h-4" />
                Save Profile
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}