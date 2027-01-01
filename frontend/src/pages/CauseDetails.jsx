import { useEffect, useState } from "react";
import axios from "axios";
import { Link, useParams } from "react-router-dom";
import getCharityImageUrl from "../utils/charityImageUrl";

const charitiesUrl = "http://localhost:3000/charities";

const formatGoal = (amount, currency = "INR") =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(amount));

const CauseDetails = () => {
  const { charityId } = useParams();
  const [charity, setCharity] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;

    const loadCharity = async () => {
      try {
        const response = await axios.get(`${charitiesUrl}/${charityId}`);
        if (isCurrent) {
          setCharity(response.data.charity);
          setLoadError("");
        }
      } catch (error) {
        if (isCurrent) {
          setLoadError(
            error.response?.data?.message ||
              "Could not load this cause. Please try again.",
          );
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
  }, [charityId, loadAttempt]);

  const retryLoading = () => {
    setLoadError("");
    setIsLoading(true);
    setLoadAttempt((attempt) => attempt + 1);
  };

  if (isLoading) {
    return (
      <main className="navbar-font mx-auto max-w-5xl px-6 py-12 text-[#71827b]">
        Loading cause...
      </main>
    );
  }

  if (loadError || !charity) {
    return (
      <main className="navbar-font mx-auto max-w-5xl px-6 py-12">
        <p className="text-red-700">
          {loadError || "This approved charity could not be found."}
        </p>
        {loadError && (
          <button
            className="mt-4 rounded-lg border border-[#275c52] px-4 py-2 text-sm font-medium text-[#275c52]"
            type="button"
            onClick={retryLoading}
          >
            Try again
          </button>
        )}
        <Link
          className="mt-5 block text-sm font-semibold text-[#275c52] underline underline-offset-4"
          to="/causes"
        >
          Back to causes
        </Link>
      </main>
    );
  }

  return (
    <main className="navbar-font mx-auto max-w-4xl px-6 py-12 text-[#243b36]">
      <Link
        className="text-sm font-semibold text-[#275c52] underline underline-offset-4"
        to="/causes"
      >
        &larr; All causes
      </Link>
      <article className="mt-6 overflow-hidden rounded-2xl border border-[#e2e9e3] bg-[#fffdf8] shadow-sm">
        {charity.imageUrl ? (
          <img
            className="aspect-[16/9] w-full bg-[#edf4ee] object-cover"
            src={getCharityImageUrl(charity.imageUrl)}
            alt={charity.name}
          />
        ) : (
          <div className="flex h-56 items-center justify-center bg-[#edf4ee] px-6 text-center text-2xl font-semibold text-[#52766d]">
            {charity.name}
          </div>
        )}
        <div className="p-6 sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[#a45a16]">
            Approved charity
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-[#275c52] sm:text-4xl">
            {charity.name}
          </h1>
          <p className="mt-4 whitespace-pre-wrap break-words leading-7 text-[#71827b]">
            {charity.description}
          </p>
          <Link
            className="mt-6 inline-flex rounded-lg bg-[#275c52] px-5 py-3 font-medium text-white transition hover:bg-[#1e493f]"
            to={`/donate?charityId=${charity.id}`}
          >
            Donate to this charity
          </Link>
        </div>
      </article>

      <section className="mt-10" aria-label="Charity projects">
        <h2 className="text-2xl font-semibold text-[#275c52]">
          Projects you can support
        </h2>
        {charity.projects?.length ? (
          <div className="mt-5 grid gap-5 md:grid-cols-2">
            {charity.projects.map((project) => (
              <article
                className="flex flex-col rounded-2xl border border-[#e2e9e3] bg-white p-5 shadow-sm"
                key={project.id}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <h3 className="text-lg font-semibold text-[#275c52]">
                    {project.name}
                  </h3>
                  <span className="text-sm font-semibold text-[#52645d]">
                    Goal {formatGoal(project.donationGoal, project.currency)}
                  </span>
                </div>
                <p className="mt-3 flex-1 whitespace-pre-wrap text-sm leading-6 text-[#71827b]">
                  {project.description}
                </p>
                <Link
                  className="mt-5 inline-flex justify-center rounded-lg border border-[#275c52] px-4 py-2.5 text-sm font-medium text-[#275c52] transition hover:bg-[#eaf1ec]"
                  to={`/donate?charityId=${charity.id}&projectId=${project.id}`}
                >
                  Donate to this project
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-4 rounded-xl border border-[#e2e9e3] bg-[#fffdf8] p-5 text-[#71827b]">
            This charity has no listed projects yet. You can still support its
            general work using the donate button above.
          </p>
        )}
      </section>
    </main>
  );
};

export default CauseDetails;
