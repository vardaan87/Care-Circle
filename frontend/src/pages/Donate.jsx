import { useEffect, useState } from "react";
import axios from "axios";
import { Link, useSearchParams } from "react-router-dom";
import getCharityImageUrl from "../utils/charityImageUrl";

const charitiesUrl = "http://localhost:3000/charities";
const authUrl = "http://localhost:3000/auth";
let razorpayScriptPromise;

const loadRazorpayCheckout = () => {
  if (window.Razorpay) {
    return Promise.resolve(true);
  }
  if (!razorpayScriptPromise) {
    razorpayScriptPromise = new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => {
        razorpayScriptPromise = null;
        resolve(false);
      };
      document.body.appendChild(script);
    });
  }
  return razorpayScriptPromise;
};

const Donate = ({ token, onLogout }) => {
  const [searchParams] = useSearchParams();
  const [charities, setCharities] = useState([]);
  const [selectedCharityId, setSelectedCharityId] = useState(
    () => searchParams.get("charityId") || "",
  );
  const [selectedProjectId, setSelectedProjectId] = useState(
    () => searchParams.get("projectId") || "",
  );
  const [amount, setAmount] = useState("");
  const [isLoadingCharities, setIsLoadingCharities] = useState(true);
  const [isPaying, setIsPaying] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;

    const loadCharities = async () => {
      try {
        const response = await axios.get(charitiesUrl);
        if (isCurrent) {
          setCharities(response.data.charities);
          setLoadError("");
          const routeCharityId = searchParams.get("charityId");
          if (
            routeCharityId &&
            response.data.charities.some(
              (charity) => charity.id === routeCharityId,
            )
          ) {
            setSelectedCharityId(routeCharityId);
          }
        }
      } catch (error) {
        if (isCurrent) {
          setLoadError(
            error.response?.data?.message ||
              "Could not load approved charities.",
          );
        }
      } finally {
        if (isCurrent) {
          setIsLoadingCharities(false);
        }
      }
    };

    loadCharities();
    return () => {
      isCurrent = false;
    };
  }, [loadAttempt, searchParams]);

  const selectedCharity = charities.find(
    (charity) => charity.id === selectedCharityId,
  );
  const projects = selectedCharity?.projects || [];
  const selectedProject = projects.find(
    (project) => project.id === selectedProjectId,
  );
  const formattedAmount = amount
    ? new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
      }).format(Number(amount))
    : "";

  const handleCharityChange = (event) => {
    setSelectedCharityId(event.target.value);
    setSelectedProjectId("");
    setSuccessMessage("");
    setPaymentError("");
  };

  const handleDonate = async (event) => {
    event.preventDefault();
    if (!token || !selectedCharity) {
      return;
    }

    setIsPaying(true);
    setPaymentError("");
    setSuccessMessage("");

    try {
      const scriptLoaded = await loadRazorpayCheckout();
      if (!scriptLoaded || !window.Razorpay) {
        throw new Error(
          "Razorpay Checkout could not be loaded. Check your connection and try again.",
        );
      }

      const orderResponse = await axios.post(
        `${authUrl}/donations/orders`,
        {
          charityId: selectedCharity.id,
          projectId: selectedProjectId || null,
          amount,
        },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      const order = orderResponse.data;
      const checkout = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: "CareCircle",
        description: `Donation to ${order.causeName}`,
        order_id: order.orderId,
        theme: { color: "#275c52" },
        handler: async (paymentResponse) => {
          try {
            const verificationResponse = await axios.post(
              `${authUrl}/donations/verify`,
              paymentResponse,
              { headers: { Authorization: `Bearer ${token}` } },
            );
            setSuccessMessage(
              verificationResponse.data.notificationSent === false
                ? `${verificationResponse.data.message} Confirmation email could not be sent.`
                : verificationResponse.data.message,
            );
            setAmount("");
          } catch (error) {
            if (error.response?.status === 401) {
              onLogout("/login");
            } else {
              setPaymentError(
                error.response?.data?.message ||
                  "Payment verification failed. Check your donation history before trying again.",
              );
            }
          } finally {
            setIsPaying(false);
          }
        },
        modal: {
          ondismiss: () => setIsPaying(false),
        },
      });

      checkout.on("payment.failed", (paymentFailure) => {
        setPaymentError(
          paymentFailure.error?.description ||
            "The payment did not complete. Please try again.",
        );
        setIsPaying(false);
      });
      checkout.open();
    } catch (error) {
      if (error.response?.status === 401) {
        onLogout("/login");
      } else {
        setPaymentError(
          error.response?.data?.message ||
            error.message ||
            "Could not start the donation. Please try again.",
        );
      }
      setIsPaying(false);
    }
  };

  return (
    <main className="navbar-font mx-auto max-w-6xl px-6 py-12 text-[#243b36]">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#a45a16]">
        Give securely
      </p>
      <h1 className="mt-3 text-3xl font-semibold text-[#275c52] sm:text-4xl">
        Make a donation
      </h1>
      <p className="mt-3 max-w-2xl leading-7 text-[#71827b]">
        Choose an approved charity, set an amount in Indian rupees, and
        complete your donation using Razorpay Checkout.
      </p>

      {!token && (
        <div className="mt-7 rounded-xl border border-[#e2e9e3] bg-[#edf4ee] p-5">
          <p className="text-sm leading-6 text-[#52645d]">
            Sign in to donate and have the contribution saved to your donation
            history.
          </p>
          <Link
            className="mt-3 inline-block rounded-lg bg-[#275c52] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#1e493f]"
            to="/login"
            state={{ from: "/donate" }}
          >
            Sign in to continue
          </Link>
        </div>
      )}

      {loadError ? (
        <div className="mt-8 rounded-xl border border-red-200 bg-red-50 p-5">
          <p className="text-sm text-red-700">{loadError}</p>
          <button
            className="mt-4 rounded-lg border border-[#275c52] px-4 py-2 text-sm font-medium text-[#275c52]"
            type="button"
            onClick={() => {
              setLoadError("");
              setIsLoadingCharities(true);
              setLoadAttempt((attempt) => attempt + 1);
            }}
          >
            Try again
          </button>
        </div>
      ) : isLoadingCharities ? (
        <p className="mt-8 text-[#71827b]">Loading approved charities...</p>
      ) : charities.length === 0 ? (
        <p className="mt-8 rounded-xl border border-[#e2e9e3] bg-[#fffdf8] p-6 text-[#71827b]">
          There are no approved charities to donate to yet.
        </p>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.8fr)]">
          <form
            className="flex min-w-0 flex-col gap-5 rounded-2xl border border-[#e2e9e3] bg-[#fffdf8] p-6 shadow-sm sm:p-8"
            onSubmit={handleDonate}
          >
            <div>
              <h2 className="text-xl font-semibold text-[#275c52]">
                Donation details
              </h2>
              <p className="mt-1 text-sm text-[#71827b]">
                Confirm the cause and amount before continuing to secure
                checkout.
              </p>
            </div>
            <label className="flex flex-col gap-2 text-sm font-medium text-[#52645d]">
              Choose a charity to support
              <select
                className="rounded-lg border border-[#d5e0d9] bg-white px-4 py-3 text-[#243b36] outline-none focus:border-[#4f8a78] focus:ring-2 focus:ring-[#4f8a78]/20"
                value={selectedCharityId}
                onChange={handleCharityChange}
                required
              >
                <option value="">Choose a charity</option>
                {charities.map((charity) => (
                  <option value={charity.id} key={charity.id}>
                    {charity.name}
                  </option>
                ))}
              </select>
            </label>

            {selectedCharity && (
              <article className="overflow-hidden rounded-xl border border-[#d5e0d9] bg-white">
                {selectedCharity.imageUrl ? (
                  <img
                    className="h-48 w-full object-cover"
                    src={getCharityImageUrl(selectedCharity.imageUrl)}
                    alt={selectedCharity.name}
                  />
                ) : (
                  <div className="flex h-36 items-center justify-center bg-[#edf4ee] px-5 text-center text-lg font-semibold text-[#52766d]">
                    {selectedCharity.name}
                  </div>
                )}
                <div className="p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#a45a16]">
                    You’re supporting
                  </p>
                  <h2 className="mt-1 text-lg font-semibold text-[#275c52]">
                    {selectedCharity.name}
                  </h2>
                  <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm leading-6 text-[#71827b]">
                    {selectedCharity.description}
                  </p>
                  <Link
                    className="mt-3 inline-block text-sm font-semibold text-[#275c52] underline underline-offset-4"
                    to={`/causes/${selectedCharity.id}`}
                  >
                    Read about this cause
                  </Link>
                </div>
              </article>
            )}

            {projects.length > 0 && (
              <label className="flex flex-col gap-2 text-sm font-medium text-[#52645d]">
                Project (optional)
                <select
                  className="rounded-lg border border-[#d5e0d9] bg-white px-4 py-3 text-[#243b36] outline-none focus:border-[#4f8a78] focus:ring-2 focus:ring-[#4f8a78]/20"
                  value={selectedProjectId}
                  onChange={(event) => setSelectedProjectId(event.target.value)}
                >
                  <option value="">General charity donation</option>
                  {projects.map((project) => (
                    <option value={project.id} key={project.id}>
                      {project.name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="flex flex-col gap-2 text-sm font-medium text-[#52645d]">
              Donation amount (INR)
              <input
                className="rounded-lg border border-[#d5e0d9] bg-white px-4 py-3 text-[#243b36] outline-none focus:border-[#4f8a78] focus:ring-2 focus:ring-[#4f8a78]/20"
                type="number"
                min="1"
                max="99999999.99"
                step="0.01"
                inputMode="decimal"
                placeholder="Enter amount"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                required
              />
            </label>

            {paymentError && (
              <p
                className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                role="alert"
              >
                {paymentError}
              </p>
            )}
            {successMessage && (
              <p
                className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
                role="status"
              >
                {successMessage}{" "}
                <Link
                  className="font-semibold underline underline-offset-2"
                  to="/my-donations"
                >
                  View donation history
                </Link>
              </p>
            )}

            <button
              className="rounded-lg bg-[#275c52] px-5 py-3 font-medium text-white transition hover:bg-[#1e493f] disabled:cursor-not-allowed disabled:opacity-60"
              type="submit"
              disabled={!token || isPaying || !selectedCharity}
            >
              {isPaying ? "Opening secure checkout..." : "Continue to payment"}
            </button>
            <p className="text-xs leading-5 text-[#71827b]">
              Razorpay processes payments to the CareCircle merchant account;
              charity payouts are handled separately. Donations are recorded
              after the backend verifies the payment.
            </p>
          </form>

          <aside className="h-fit min-w-0 rounded-2xl bg-[#edf4ee] p-6 sm:p-8">
            <p className="text-sm font-semibold uppercase tracking-[0.12em] text-[#a45a16]">
              Donation summary
            </p>
            <h2 className="mt-2 text-xl font-semibold text-[#275c52]">
              {selectedCharity?.name || "Choose a cause"}
            </h2>
            <p className="mt-3 text-sm leading-6 text-[#61736b]">
              {selectedCharity
                ? selectedProject
                  ? `Your donation will support the ${selectedProject.name} project.`
                  : "Your donation will support this charity’s work."
                : "Select a charity to see exactly which cause your donation will support."}
            </p>
            {formattedAmount && (
              <div className="mt-5 rounded-xl border border-[#d5e0d9] bg-white/70 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-[#71827b]">
                  Donation amount
                </p>
                <p className="mt-1 text-2xl font-semibold text-[#275c52]">
                  {formattedAmount}
                </p>
              </div>
            )}
            {selectedCharity && (
              <Link
                className="mt-4 inline-block text-sm font-semibold text-[#275c52] underline underline-offset-4"
                to={`/causes/${selectedCharity.id}`}
              >
                View cause details
              </Link>
            )}
            <div className="mt-6 border-t border-[#d5e0d9] pt-5">
              <Link
                className="text-sm font-semibold text-[#275c52] underline underline-offset-4"
                to="/my-donations"
              >
                View past donations
              </Link>
            </div>
          </aside>
        </div>
      )}
    </main>
  );
};

export default Donate;
