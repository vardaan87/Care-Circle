import { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import CauseCard from "../components/CauseCard";

const charitiesUrl = "http://localhost:3000/charities";

const Causes = () => {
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
              "Could not load approved charities. Please try again.",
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
    <main className="navbar-font mx-auto max-w-6xl px-6 py-12 text-[#243b36]">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#a45a16]">
        Find a cause
      </p>
      <h1 className="mt-3 text-3xl font-semibold text-[#275c52] sm:text-4xl">
        Causes making a difference
      </h1>
      <p className="mt-3 max-w-2xl leading-7 text-[#71827b]">
        Browse approved charities and their projects. Choose a cause to learn
        more or donate directly to its work.
      </p>

      {isLoading ? (
        <p className="mt-10 text-[#71827b]">Loading approved charities...</p>
      ) : loadError ? (
        <div className="mt-10 rounded-xl border border-red-200 bg-red-50 p-5">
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
        <section className="mt-10 rounded-2xl border border-[#e2e9e3] bg-[#fffdf8] p-8 text-center">
          <h2 className="text-xl font-semibold text-[#275c52]">
            No approved charities yet
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-[#71827b]">
            Approved charities will appear here with their projects and
            donation options.
          </p>
          <Link
            className="mt-5 inline-block rounded-lg border border-[#275c52] px-4 py-2 font-medium text-[#275c52] transition hover:bg-[#eaf1ec]"
            to="/my-charities"
          >
            Register a charity
          </Link>
        </section>
      ) : (
        <section
          className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3"
          aria-label="Approved causes"
        >
          {charities.map((charity) => (
            <CauseCard charity={charity} key={charity.id} />
          ))}
        </section>
      )}
    </main>
  );
};

export default Causes;
