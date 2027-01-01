import { Link } from "react-router-dom";

const About = () => (
  <main className="navbar-font text-[#243b36]">
    <section className="bg-[#edf4ee] px-6 py-16 sm:py-20">
      <div className="mx-auto max-w-5xl">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#a45a16]">
          About CareCircle
        </p>
        <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-tight text-[#275c52] sm:text-5xl">
          Making it easier to find a cause and stay connected to its impact.
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-7 text-[#61736b]">
          CareCircle brings donors and approved charities together in one
          place. Our goal is to make giving easier to follow, from choosing a
          cause to reading the updates charities share.
        </p>
      </div>
    </section>

    <section className="mx-auto grid max-w-5xl gap-6 px-6 py-14 md:grid-cols-3">
      <article className="rounded-2xl border border-[#e2e9e3] bg-[#fffdf8] p-6">
        <p className="text-sm font-semibold text-[#a45a16]">01</p>
        <h2 className="mt-3 text-lg font-semibold text-[#275c52]">
          Thoughtful discovery
        </h2>
        <p className="mt-2 text-sm leading-6 text-[#71827b]">
          Explore approved organizations and the projects they choose to share.
        </p>
      </article>
      <article className="rounded-2xl border border-[#e2e9e3] bg-[#fffdf8] p-6">
        <p className="text-sm font-semibold text-[#a45a16]">02</p>
        <h2 className="mt-3 text-lg font-semibold text-[#275c52]">
          Secure giving
        </h2>
        <p className="mt-2 text-sm leading-6 text-[#71827b]">
          Donations are processed through Razorpay Checkout, with records
          available in your account.
        </p>
      </article>
      <article className="rounded-2xl border border-[#e2e9e3] bg-[#fffdf8] p-6">
        <p className="text-sm font-semibold text-[#a45a16]">03</p>
        <h2 className="mt-3 text-lg font-semibold text-[#275c52]">
          Updates from charities
        </h2>
        <p className="mt-2 text-sm leading-6 text-[#71827b]">
          Charities can publish impact updates to share progress and explain
          how donations are being used.
        </p>
      </article>
    </section>

    <section className="mx-auto max-w-5xl px-6 pb-16">
      <div className="flex flex-col justify-between gap-5 rounded-2xl bg-[#275c52] p-7 text-white sm:flex-row sm:items-center sm:p-9">
        <div>
          <h2 className="text-2xl font-semibold">Find a cause to support</h2>
          <p className="mt-2 text-sm leading-6 text-white/80">
            Browse charities and projects currently listed on CareCircle.
          </p>
        </div>
        <Link
          className="rounded-lg bg-white px-5 py-3 text-center font-semibold text-[#275c52] transition hover:bg-[#edf4ee]"
          to="/causes"
        >
          Explore causes
        </Link>
      </div>
    </section>
  </main>
);

export default About;
