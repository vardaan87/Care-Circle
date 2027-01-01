import { Link } from "react-router-dom";

const ImpactCallout = () => (
  <section className="bg-[#edf4ee] px-6 py-14">
    <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 md:flex-row md:items-center">
      <div>
        <h2 className="text-2xl font-semibold text-[#275c52]">
          Follow the work beyond the donation.
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#71827b]">
          Charities can publish progress reports and explain how their work is
          moving forward.
        </p>
      </div>
      <Link
        className="shrink-0 rounded-lg border border-[#275c52] px-5 py-3 text-center font-medium text-[#275c52] transition hover:bg-white"
        to="/causes"
      >
        View causes and updates
      </Link>
    </div>
  </section>
);

export default ImpactCallout;
