"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  User, Mail, Phone, MapPin, Camera, Package,
  CheckCircle2, AlertCircle, Loader2, AtSign,
  Home, Pencil, X, Save
} from "lucide-react";
import { withAuth, useAuth } from "@/context/AuthContext";
import { getCurrentLocation, reverseGeocode, getGeolocationPermission } from "@/lib/appUtils";
import Link from "next/link";
import Image from "next/image";
import LocationPicker from "@/components/LocationPicker";
import { useLocationStore } from "@/store/useLocationStore";

// ─── Reusable field component ─────────────────────────────────────────────────
function Field({ label, icon: Icon, children, hint }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <div className="relative">{children}</div>
      {hint && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
    </div>
  );
}

// ─── Read-only display row ────────────────────────────────────────────────────
function DisplayRow({ icon: Icon, label, value, empty = "Not set" }) {
  return (
    <div className="flex items-start gap-3 py-3 border-b border-gray-100 last:border-0">
      <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 shrink-0 mt-0.5">
        <Icon size={15} />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">{label}</p>
        <p className={`text-sm font-medium mt-0.5 break-words ${value ? "text-gray-900" : "text-gray-400 italic"}`}>
          {value || empty}
        </p>
      </div>
    </div>
  );
}

// ─── Main Profile Page ────────────────────────────────────────────────────────
function ProfilePage() {
  const { user: authUser } = useAuth();
  const fileInputRef = useRef(null);

  // UI State
  const [activeTab, setActiveTab] = useState("personal");
  const [isEditing, setIsEditing] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Saved profile (what's in DB — displayed in read-only view)
  const [savedProfile, setSavedProfile] = useState({
    name: "", username: "", email: "",
    phone: "", address: "", avatar: null,
  });

  // Draft profile (edited in form — discarded on cancel)
  const [draftProfile, setDraftProfile] = useState({ ...savedProfile });

  // Avatar blob preview (instant feedback before DB save)
  const [avatarPreview, setAvatarPreview] = useState(null);

  // Location detection state
  const [locationState, setLocationState] = useState({ status: "idle", message: "" });

  // ── Message helper ─────────────────────────────────────────────────────────
  const showMessage = useCallback((msg, isError = false) => {
    if (isError) { setErrorMsg(msg); setSuccessMsg(""); }
    else { setSuccessMsg(msg); setErrorMsg(""); }
    setTimeout(() => { setErrorMsg(""); setSuccessMsg(""); }, 5000);
  }, []);

  // ── Fetch from DB ──────────────────────────────────────────────────────────
  const fetchProfile = useCallback(async () => {
    setIsFetching(true);
    try {
      const res = await fetch("/api/user/profile", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          const p = {
            name:     json.data.name     || "",
            username: json.data.username || "",
            email:    json.data.email    || "",
            phone:    json.data.phone    || "",
            address:  json.data.address  || "",
            avatar:   json.data.avatar   || null,
          };
          setSavedProfile(p);
          setDraftProfile(p);
          return;
        }
      }
    } catch { /* fallback below */ }

    // Fallback: seed from session if DB fetch fails
    const fallback = {
      name: authUser?.name || "", username: "",
      email: authUser?.email || "", phone: "",
      address: "", avatar: null,
    };
    setSavedProfile(fallback);
    setDraftProfile(fallback);
  }, [authUser]);

  useEffect(() => {
    if (authUser) fetchProfile().finally(() => setIsFetching(false));
  }, [authUser, fetchProfile]);

  const { address: storeAddress } = useLocationStore();

  // Sync draft profile address with global location store (auto-fill)
  useEffect(() => {
    if (storeAddress) {
      setDraftProfile((prev) => ({ ...prev, address: storeAddress }));
    }
  }, [storeAddress]);

  // ── Avatar upload ──────────────────────────────────────────────────────────
  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      showMessage("Please upload a valid image (JPG, PNG, WEBP).", true); return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showMessage("Image must be smaller than 2MB.", true); return;
    }

    const preview = URL.createObjectURL(file);
    setAvatarPreview(preview);
    setIsUploading(true);

    const reader = new FileReader();
    reader.onload = async (ev) => {
      const base64 = ev.target.result;
      try {
        const res = await fetch("/api/user/update", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ avatar: base64 }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.message || "Upload failed.");
        // Commit to both saved and draft
        setSavedProfile((p) => ({ ...p, avatar: base64 }));
        setDraftProfile((p) => ({ ...p, avatar: base64 }));
        setAvatarPreview(null); // Use DB value now
        showMessage("Profile picture updated.");
      } catch (err) {
        setAvatarPreview(null);
        showMessage(err.message || "Image upload failed.", true);
      } finally {
        setIsUploading(false);
      }
    };
    reader.onerror = () => {
      setAvatarPreview(null);
      setIsUploading(false);
      showMessage("Could not read the image file.", true);
    };
    reader.readAsDataURL(file);
  };

  // ── Save profile ───────────────────────────────────────────────────────────
  const handleSave = async (e) => {
    e.preventDefault();
    if (isSaving) return;
    if (!draftProfile.name?.trim()) {
      showMessage("Full name is required.", true); return;
    }

    setIsSaving(true);
    try {
      const res = await fetch("/api/user/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name:     draftProfile.name,
          username: draftProfile.username,
          phone:    draftProfile.phone,
          address:  draftProfile.address,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Update failed.");

      // ✅ Reflect exactly what DB returned
      const updated = {
        name:     json.data?.name     || draftProfile.name,
        username: json.data?.username || draftProfile.username,
        email:    json.data?.email    || savedProfile.email,
        phone:    json.data?.phone    || draftProfile.phone,
        address:  json.data?.address  || draftProfile.address,
        avatar:   json.data?.avatar   || savedProfile.avatar,
      };
      setSavedProfile(updated);
      setDraftProfile(updated);
      setIsEditing(false);
      showMessage("Profile saved successfully!");
    } catch (err) {
      showMessage(err.message || "Failed to save. Please try again.", true);
    } finally {
      setIsSaving(false);
    }
  };

  // ── Cancel edit ────────────────────────────────────────────────────────────
  const handleCancel = () => {
    setDraftProfile({ ...savedProfile });
    setIsEditing(false);
    setErrorMsg("");
  };

  // ── Derived ────────────────────────────────────────────────────────────────
  const displayName = savedProfile.name || savedProfile.email?.split("@")[0] || "User";
  const currentAvatar = avatarPreview || savedProfile.avatar;

  // ── Loading skeleton ───────────────────────────────────────────────────────
  if (isFetching) {
    return (
      <div className="bg-gray-50 min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="animate-spin text-[#1a6b3c]" size={40} />
          <p className="text-gray-500 font-medium">Loading your profile...</p>
        </div>
      </div>
    );
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="bg-gray-50 min-h-screen py-10">
      <div className="container mx-auto px-4 lg:px-8 max-w-5xl">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">My Account</h1>

        {/* Global Messages */}
        {successMsg && (
          <div className="mb-6 bg-green-50 text-green-700 p-4 rounded-lg flex items-center gap-2 border border-green-200">
            <CheckCircle2 size={20} className="shrink-0" />
            <span className="font-medium">{successMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="mb-6 bg-red-50 text-red-600 p-4 rounded-lg flex items-center gap-2 border border-red-200">
            <AlertCircle size={20} className="shrink-0" />
            <span className="font-medium">{errorMsg}</span>
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-8">

          {/* ── Sidebar ── */}
          <aside className="lg:w-1/4">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden sticky top-24">

              {/* Avatar section */}
              <div className="p-6 text-center border-b border-gray-100">
                <div className="relative w-24 h-24 mx-auto mb-4 group">
                  {currentAvatar ? (
                    <Image
                      src={currentAvatar}
                      alt="Profile"
                      width={96}
                      height={96}
                      className="w-24 h-24 rounded-full object-cover border-4 border-white shadow-md"
                    />
                  ) : (
                    <div className="w-24 h-24 bg-[#1a6b3c]/10 text-[#1a6b3c] rounded-full flex items-center justify-center text-3xl font-bold shadow-md border-4 border-white">
                      {displayName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                    className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer text-white"
                    title="Change profile picture"
                  >
                    {isUploading
                      ? <Loader2 className="animate-spin" size={22} />
                      : <Camera size={22} />
                    }
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleImageUpload}
                    disabled={isUploading}
                  />
                </div>
                <h2 className="font-bold text-gray-900 text-lg truncate">{displayName}</h2>
                {savedProfile.username && (
                  <p className="text-sm text-[#1a6b3c] font-medium truncate">@{savedProfile.username}</p>
                )}
                <p className="text-xs text-gray-400 truncate mt-1">{savedProfile.email}</p>
              </div>

              {/* Tabs */}
              <nav className="flex flex-col p-2">
                {[
                  { id: "personal", icon: User,    label: "Personal Info" },
                  { id: "address",  icon: MapPin,   label: "Address" },
                  { id: "orders",   icon: Package,  label: "My Orders" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => { setActiveTab(tab.id); setIsEditing(false); }}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold transition-colors text-left ${
                      activeTab === tab.id
                        ? "bg-[#1a6b3c]/10 text-[#1a6b3c]"
                        : "text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    <tab.icon size={18} />
                    {tab.label}
                  </button>
                ))}
              </nav>
            </div>
          </aside>

          {/* ── Main Content ── */}
          <main className="lg:w-3/4 space-y-6">

            {/* ── Personal Info Tab ── */}
            {activeTab === "personal" && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                {/* Card Header */}
                <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">Personal Information</h2>
                    <p className="text-sm text-gray-500 mt-0.5">
                      {isEditing ? "Edit your details below." : "Your profile details."}
                    </p>
                  </div>
                  {!isEditing && (
                    <button
                      onClick={() => setIsEditing(true)}
                      className="flex items-center gap-2 text-sm font-semibold text-[#1a6b3c] bg-green-50 hover:bg-green-100 px-4 py-2 rounded-lg transition-colors border border-green-200"
                    >
                      <Pencil size={15} />
                      Update Profile
                    </button>
                  )}
                </div>

                <div className="p-6">
                  {/* ── VIEW MODE ── */}
                  {!isEditing && (
                    <div className="divide-y divide-gray-100">
                      <DisplayRow icon={User}   label="Full Name"    value={savedProfile.name} />
                      <DisplayRow icon={AtSign}  label="Username"     value={savedProfile.username ? `@${savedProfile.username}` : ""} empty="Not set" />
                      <DisplayRow icon={Mail}    label="Email"        value={savedProfile.email} />
                      <DisplayRow icon={Phone}   label="Phone"        value={savedProfile.phone} />
                      <DisplayRow icon={Home}    label="Address"      value={savedProfile.address} />
                    </div>
                  )}

                  {/* ── EDIT MODE ── */}
                  {isEditing && (
                    <form onSubmit={handleSave} className="space-y-5 max-w-xl">

                      {/* Full Name */}
                      <Field label={<>Full Name <span className="text-red-500">*</span></>}>
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={15} />
                        <input
                          type="text"
                          value={draftProfile.name}
                          required
                          onChange={(e) => setDraftProfile({ ...draftProfile, name: e.target.value })}
                          placeholder="Your full name"
                          className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a6b3c]/30 focus:border-[#1a6b3c] outline-none transition-colors text-sm"
                        />
                      </Field>

                      {/* Username */}
                      <Field label="Username" hint="Lowercase letters only, no spaces.">
                        <AtSign className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={15} />
                        <input
                          type="text"
                          value={draftProfile.username}
                          onChange={(e) =>
                            setDraftProfile({ ...draftProfile, username: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "") })
                          }
                          placeholder="yourhandle"
                          className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a6b3c]/30 focus:border-[#1a6b3c] outline-none transition-colors text-sm"
                        />
                      </Field>

                      {/* Email (read-only) */}
                      <Field
                        label={
                          <span className="flex items-center justify-between">
                            Email Address
                            <span className="text-xs text-orange-600 font-semibold bg-orange-50 px-2 py-0.5 rounded ml-2">Verified</span>
                          </span>
                        }
                        hint="Email cannot be changed. Contact support if needed."
                      >
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={15} />
                        <input
                          type="email"
                          value={draftProfile.email}
                          disabled
                          className="w-full pl-9 pr-4 py-2.5 border border-gray-200 bg-gray-50 text-gray-400 rounded-lg cursor-not-allowed text-sm"
                        />
                      </Field>

                      {/* Phone */}
                      <Field label="Phone Number">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={15} />
                        <input
                          type="tel"
                          value={draftProfile.phone}
                          onChange={(e) => setDraftProfile({ ...draftProfile, phone: e.target.value })}
                          placeholder="+91 98765 43210"
                          className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a6b3c]/30 focus:border-[#1a6b3c] outline-none transition-colors text-sm"
                        />
                      </Field>

                      {/* Address */}
                      <LocationPicker 
                        label="Delivery Address" 
                        className="mb-4"
                      />

                      {/* Action Buttons */}
                      <div className="flex items-center gap-3 pt-2">
                        <button
                          type="submit"
                          disabled={isSaving}
                          className="flex items-center gap-2 bg-[#1a6b3c] hover:bg-[#14532d] text-white px-6 py-2.5 rounded-lg font-semibold transition-colors shadow-sm disabled:opacity-70 text-sm"
                        >
                          {isSaving
                            ? <><Loader2 className="animate-spin" size={15} /> Saving...</>
                            : <><Save size={15} /> Save Changes</>
                          }
                        </button>
                        <button
                          type="button"
                          onClick={handleCancel}
                          disabled={isSaving}
                          className="flex items-center gap-2 text-gray-600 hover:text-gray-800 bg-gray-100 hover:bg-gray-200 px-6 py-2.5 rounded-lg font-semibold transition-colors text-sm"
                        >
                          <X size={15} /> Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            )}

            {/* ── Address Tab ── */}
            {activeTab === "address" && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">Delivery Address</h2>
                    <p className="text-sm text-gray-500 mt-0.5">Used automatically during checkout.</p>
                  </div>
                  {!isEditing && (
                    <button
                      onClick={() => setIsEditing(true)}
                      className="flex items-center gap-2 text-sm font-semibold text-[#1a6b3c] bg-green-50 hover:bg-green-100 px-4 py-2 rounded-lg transition-colors border border-green-200"
                    >
                      <Pencil size={15} /> Edit
                    </button>
                  )}
                </div>
                <div className="p-6">
                  {!isEditing ? (
                    savedProfile.address ? (
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-full bg-[#1a6b3c]/10 flex items-center justify-center text-[#1a6b3c] shrink-0">
                          <MapPin size={17} />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-gray-800">Default Address</p>
                          <p className="text-sm text-gray-600 mt-1 leading-relaxed whitespace-pre-line">
                            {savedProfile.address}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-10">
                        <MapPin size={36} className="mx-auto text-gray-300 mb-3" />
                        <p className="text-gray-500 mb-3">No address saved yet.</p>
                        <button
                          onClick={() => setIsEditing(true)}
                          className="text-sm font-bold text-[#1a6b3c] hover:underline"
                        >
                          + Add Address
                        </button>
                      </div>
                    )
                  ) : (
                    <form onSubmit={handleSave} className="space-y-5 max-w-xl">
                      <Field label="Full Delivery Address" hint="Include flat/house no., street, area, city, state and pincode.">
                        <div className="mb-2">
                          <button
                            type="button"
                            onClick={handleGetLocation}
                            disabled={["checking", "detecting", "geocoding"].includes(locationState.status)}
                            className="flex items-center gap-2 text-xs font-bold text-[#1a6b3c] bg-green-50 hover:bg-green-100 px-3 py-1.5 rounded-lg transition-colors border border-green-200 disabled:opacity-50"
                          >
                            {["checking", "detecting", "geocoding"].includes(locationState.status) ? (
                              <Loader2 size={13} className="animate-spin" />
                            ) : (
                              <MapPin size={13} />
                            )}
                            {locationState.status === "idle" && "Use Current Location"}
                            {locationState.status === "success" && "Location Detected!"}
                            {["checking", "detecting", "geocoding"].includes(locationState.status) && "Detecting..."}
                            {locationState.status === "denied" && "Permission Denied"}
                            {locationState.status === "error" && "Detection Failed"}
                          </button>
                          {locationState.message && locationState.status !== "idle" && (
                            <p className={`text-[10px] mt-1 font-medium ${locationState.status === "error" || locationState.status === "denied" ? "text-red-500" : "text-green-600"}`}>
                              {locationState.message}
                            </p>
                          )}
                        </div>
                        <div className="relative">
                          <MapPin className="absolute left-3 top-3 text-gray-400 pointer-events-none" size={15} />
                          <textarea
                            value={draftProfile.address}
                            onChange={(e) => setDraftProfile({ ...draftProfile, address: e.target.value })}
                            placeholder="e.g. Flat 4B, Green Valley, Tech Park Road, Hyderabad, Telangana - 500081"
                            rows={4}
                            className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1a6b3c]/30 focus:border-[#1a6b3c] outline-none transition-colors resize-none text-sm"
                          />
                        </div>
                      </Field>
                      <div className="flex gap-3 pt-2">
                        <button
                          type="submit"
                          disabled={isSaving}
                          className="flex items-center gap-2 bg-[#1a6b3c] hover:bg-[#14532d] text-white px-6 py-2.5 rounded-lg font-semibold transition-colors shadow-sm disabled:opacity-70 text-sm"
                        >
                          {isSaving ? <><Loader2 className="animate-spin" size={15} /> Saving...</> : <><Save size={15} /> Save Address</>}
                        </button>
                        <button type="button" onClick={handleCancel} disabled={isSaving}
                          className="flex items-center gap-2 text-gray-600 bg-gray-100 hover:bg-gray-200 px-6 py-2.5 rounded-lg font-semibold transition-colors text-sm"
                        >
                          <X size={15} /> Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            )}

            {/* ── Orders Tab ── */}
            {activeTab === "orders" && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="p-6 border-b border-gray-100">
                  <h2 className="text-xl font-bold text-gray-900">My Orders</h2>
                  <p className="text-sm text-gray-500 mt-0.5">Your recent purchases.</p>
                </div>
                <div className="p-10 text-center">
                  <Package size={40} className="mx-auto text-gray-300 mb-3" />
                  <p className="text-gray-500 mb-4">View your order history.</p>
                  <Link
                    href="/my-orders"
                    className="inline-flex items-center gap-2 bg-[#1a6b3c] text-white text-sm font-semibold px-5 py-2.5 rounded-lg hover:bg-[#14532d] transition-colors"
                  >
                    View All Orders
                  </Link>
                </div>
              </div>
            )}

          </main>
        </div>
      </div>
    </div>
  );
}

export default withAuth(ProfilePage);
