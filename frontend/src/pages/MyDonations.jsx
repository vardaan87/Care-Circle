import { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";

const donationsUrl = "http://localhost:3000/auth/donations";

const formatDonationAmount = (amount, currency) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: currency || "INR",
  }).format(Number(amount));

const MyDonations = ({ token, onLogout }) => {
  const [donations, setDonations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;

    const loadDonations = async () => {
      try {
        const response = await axios.get(donationsUrl, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (isCurrent) {
          setDonations(response.data.donations);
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
            "Could not load donation history. Please try again.";
          setLoadError(message);
          toast.error(message);
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    };

    loadDonations();

    return () => {
      isCurrent = false;
    };
  }, [loadAttempt, onLogout, token]);

  const downloadReceipt = async (donationId) => {
    setDownloadingId(donationId);

    try {
      const response = await axios.get(
        `${donationsUrl}/${donationId}/receipt`,
        {
          headers: { Authorization: `Bearer ${token}` },
          responseType: "blob",
        },
      );
      const downloadUrl = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = `carecircle-receipt-${donationId}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
    } catch (error) {
      if (error.response?.status === 401) {
        onLogout("/login");
      } else {
        toast.error(
          error.response?.status === 404
            ? "Donation receipt not found."
            : "Could not download the donation receipt.",
        );
      }
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <main className="navbar-font mx-auto max-w-5xl px-6 py-12 text-[#243b36]">
      <h1 className="text-3xl font-semibold text-[#275c52]">My donations</h1>
      <p className="mt-2 text-[#71827b]">
        Your past donations will appear here.
      </p>

      {isLoading ? (
        <p className="mt-8 text-[#71827b]">Loading donation history...</p>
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
      ) : donations.length === 0 ? (
        <p className="mt-8 rounded-xl border border-[#e2e9e3] bg-[#fffdf8] p-6 text-[#71827b]">
          You don’t have any donations yet.
        </p>
      ) : (
        <>
          <div className="mt-8 hidden overflow-x-auto rounded-xl border border-[#e2e9e3] bg-[#fffdf8] sm:block">
            <table className="w-full min-w-lg text-left text-sm">
              <thead className="border-b border-[#e2e9e3] text-[#52645d]">
                <tr>
                  <th className="px-6 py-4 font-semibold">Cause</th>
                  <th className="px-6 py-4 font-semibold">Date</th>
                  <th className="px-6 py-4 text-right font-semibold">Amount</th>
                  <th className="px-6 py-4 text-right font-semibold">Receipt</th>
                </tr>
              </thead>
              <tbody>
                {donations.map((donation) => (
                  <tr
                    className="border-b border-[#e2e9e3] last:border-0"
                    key={donation.id}
                  >
                    <td className="px-6 py-4 font-medium">
                      {donation.causeName}
                    </td>
                    <td className="px-6 py-4 text-[#71827b]">
                      {new Date(donation.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right font-semibold text-[#275c52]">
                      {formatDonationAmount(
                        donation.amount,
                        donation.currency,
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        className="rounded-lg border border-[#275c52] px-3 py-2 text-sm font-medium text-[#275c52] transition hover:bg-[#eaf1ec] disabled:cursor-not-allowed disabled:opacity-60"
                        type="button"
                        onClick={() => downloadReceipt(donation.id)}
                        disabled={downloadingId === donation.id}
                      >
                        {downloadingId === donation.id
                          ? "Preparing..."
                          : "Download"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-8 grid gap-3 sm:hidden">
            {donations.map((donation) => (
              <article
                className="rounded-xl border border-[#e2e9e3] bg-[#fffdf8] p-4"
                key={donation.id}
              >
                <h2 className="break-words font-semibold text-[#275c52]">
                  {donation.causeName}
                </h2>
                <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#71827b]">
                      {new Date(donation.createdAt).toLocaleDateString()}
                    </p>
                    <p className="mt-1 font-semibold text-[#243b36]">
                      {formatDonationAmount(
                        donation.amount,
                        donation.currency,
                      )}
                    </p>
                  </div>
                  <button
                    className="rounded-lg border border-[#275c52] px-3 py-2 text-sm font-medium text-[#275c52] transition hover:bg-[#eaf1ec] disabled:cursor-not-allowed disabled:opacity-60"
                    type="button"
                    onClick={() => downloadReceipt(donation.id)}
                    disabled={downloadingId === donation.id}
                  >
                    {downloadingId === donation.id ? "Preparing..." : "Receipt"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </main>
  );
};

export default MyDonations;
