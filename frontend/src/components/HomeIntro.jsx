import { Link } from "react-router-dom";

const HomeIntro = () => (
  <section className="mx-auto grid max-w-6xl gap-10 px-6 pt-14 pb-6 md:grid-cols-[1.05fr_0.95fr] md:items-center md:pt-20 md:pb-8">
    <div>
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#a45a16]">
        Care starts with us
      </p>
      <h1 className="mt-4 max-w-xl text-4xl font-semibold leading-tight text-[#275c52] sm:text-5xl">
        Small acts of care can make a lasting difference.
      </h1>
      <p className="mt-5 max-w-xl text-base leading-7 text-[#71827b]">
        Find approved charities, support their work, and follow the impact
        updates they share with the community.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          className="rounded-lg bg-[#275c52] px-5 py-3 font-medium text-white transition hover:bg-[#1e493f]"
          to="/causes"
        >
          Explore causes
        </Link>
        <Link
          className="rounded-lg border border-[#275c52] px-5 py-3 font-medium text-[#275c52] transition hover:bg-[#eaf1ec]"
          to="/donate"
        >
          Make a donation
        </Link>
      </div>
    </div>
    <div className="grid gap-4 sm:grid-cols-2">
      <article className="rounded-2xl border border-[#e2e9e3] bg-[#fffdf8] p-6 shadow-sm sm:translate-y-8">
        <span className="text-2xl" aria-hidden="true">
          01
        </span>
        <h2 className="mt-4 text-lg font-semibold text-[#275c52]">
          Choose a cause
        </h2>
        <p className="mt-2 text-sm leading-6 text-[#71827b]">
          Browse approved charities and the projects they are working on.
        </p>
      </article>
      <article className="rounded-2xl border border-[#e2e9e3] bg-[#edf4ee] p-6 shadow-sm">
        <span className="text-2xl" aria-hidden="true">
          02
        </span>
        <h2 className="mt-4 text-lg font-semibold text-[#275c52]">
          Give securely
        </h2>
        <p className="mt-2 text-sm leading-6 text-[#71827b]">
          Donate in INR through Razorpay Checkout and keep a record of your
          contribution.
        </p>
      </article>
    </div>
  </section>
);

export default HomeIntro;
