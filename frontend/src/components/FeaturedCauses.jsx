import { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import CauseCard from "./CauseCard";

const charitiesUrl = "http://localhost:3000/charities";
const featuredCauseCount = 6;

const FeaturedCauses = () => {
  const [charities, setCharities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;

    const loadCharities = async () => {
      try {
        const response = await axios.get(charitiesUrl);
        if (isCurrent) {
          setCharities(response.data.charities);
          setLoadError("");
        }
      } catch (error) {
        if (isCurrent) {
          setLoadError(
            error.response?.data?.message ||
              "Could not load approved causes. Please try again.",
          );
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
  }, [loadAttempt]);

  const retryLoading = () => {
    setLoadError("");
    setIsLoading(true);
    setLoadAttempt((attempt) => attempt + 1);
  };

  return (
    <section className="bg-[#fffdf8] px-6 pt-6 pb-14 sm:pt-8 sm:pb-16">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#a45a16]">
              Make a difference
            </p>
            <h2 className="mt-2 text-3xl font-semibold text-[#275c52]">
              Explore causes
            </h2>
            <p className="mt-2 max-w-2xl leading-7 text-[#71827b]">
              Support approved charities and the projects they care for.
            </p>
          </div>
          {charities.length > featuredCauseCount && (
            <Link
              className="shrink-0 self-start rounded-lg border border-[#275c52] px-5 py-3 text-center font-medium text-[#275c52] transition hover:bg-[#eaf1ec] sm:self-auto"
              to="/causes"
            >
              Explore More Causes
            </Link>
          )}
        </div>

        {isLoading ? (
          <p className="mt-8 text-[#71827b]">Loading causes...</p>
        ) : loadError ? (
          <div className="mt-8 rounded-xl border border-red-200 bg-red-50 p-5">
            <p className="text-sm text-red-700">{loadError}</p>
            <button
              className="mt-4 rounded-lg border border-[#275c52] px-4 py-2 text-sm font-medium text-[#275c52]"
              type="button"
              onClick={retryLoading}
            >
              Try again
            </button>
          </div>
        ) : charities.length === 0 ? (
          <p className="mt-8 rounded-xl border border-[#e2e9e3] bg-[#edf4ee] p-5 text-[#71827b]">
            There are no approved causes yet. Please check back soon.
          </p>
        ) : (
          <div
            className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3 xl:grid-cols-4"
            aria-label="Featured causes"
          >
            {charities.slice(0, featuredCauseCount).map((charity) => (
              <CauseCard charity={charity} key={charity.id} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default FeaturedCauses;
