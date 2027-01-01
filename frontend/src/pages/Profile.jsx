import { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";

const profileUrl = "http://localhost:3000/auth/profile";

const Profile = ({ token, onLogout }) => {
  const [profile, setProfile] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;

    const loadProfile = async () => {
      try {
        const response = await axios.get(profileUrl, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (isCurrent) {
          setProfile({
            name: response.data.user.name,
            email: response.data.user.email,
            phone: response.data.user.phone ?? "",
            address: response.data.user.address ?? "",
          });
          setLoadError("");
        }
      } catch (error) {
        if (!isCurrent) {
          return;
        }

        if (error.response?.status === 401) {
          onLogout("/login");
        } else {
          const message =
            error.response?.data?.message ||
            "Could not load your profile. Please try again.";
          setLoadError(message);
          toast.error(message);
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      isCurrent = false;
    };
  }, [loadAttempt, onLogout, token]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setProfile((currentProfile) => ({
      ...currentProfile,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSaving(true);

    try {
      const response = await axios.put(profileUrl, profile, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setProfile({
        name: response.data.user.name,
        email: response.data.user.email,
        phone: response.data.user.phone ?? "",
        address: response.data.user.address ?? "",
      });
      toast.success(response.data.message);
    } catch (error) {
      if (error.response?.status === 401) {
        onLogout("/login");
      } else {
        toast.error(
          error.response?.data?.message ||
            "Could not update your profile. Please try again.",
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <main className="navbar-font mx-auto max-w-5xl px-6 py-12 text-[#243b36]">
      <h1 className="text-3xl font-semibold text-[#275c52]">My profile</h1>
      <p className="mt-2 text-[#71827b]">
        View and update your personal information.
      </p>

      {isLoading ? (
        <p className="mt-8 text-[#71827b]">Loading your profile...</p>
      ) : loadError ? (
        <div className="mt-8">
          <p className="text-sm text-red-700">{loadError}</p>
          <button
            className="mt-4 rounded-lg border border-[#275c52] px-4 py-2 font-medium text-[#275c52] transition hover:bg-[#eaf1ec]"
            type="button"
            onClick={() => {
              setLoadError("");
              setIsLoading(true);
              setLoadAttempt((attempt) => attempt + 1);
            }}
          >
            Try again
          </button>
        </div>
      ) : (
        <form
          className="mt-8 flex max-w-xl flex-col gap-5 rounded-2xl border border-[#e2e9e3] bg-[#fffdf8] p-6 shadow-sm"
          onSubmit={handleSubmit}
        >
          <label className="flex flex-col gap-2 text-sm font-medium text-[#52645d]">
            Name
            <input
              className="rounded-lg border border-[#d5e0d9] bg-white px-4 py-3 text-[#243b36] outline-none focus:border-[#4f8a78] focus:ring-2 focus:ring-[#4f8a78]/20"
              type="text"
              name="name"
              value={profile.name}
              onChange={handleChange}
              maxLength={50}
              required
            />
          </label>

          <label className="flex flex-col gap-2 text-sm font-medium text-[#52645d]">
            Email
            <input
              className="rounded-lg border border-[#d5e0d9] bg-white px-4 py-3 text-[#243b36] outline-none focus:border-[#4f8a78] focus:ring-2 focus:ring-[#4f8a78]/20"
              type="email"
              name="email"
              value={profile.email}
              onChange={handleChange}
              maxLength={100}
              required
            />
          </label>

          <label className="flex flex-col gap-2 text-sm font-medium text-[#52645d]">
            Phone
            <input
              className="rounded-lg border border-[#d5e0d9] bg-white px-4 py-3 text-[#243b36] outline-none focus:border-[#4f8a78] focus:ring-2 focus:ring-[#4f8a78]/20"
              type="tel"
              name="phone"
              value={profile.phone}
              onChange={handleChange}
              maxLength={20}
              placeholder="+91 98765 43210"
            />
          </label>

          <label className="flex flex-col gap-2 text-sm font-medium text-[#52645d]">
            Address
            <textarea
              className="min-h-24 resize-none rounded-lg border border-[#d5e0d9] bg-white px-4 py-3 text-[#243b36] outline-none focus:border-[#4f8a78] focus:ring-2 focus:ring-[#4f8a78]/20"
              name="address"
              value={profile.address}
              onChange={handleChange}
              maxLength={500}
              rows={4}
            />
          </label>

          <button
            className="mt-2 self-start rounded-lg bg-[#275c52] px-5 py-3 font-medium text-white transition hover:bg-[#1e493f] disabled:cursor-not-allowed disabled:opacity-60"
            type="submit"
            disabled={isSaving}
          >
            {isSaving ? "Saving..." : "Save changes"}
          </button>
        </form>
      )}
    </main>
  );
};

export default Profile;
