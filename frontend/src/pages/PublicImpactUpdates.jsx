import { useEffect, useState } from "react";
import axios from "axios";
import { Link, useParams } from "react-router-dom";
import { toast } from "react-toastify";

const formatAmount = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(Number(amount));

const PublicImpactUpdates = () => {
  const { charityId } = useParams();
  const [updates, setUpdates] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;

    const loadUpdates = async () => {
      try {
        const response = await axios.get(
          `http://localhost:3000/charities/${charityId}/updates`,
        );
        if (isCurrent) {
          setUpdates(response.data.updates);
          setLoadError("");
        }
      } catch (error) {
        if (!isCurrent) {
          return;
        }

        const message =
          error.response?.data?.message ||
          "Could not load impact updates. Please try again.";
        setLoadError(message);
        toast.error(message);
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    };

    loadUpdates();

    return () => {
      isCurrent = false;
    };
  }, [charityId, loadAttempt]);

  return (
    <main className="navbar-font mx-auto max-w-5xl px-6 py-12 text-[#243b36]">
      <Link
        className="text-sm font-medium text-[#52645d] hover:text-[#275c52]"
        to="/causes"
      >
        &larr; Causes
      </Link>
      <h1 className="mt-5 text-3xl font-semibold text-[#275c52]">
        Charity impact updates
      </h1>
      <p className="mt-2 text-[#71827b]">
        Updates from this charity about its work and use of donations.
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
      ) : updates.length === 0 ? (
        <p className="mt-8 rounded-xl border border-[#e2e9e3] bg-[#fffdf8] p-6 text-[#71827b]">
          This charity has not posted any impact updates yet.
        </p>
      ) : (
        <section
          className="mt-8 space-y-4"
          aria-label="Public charity impact updates"
        >
          {updates.map((update) => (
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
            </article>
          ))}
        </section>
      )}
    </main>
  );
};

export default PublicImpactUpdates;
