import { Link } from "react-router-dom";
import {
  FaFacebookF,
  FaInstagram,
  FaYoutube,
} from "react-icons/fa";
import careCircleLogo from "../assets/care_circle_logo.png";
import siteDetails from "../config/siteDetails";

const socialLinks = [
  { label: "YouTube", href: siteDetails.socialLinks.youtube, Icon: FaYoutube },
  {
    label: "Instagram",
    href: siteDetails.socialLinks.instagram,
    Icon: FaInstagram,
  },
  {
    label: "Facebook",
    href: siteDetails.socialLinks.facebook,
    Icon: FaFacebookF,
  },
];

const Footer = () => (
  <footer className="navbar-font mt-12 bg-[#1f473f] text-white">
    <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:px-8 md:grid-cols-2 lg:grid-cols-[1.4fr_0.8fr_1fr_0.8fr] lg:gap-8 lg:px-10 lg:py-14">
      <section>
        <Link
          className="inline-flex rounded-lg bg-white p-2"
          to="/"
          aria-label="CareCircle home"
        >
          <img
            className="w-28"
            src={careCircleLogo}
            alt="CareCircle"
            loading="lazy"
          />
        </Link>
        <p className="mt-4 max-w-sm text-sm leading-6 text-white/75">
          Connecting people with causes and helping charities share their
          progress.
        </p>
      </section>

      <nav aria-label="Footer navigation">
        <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-white">
          Explore
        </h2>
        <ul className="mt-4 grid gap-3 text-sm text-white/75">
          <li>
            <Link className="transition hover:text-white" to="/">
              Home
            </Link>
          </li>
          <li>
            <Link className="transition hover:text-white" to="/causes">
              Causes
            </Link>
          </li>
          <li>
            <Link className="transition hover:text-white" to="/donate">
              Donate
            </Link>
          </li>
          <li>
            <Link className="transition hover:text-white" to="/about">
              About
            </Link>
          </li>
          <li>
            <Link className="transition hover:text-white" to="/contact">
              Contact
            </Link>
          </li>
        </ul>
      </nav>

      <section>
        <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-white">
          Contact
        </h2>
        <address className="mt-4 grid gap-3 text-sm not-italic text-white/75">
          <a
            className="break-all transition hover:text-white"
            href={`mailto:${siteDetails.contactEmail}`}
          >
            {siteDetails.contactEmail}
          </a>
          <a
            className="transition hover:text-white"
            href={`tel:${siteDetails.contactPhone.replace(/[^\d+]/g, "")}`}
          >
            {siteDetails.contactPhone}
          </a>
          <span>{siteDetails.contactAddress}</span>
        </address>
      </section>

      <section>
        <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-white">
          Follow us
        </h2>
        <div className="mt-4 flex flex-wrap gap-3">
          {socialLinks.map(({ label, href, Icon }) =>
            href ? (
              <a
                className="grid h-11 w-11 place-items-center rounded-full border border-white/25 text-lg text-white transition hover:border-white hover:bg-white hover:text-[#1f473f]"
                href={href}
                key={label}
                target="_blank"
                rel="noreferrer"
                aria-label={`CareCircle on ${label}`}
              >
                <Icon aria-hidden="true" />
              </a>
            ) : (
              <span
                className="grid h-11 w-11 place-items-center rounded-full border border-white/25 text-lg text-white/70"
                key={label}
                title={`${label} profile link not configured`}
                aria-label={`${label} profile link not configured`}
              >
                <Icon aria-hidden="true" />
              </span>
            ),
          )}
        </div>
        <p className="mt-3 text-xs leading-5 text-white/60">
          Add social profile URLs in the site details configuration.
        </p>
      </section>
    </div>

    <div className="border-t border-white/15 px-5 py-4 text-center text-xs text-white/65 sm:px-8">
      &copy; {new Date().getFullYear()} CareCircle. All rights reserved.
    </div>
  </footer>
);

export default Footer;
