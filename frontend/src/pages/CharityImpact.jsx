import { useEffect, useState } from "react";
import axios from "axios";
import { Link, useParams } from "react-router-dom";
import { toast } from "react-toastify";

const charitiesUrl = "http://localhost:3000/charities";
const emptyUpdate = {
  title: "",
  content: "",
  projectId: "",
  amountSpent: "",
};

const formatAmount = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(Number(amount));

const CharityImpact = ({ token, onLogout }) => {
  const { charityId } = useParams();
  const [updates, setUpdates] = useState([]);
  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState(emptyUpdate);
  const [editingId, setEditingId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    const impactUrl = `${charitiesUrl}/mine/${charityId}/updates`;
    const projectsUrl = `${charitiesUrl}/mine/${charityId}/projects`;

    const loadImpactData = async () => {
      try {
        const [updatesResponse, projectsResponse] = await Promise.all([
          axios.get(impactUrl, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          axios.get(projectsUrl, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        if (isCurrent) {
          setUpdates(updatesResponse.data.updates);
          setProjects(projectsResponse.data.projects);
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
            "Could not load impact updates. Please try again.";
          setLoadError(message);
          toast.error(message);
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    };

    loadImpactData();

    return () => {
      isCurrent = false;
    };
  }, [charityId, loadAttempt, onLogout, token]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSaving(true);

    const update = {
      ...form,
      projectId: form.projectId || null,
      amountSpent: form.amountSpent === "" ? null : Number(form.amountSpent),
    };
    const url = `${charitiesUrl}/mine/${charityId}/updates`;

    try {
      const response = editingId
        ? await axios.patch(`${url}/${editingId}`, update, {
            headers: { Authorization: `Bearer ${token}` },
          })
        : await axios.post(url, update, {
            headers: { Authorization: `Bearer ${token}` },
          });

      if (response.data.notificationWarning) {
        toast.warning(response.data.message);
      } else {
        toast.success(response.data.message);
      }
      setForm(emptyUpdate);
      setEditingId(null);
      setIsLoading(true);
      setLoadAttempt((attempt) => attempt + 1);
    } catch (error) {
      if (error.response?.status === 401) {
        onLogout("/login");
      } else {
        toast.error(
          error.response?.data?.message ||
            "Could not save the impact update. Please try again.",
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  const editUpdate = (update) => {
    setForm({
      title: update.title,
      content: update.content,
      projectId: update.projectId || "",
      amountSpent: update.amountSpent ?? "",
    });
    setEditingId(update.id);
  };

  return (
    <main className="navbar-font mx-auto max-w-5xl px-6 py-12 text-[#243b36]">
      <Link
        className="text-sm font-medium text-[#52645d] hover:text-[#275c52]"
        to="/my-charities"
      >
        &larr; My charities
      </Link>
      <h1 className="mt-5 text-3xl font-semibold text-[#275c52]">
        Impact updates
      </h1>
      <p className="mt-2 text-[#71827b]">
        Share progress and explain how donations are being used.
      </p>

      {isLoading ? (
        <p className="mt-8 text-[#71827b]">Loading impact updates...</p>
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
          <section className="mt-8 space-y-4" aria-label="Published impact updates">
            {updates.length === 0 ? (
              <p className="rounded-xl border border-[#e2e9e3] bg-[#fffdf8] p-5 text-[#71827b]">
                No impact updates have been published yet.
              </p>
            ) : (
              updates.map((update) => (
                <article
                  className="rounded-xl border border-[#e2e9e3] bg-[#fffdf8] p-5 shadow-sm"
                  key={update.id}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-semibold text-[#275c52]">
                        {update.title}
                      </h2>
                      <p className="mt-1 text-sm text-[#71827b]">
                        {new Date(update.createdAt).toLocaleDateString("en-IN")}
                        {update.project && ` · ${update.project.name}`}
                      </p>
                    </div>
                    {update.amountSpent !== null &&
                      update.amountSpent !== undefined && (
                        <span className="font-semibold text-[#275c52]">
                          Spent {formatAmount(update.amountSpent)}
                        </span>
                      )}
                  </div>
                  <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-[#52645d]">
                    {update.content}
                  </p>
                  <button
                    className="mt-4 rounded-lg border border-[#275c52] px-4 py-2 text-sm font-medium text-[#275c52] transition hover:bg-[#eaf1ec]"
                    type="button"
                    onClick={() => editUpdate(update)}
                  >
                    Edit update
                  </button>
                </article>
              ))
            )}
          </section>

          <form
            className="mt-8 flex max-w-2xl flex-col gap-5 rounded-2xl border border-[#e2e9e3] bg-[#fffdf8] p-6 shadow-sm"
            onSubmit={handleSubmit}
          >
            <h2 className="text-xl font-semibold text-[#275c52]">
              {editingId ? "Edit impact update" : "Publish an impact update"}
            </h2>

            <label className="flex flex-col gap-2 text-sm font-medium text-[#52645d]">
              Title
              <input
                className="rounded-lg border border-[#d5e0d9] bg-white px-4 py-3 text-[#243b36] outline-none focus:border-[#4f8a78] focus:ring-2 focus:ring-[#4f8a78]/20"
                name="title"
                value={form.title}
                onChange={handleChange}
                maxLength={150}
                required
              />
            </label>

            <label className="flex flex-col gap-2 text-sm font-medium text-[#52645d]">
              Update
              <textarea
                className="min-h-32 resize-none rounded-lg border border-[#d5e0d9] bg-white px-4 py-3 text-[#243b36] outline-none focus:border-[#4f8a78] focus:ring-2 focus:ring-[#4f8a78]/20"
                name="content"
                value={form.content}
                onChange={handleChange}
                maxLength={10000}
                required
              />
            </label>

            <label className="flex flex-col gap-2 text-sm font-medium text-[#52645d]">
              Related project (optional)
              <select
                className="rounded-lg border border-[#d5e0d9] bg-white px-4 py-3 text-[#243b36] outline-none focus:border-[#4f8a78] focus:ring-2 focus:ring-[#4f8a78]/20"
                name="projectId"
                value={form.projectId}
                onChange={handleChange}
              >
                <option value="">General charity update</option>
                {projects.map((project) => (
                  <option value={project.id} key={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-2 text-sm font-medium text-[#52645d]">
              Amount spent in INR (optional)
              <input
                className="rounded-lg border border-[#d5e0d9] bg-white px-4 py-3 text-[#243b36] outline-none focus:border-[#4f8a78] focus:ring-2 focus:ring-[#4f8a78]/20"
                type="number"
                name="amountSpent"
                value={form.amountSpent}
                onChange={handleChange}
                min="0"
                max="9999999999.99"
                step="0.01"
              />
            </label>

            <div className="flex flex-wrap gap-3">
              <button
                className="rounded-lg bg-[#275c52] px-5 py-3 font-medium text-white transition hover:bg-[#1e493f] disabled:cursor-not-allowed disabled:opacity-60"
                type="submit"
                disabled={isSaving}
              >
                {isSaving
                  ? "Saving..."
                  : editingId
                    ? "Save update"
                    : "Publish update"}
              </button>
              {editingId && (
                <button
                  className="rounded-lg border border-[#d5e0d9] px-5 py-3 font-medium text-[#52645d] transition hover:bg-[#f3f6f1]"
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setForm(emptyUpdate);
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

export default CharityImpact;
