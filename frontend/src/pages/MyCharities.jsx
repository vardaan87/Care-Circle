import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import getCharityImageUrl from "../utils/charityImageUrl";

const charitiesUrl = "http://localhost:3000/charities";
const emptyApplication = {
  name: "",
  registrationNumber: "",
  description: "",
  contactEmail: "",
  phone: "",
  address: "",
};

const statusClassNames = {
  pending: "bg-amber-100 text-amber-800",
  approved: "bg-emerald-100 text-emerald-800",
  rejected: "bg-red-100 text-red-800",
};

const MyCharities = ({ token, onLogout }) => {
  const [charities, setCharities] = useState([]);
  const [application, setApplication] = useState(emptyApplication);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [editingId, setEditingId] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const imageInputRef = useRef(null);

  useEffect(() => {
    let isCurrent = true;

    const loadCharities = async () => {
      try {
        const response = await axios.get(`${charitiesUrl}/mine`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (isCurrent) {
          setCharities(response.data.charities);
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
            "Could not load your charities. Please try again.";
          setLoadError(message);
          toast.error(message);
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    };

    loadCharities();

    return () => {
      isCurrent = false;
    };
  }, [loadAttempt, onLogout, token]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setApplication((current) => ({ ...current, [name]: value }));
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0] || null;
    if (file && file.size > 5 * 1024 * 1024) {
      toast.error("Charity images must be 5 MB or smaller.");
      event.target.value = "";
      setImageFile(null);
      return;
    }

    setImageFile(file);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSaving(true);

    try {
      const url = editingId
        ? `${charitiesUrl}/${editingId}`
        : charitiesUrl;
      const formData = new FormData();
      Object.entries(application).forEach(([field, value]) => {
        formData.append(field, value);
      });
      if (imageFile) {
        formData.append("image", imageFile);
      }

      const response = editingId
        ? await axios.put(url, formData, {
            headers: { Authorization: `Bearer ${token}` },
          })
        : await axios.post(charitiesUrl, formData, {
            headers: { Authorization: `Bearer ${token}` },
          });

      toast.success(response.data.message);
      setApplication(emptyApplication);
      setEditingId(null);
      setImageFile(null);
      if (imageInputRef.current) {
        imageInputRef.current.value = "";
      }
      setLoadAttempt((attempt) => attempt + 1);
    } catch (error) {
      if (error.response?.status === 401) {
        onLogout("/login");
      } else {
        toast.error(
          error.response?.data?.message ||
            "Could not submit the charity. Please try again.",
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  const editRejectedApplication = (charity) => {
    setApplication({
      name: charity.name,
      registrationNumber: charity.registrationNumber,
      description: charity.description,
      contactEmail: charity.contactEmail,
      phone: charity.phone,
      address: charity.address,
    });
    setImageFile(null);
    if (imageInputRef.current) {
      imageInputRef.current.value = "";
    }
    setEditingId(charity.id);
  };

  return (
    <main className="navbar-font mx-auto max-w-5xl px-6 py-12 text-[#243b36]">
      <h1 className="text-3xl font-semibold text-[#275c52]">My charities</h1>
      <p className="mt-2 text-[#71827b]">
        Register a charity and track its admin approval status.
      </p>

      {isLoading ? (
        <p className="mt-8 text-[#71827b]">Loading your charities...</p>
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
        <>
          <section className="mt-8 space-y-4" aria-label="Your charity applications">
            {charities.length === 0 ? (
              <p className="rounded-xl border border-[#e2e9e3] bg-[#fffdf8] p-5 text-[#71827b]">
                You haven’t registered a charity yet.
              </p>
            ) : (
              charities.map((charity) => (
                <article
                  className="rounded-xl border border-[#e2e9e3] bg-[#fffdf8] p-5 shadow-sm"
                  key={charity.id}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-xl font-semibold text-[#275c52]">
                      {charity.name}
                    </h2>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusClassNames[charity.status]}`}
                    >
                      {charity.status}
                    </span>
                  </div>
                  {charity.imageUrl && (
                    <img
                      className="mt-4 h-40 w-full rounded-lg object-cover sm:max-w-sm"
                      src={getCharityImageUrl(charity.imageUrl)}
                      alt={`${charity.name} charity`}
                    />
                  )}
                  <p className="mt-2 text-sm text-[#52645d]">
                    Registration number: {charity.registrationNumber}
                  </p>
                  <p className="mt-2 line-clamp-2 whitespace-pre-wrap break-words text-sm text-[#71827b]">
                    {charity.description}
                  </p>
                  {charity.reviewNote && (
                    <p className="mt-3 rounded-lg bg-[#f3f6f1] p-3 text-sm text-[#52645d]">
                      Admin note: {charity.reviewNote}
                    </p>
                  )}
                  {charity.status === "approved" && (
                    <div className="mt-4 flex flex-wrap gap-3">
                      <Link
                        className="inline-block rounded-lg border border-[#275c52] px-4 py-2 text-sm font-medium text-[#275c52] transition hover:bg-[#eaf1ec]"
                        to={`/my-charities/${charity.id}/manage`}
                      >
                        Manage profile &amp; projects
                      </Link>
                      <Link
                        className="inline-block rounded-lg border border-[#d5e0d9] px-4 py-2 text-sm font-medium text-[#52645d] transition hover:bg-[#f3f6f1]"
                        to={`/charities/${charity.id}/updates`}
                      >
                        View public impact updates
                      </Link>
                    </div>
                  )}
                  {charity.status === "pending" && (
                    <p className="mt-4 text-sm text-[#71827b]">
                      Profile and project management will be available after
                      your charity is approved.
                    </p>
                  )}
                  {charity.status === "rejected" && (
                    <button
                      className="mt-4 rounded-lg border border-[#275c52] px-4 py-2 text-sm font-medium text-[#275c52] transition hover:bg-[#eaf1ec]"
                      type="button"
                      onClick={() => editRejectedApplication(charity)}
                    >
                      Edit and resubmit
                    </button>
                  )}
                </article>
              ))
            )}
          </section>

          <form
            className="mt-8 flex max-w-2xl flex-col gap-5 rounded-2xl border border-[#e2e9e3] bg-[#fffdf8] p-6 shadow-sm"
            onSubmit={handleSubmit}
          >
            <h2 className="text-xl font-semibold text-[#275c52]">
              {editingId ? "Update rejected application" : "Register a charity"}
            </h2>

            <label className="flex flex-col gap-2 text-sm font-medium text-[#52645d]">
              Charity name
              <input
                className="rounded-lg border border-[#d5e0d9] bg-white px-4 py-3 text-[#243b36] outline-none focus:border-[#4f8a78] focus:ring-2 focus:ring-[#4f8a78]/20"
                name="name"
                value={application.name}
                onChange={handleChange}
                maxLength={150}
                required
              />
            </label>

            <label className="flex flex-col gap-2 text-sm font-medium text-[#52645d]">
              Registration number
              <input
                className="rounded-lg border border-[#d5e0d9] bg-white px-4 py-3 text-[#243b36] outline-none focus:border-[#4f8a78] focus:ring-2 focus:ring-[#4f8a78]/20"
                name="registrationNumber"
                value={application.registrationNumber}
                onChange={handleChange}
                maxLength={100}
                required
              />
            </label>

            <label className="flex flex-col gap-2 text-sm font-medium text-[#52645d]">
              Description
              <textarea
                className="min-h-28 resize-none rounded-lg border border-[#d5e0d9] bg-white px-4 py-3 text-[#243b36] outline-none focus:border-[#4f8a78] focus:ring-2 focus:ring-[#4f8a78]/20"
                name="description"
                value={application.description}
                onChange={handleChange}
                maxLength={5000}
                required
              />
            </label>

            <label className="flex flex-col gap-2 text-sm font-medium text-[#52645d]">
              Charity image {editingId ? "(optional replacement)" : ""}
              <input
                ref={imageInputRef}
                className="rounded-lg border border-[#d5e0d9] bg-white px-4 py-3 text-sm text-[#243b36] file:mr-4 file:rounded-md file:border-0 file:bg-[#edf4ee] file:px-3 file:py-2 file:font-medium file:text-[#275c52]"
                type="file"
                name="image"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageChange}
                required={!editingId}
              />
              <span className="text-xs font-normal text-[#71827b]">
                JPG, PNG, or WEBP; maximum 5 MB.
              </span>
            </label>

            <label className="flex flex-col gap-2 text-sm font-medium text-[#52645d]">
              Contact email
              <input
                className="rounded-lg border border-[#d5e0d9] bg-white px-4 py-3 text-[#243b36] outline-none focus:border-[#4f8a78] focus:ring-2 focus:ring-[#4f8a78]/20"
                type="email"
                name="contactEmail"
                value={application.contactEmail}
                onChange={handleChange}
                maxLength={100}
                required
              />
            </label>

            <label className="flex flex-col gap-2 text-sm font-medium text-[#52645d]">
              Contact phone
              <input
                className="rounded-lg border border-[#d5e0d9] bg-white px-4 py-3 text-[#243b36] outline-none focus:border-[#4f8a78] focus:ring-2 focus:ring-[#4f8a78]/20"
                type="tel"
                name="phone"
                value={application.phone}
                onChange={handleChange}
                maxLength={20}
                required
              />
            </label>

            <label className="flex flex-col gap-2 text-sm font-medium text-[#52645d]">
              Address
              <textarea
                className="min-h-24 resize-none rounded-lg border border-[#d5e0d9] bg-white px-4 py-3 text-[#243b36] outline-none focus:border-[#4f8a78] focus:ring-2 focus:ring-[#4f8a78]/20"
                name="address"
                value={application.address}
                onChange={handleChange}
                maxLength={500}
                required
              />
            </label>

            <div className="flex flex-wrap gap-3">
              <button
                className="rounded-lg bg-[#275c52] px-5 py-3 font-medium text-white transition hover:bg-[#1e493f] disabled:cursor-not-allowed disabled:opacity-60"
                type="submit"
                disabled={isSaving}
              >
                {isSaving
                  ? "Submitting..."
                  : editingId
                    ? "Resubmit for review"
                    : "Submit for approval"}
              </button>
              {editingId && (
                <button
                  className="rounded-lg border border-[#d5e0d9] px-5 py-3 font-medium text-[#52645d] transition hover:bg-[#f3f6f1]"
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setApplication(emptyApplication);
                    setImageFile(null);
                    if (imageInputRef.current) {
                      imageInputRef.current.value = "";
                    }
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </>
      )}
    </main>
  );
};

export default MyCharities;
