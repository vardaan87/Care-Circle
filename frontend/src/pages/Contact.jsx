import { Link } from "react-router-dom";
import siteDetails from "../config/siteDetails";

const Contact = () => (
  <main className="navbar-font mx-auto max-w-6xl px-6 py-12 text-[#243b36]">
    <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#a45a16]">
      Contact
    </p>
    <h1 className="mt-3 text-3xl font-semibold text-[#275c52] sm:text-4xl">
      Get in touch with CareCircle
    </h1>
    <p className="mt-3 max-w-2xl leading-7 text-[#71827b]">
      Have a question about donating, registering a charity, or using your
      account? Reach out using the details below.
    </p>

    <p className="mt-7 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
      These are temporary sample contact details. Replace them in{" "}
      <code className="font-semibold">src/config/siteDetails.js</code> before
      publishing the site.
    </p>

    <section className="mt-8 grid gap-4 md:grid-cols-3" aria-label="Contact details">
      <article className="rounded-2xl border border-[#e2e9e3] bg-[#fffdf8] p-6">
        <p className="text-sm font-semibold uppercase tracking-wide text-[#71827b]">
          Email
        </p>
        <a
          className="mt-3 inline-block break-all text-lg font-semibold text-[#275c52] underline underline-offset-4"
          href={`mailto:${siteDetails.contactEmail}`}
        >
          {siteDetails.contactEmail}
        </a>
        <p className="mt-2 text-sm leading-6 text-[#71827b]">
          For general questions and support.
        </p>
      </article>
      <article className="rounded-2xl border border-[#e2e9e3] bg-[#fffdf8] p-6">
        <p className="text-sm font-semibold uppercase tracking-wide text-[#71827b]">
          Phone
        </p>
        <a
          className="mt-3 inline-block text-lg font-semibold text-[#275c52] underline underline-offset-4"
          href={`tel:${siteDetails.contactPhone.replace(/[^\d+]/g, "")}`}
        >
          {siteDetails.contactPhone}
        </a>
        <p className="mt-2 text-sm leading-6 text-[#71827b]">
          For assistance during business hours.
        </p>
      </article>
      <article className="rounded-2xl border border-[#e2e9e3] bg-[#fffdf8] p-6">
        <p className="text-sm font-semibold uppercase tracking-wide text-[#71827b]">
          Location
        </p>
        <p className="mt-3 text-lg font-semibold text-[#275c52]">
          {siteDetails.contactAddress}
        </p>
        <p className="mt-2 text-sm leading-6 text-[#71827b]">
          Update this sample location with your official address.
        </p>
      </article>
    </section>

    <div className="mt-9 flex flex-wrap gap-3">
      <Link
        className="rounded-lg bg-[#275c52] px-5 py-3 font-medium text-white transition hover:bg-[#1e493f]"
        to="/causes"
      >
        Browse causes
      </Link>
      <Link
        className="rounded-lg border border-[#275c52] px-5 py-3 font-medium text-[#275c52] transition hover:bg-[#eaf1ec]"
        to="/about"
      >
        About CareCircle
      </Link>
    </div>
  </main>
);

export default Contact;
