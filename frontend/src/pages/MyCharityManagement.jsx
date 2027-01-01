import { useEffect, useState } from "react";
import axios from "axios";
import { Link, useParams } from "react-router-dom";
import { toast } from "react-toastify";

const charitiesUrl = "http://localhost:3000/charities";
const emptyProject = { name: "", description: "", donationGoal: "" };

const formatGoal = (goal) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(Number(goal));

const MyCharityManagement = ({ token, onLogout }) => {
  const { charityId } = useParams();
  const [charity, setCharity] = useState(null);
  const [profile, setProfile] = useState({
    name: "",
    registrationNumber: "",
    description: "",
    contactEmail: "",
    phone: "",
    address: "",
  });
  const [projects, setProjects] = useState([]);
  const [projectForm, setProjectForm] = useState(emptyProject);
  const [editingProjectId, setEditingProjectId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingProject, setIsSavingProject] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    const headers = { Authorization: `Bearer ${token}` };

    const loadCharity = async () => {
      try {
        const [profileResponse, projectResponse] = await Promise.all([
          axios.get(`${charitiesUrl}/mine/${charityId}`, { headers }),
          axios.get(`${charitiesUrl}/mine/${charityId}/projects`, { headers }),
        ]);

        if (isCurrent) {
          const currentCharity = profileResponse.data.charity;
          setCharity(currentCharity);
          setProfile({
            name: currentCharity.name,
            registrationNumber: currentCharity.registrationNumber,
            description: currentCharity.description,
            contactEmail: currentCharity.contactEmail,
            phone: currentCharity.phone,
            address: currentCharity.address,
          });
          setProjects(projectResponse.data.projects);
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
            "Could not load charity details. Please try again.";
          setLoadError(message);
          toast.error(message);
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    };

    loadCharity();

    return () => {
      isCurrent = false;
    };
  }, [charityId, loadAttempt, onLogout, token]);

  const handleProfileChange = (event) => {
    const { name, value } = event.target;
    setProfile((current) => ({ ...current, [name]: value }));
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setIsSavingProfile(true);

    try {
      const response = await axios.patch(
        `${charitiesUrl}/mine/${charityId}/profile`,
        profile,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      setCharity(response.data.charity);
      setProfile({
        name: response.data.charity.name,
        registrationNumber: response.data.charity.registrationNumber,
        description: response.data.charity.description,
        contactEmail: response.data.charity.contactEmail,
        phone: response.data.charity.phone,
        address: response.data.charity.address,
      });
      toast.success(response.data.message);
    } catch (error) {
      if (error.response?.status === 401) {
        onLogout("/login");
      } else {
        toast.error(
          error.response?.data?.message ||
            "Could not update the charity profile.",
        );
      }
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleProjectChange = (event) => {
    const { name, value } = event.target;
    setProjectForm((current) => ({ ...current, [name]: value }));
  };

  const saveProject = async (event) => {
    event.preventDefault();
    setIsSavingProject(true);

    const project = {
      ...projectForm,
      donationGoal: Number(projectForm.donationGoal),
    };
    const projectUrl = `${charitiesUrl}/mine/${charityId}/projects`;

    try {
      const response = editingProjectId
        ? await axios.patch(`${projectUrl}/${editingProjectId}`, project, {
            headers: { Authorization: `Bearer ${token}` },
          })
        : await axios.post(projectUrl, project, {
            headers: { Authorization: `Bearer ${token}` },
          });
      const savedProject = response.data.project;

      setProjects((current) =>
        editingProjectId
          ? current.map((item) =>
              item.id === savedProject.id ? savedProject : item,
            )
          : [savedProject, ...current],
      );
      setProjectForm(emptyProject);
      setEditingProjectId(null);
      toast.success(response.data.message);
    } catch (error) {
      if (error.response?.status === 401) {
        onLogout("/login");
      } else {
        toast.error(
          error.response?.data?.message || "Could not save the project.",
        );
      }
    } finally {
      setIsSavingProject(false);
    }
  };

  const editProject = (project) => {
    setProjectForm({
      name: project.name,
      description: project.description,
      donationGoal: project.donationGoal,
    });
    setEditingProjectId(project.id);
  };

  if (isLoading) {
    return (
      <main className="navbar-font mx-auto max-w-5xl px-6 py-12 text-[#71827b]">
        Loading charity details...
      </main>
    );
  }

  if (loadError || !charity) {
    return (
      <main className="navbar-font mx-auto max-w-5xl px-6 py-12 text-[#243b36]">
        <p className="text-sm text-red-700">
          {loadError || "Charity details are unavailable."}
        </p>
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
      </main>
    );
  }

  return (
    <main className="navbar-font mx-auto max-w-5xl px-6 py-12 text-[#243b36]">
      <Link
        className="text-sm font-medium text-[#52645d] hover:text-[#275c52]"
        to="/my-charities"
      >
        &larr; My charities
      </Link>
      <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-[#275c52]">
            Manage {charity.name}
          </h1>
          <p className="mt-2 text-[#71827b]">
            Update your charity profile and projects.
          </p>
        </div>
        <Link
          className="rounded-lg border border-[#275c52] px-4 py-2 font-medium text-[#275c52] transition hover:bg-[#eaf1ec]"
          to={`/my-charities/${charityId}/impact`}
        >
          Manage impact updates
        </Link>
      </div>

      <form
        className="mt-8 flex max-w-2xl flex-col gap-5 rounded-2xl border border-[#e2e9e3] bg-[#fffdf8] p-6 shadow-sm"
        onSubmit={saveProfile}
      >
        <h2 className="text-xl font-semibold text-[#275c52]">
          Charity profile
        </h2>
        <label className="flex flex-col gap-2 text-sm font-medium text-[#52645d]">
          Charity name
          <input
            className="rounded-lg border border-[#d5e0d9] bg-white px-4 py-3 text-[#243b36] outline-none focus:border-[#4f8a78] focus:ring-2 focus:ring-[#4f8a78]/20"
            name="name"
            value={profile.name}
            onChange={handleProfileChange}
            maxLength={150}
            required
          />
        </label>
        <label className="flex flex-col gap-2 text-sm font-medium text-[#52645d]">
          Registration number
          <input
            className="rounded-lg border border-[#d5e0d9] bg-white px-4 py-3 text-[#243b36] outline-none focus:border-[#4f8a78] focus:ring-2 focus:ring-[#4f8a78]/20"
            name="registrationNumber"
            value={profile.registrationNumber}
            onChange={handleProfileChange}
            maxLength={100}
            required
          />
        </label>
        <label className="flex flex-col gap-2 text-sm font-medium text-[#52645d]">
          Description
          <textarea
            className="min-h-28 resize-none rounded-lg border border-[#d5e0d9] bg-white px-4 py-3 text-[#243b36] outline-none focus:border-[#4f8a78] focus:ring-2 focus:ring-[#4f8a78]/20"
            name="description"
            value={profile.description}
            onChange={handleProfileChange}
            maxLength={5000}
            required
          />
        </label>
        <label className="flex flex-col gap-2 text-sm font-medium text-[#52645d]">
          Contact email
          <input
            className="rounded-lg border border-[#d5e0d9] bg-white px-4 py-3 text-[#243b36] outline-none focus:border-[#4f8a78] focus:ring-2 focus:ring-[#4f8a78]/20"
            type="email"
            name="contactEmail"
            value={profile.contactEmail}
            onChange={handleProfileChange}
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
            value={profile.phone}
            onChange={handleProfileChange}
            maxLength={20}
            required
          />
        </label>
        <label className="flex flex-col gap-2 text-sm font-medium text-[#52645d]">
          Address
          <textarea
            className="min-h-24 resize-none rounded-lg border border-[#d5e0d9] bg-white px-4 py-3 text-[#243b36] outline-none focus:border-[#4f8a78] focus:ring-2 focus:ring-[#4f8a78]/20"
            name="address"
            value={profile.address}
            onChange={handleProfileChange}
            maxLength={500}
            required
          />
        </label>
        <button
          className="self-start rounded-lg bg-[#275c52] px-5 py-3 font-medium text-white transition hover:bg-[#1e493f] disabled:cursor-not-allowed disabled:opacity-60"
          type="submit"
          disabled={isSavingProfile}
        >
          {isSavingProfile ? "Saving..." : "Save profile"}
        </button>
      </form>

      <section className="mt-12">
        <h2 className="text-2xl font-semibold text-[#275c52]">Projects</h2>
        <div className="mt-5 space-y-4">
          {projects.length === 0 ? (
            <p className="rounded-xl border border-[#e2e9e3] bg-[#fffdf8] p-5 text-[#71827b]">
              No projects have been added yet.
            </p>
          ) : (
            projects.map((project) => (
              <article
                className="rounded-xl border border-[#e2e9e3] bg-[#fffdf8] p-5"
                key={project.id}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold text-[#275c52]">
                      {project.name}
                    </h3>
                    <p className="mt-1 text-sm font-medium text-[#52645d]">
                      Goal: {formatGoal(project.donationGoal)}
                    </p>
                  </div>
                  <button
                    className="rounded-lg border border-[#275c52] px-4 py-2 text-sm font-medium text-[#275c52] transition hover:bg-[#eaf1ec]"
                    type="button"
                    onClick={() => editProject(project)}
                  >
                    Edit project
                  </button>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm text-[#71827b]">
                  {project.description}
                </p>
              </article>
            ))
          )}
        </div>

        <form
          className="mt-6 flex max-w-2xl flex-col gap-5 rounded-2xl border border-[#e2e9e3] bg-[#fffdf8] p-6 shadow-sm"
          onSubmit={saveProject}
        >
          <h3 className="text-xl font-semibold text-[#275c52]">
            {editingProjectId ? "Edit project" : "Add a project"}
          </h3>
          <label className="flex flex-col gap-2 text-sm font-medium text-[#52645d]">
            Project name
            <input
              className="rounded-lg border border-[#d5e0d9] bg-white px-4 py-3 text-[#243b36] outline-none focus:border-[#4f8a78] focus:ring-2 focus:ring-[#4f8a78]/20"
              name="name"
              value={projectForm.name}
              onChange={handleProjectChange}
              maxLength={150}
              required
            />
          </label>
          <label className="flex flex-col gap-2 text-sm font-medium text-[#52645d]">
            Description
            <textarea
              className="min-h-24 resize-none rounded-lg border border-[#d5e0d9] bg-white px-4 py-3 text-[#243b36] outline-none focus:border-[#4f8a78] focus:ring-2 focus:ring-[#4f8a78]/20"
              name="description"
              value={projectForm.description}
              onChange={handleProjectChange}
              maxLength={5000}
              required
            />
          </label>
          <label className="flex flex-col gap-2 text-sm font-medium text-[#52645d]">
            Donation goal (INR)
            <input
              className="rounded-lg border border-[#d5e0d9] bg-white px-4 py-3 text-[#243b36] outline-none focus:border-[#4f8a78] focus:ring-2 focus:ring-[#4f8a78]/20"
              type="number"
              name="donationGoal"
              value={projectForm.donationGoal}
              onChange={handleProjectChange}
              min="0.01"
              max="9999999999.99"
              step="0.01"
              required
            />
          </label>
          <div className="flex flex-wrap gap-3">
            <button
              className="rounded-lg bg-[#275c52] px-5 py-3 font-medium text-white transition hover:bg-[#1e493f] disabled:cursor-not-allowed disabled:opacity-60"
              type="submit"
              disabled={isSavingProject}
            >
              {isSavingProject
                ? "Saving..."
                : editingProjectId
                  ? "Save project"
                  : "Add project"}
            </button>
            {editingProjectId && (
              <button
                className="rounded-lg border border-[#d5e0d9] px-5 py-3 font-medium text-[#52645d] transition hover:bg-[#f3f6f1]"
                type="button"
                onClick={() => {
                  setEditingProjectId(null);
                  setProjectForm(emptyProject);
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>
    </main>
  );
};

export default MyCharityManagement;
