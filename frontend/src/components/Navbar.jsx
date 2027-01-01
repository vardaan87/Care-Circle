import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import careCircleLogo from "../assets/care_circle_logo.png";
import profileIcon from "../assets/profile_icon.png";

const mainLinks = [
  { label: "Home", to: "/" },
  { label: "Donate", to: "/donate" },
  { label: "Causes", to: "/causes" },
  { label: "About", to: "/about" },
  { label: "Contact", to: "/contact" },
];

const accountLinks = [
  { label: "My profile", to: "/profile" },
  { label: "My charities", to: "/my-charities" },
  { label: "My donations", to: "/my-donations" },
];

const Navbar = ({ token, onLogout }) => {
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navLinkClassName = ({ isActive }) =>
    `rounded-lg px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4f8a78] lg:text-base ${
      isActive
        ? "font-semibold text-[#a45a16]"
        : "font-medium text-[#52645d] hover:text-[#275c52]"
    }`;

  const closeMenus = () => {
    setIsMobileMenuOpen(false);
    setIsProfileMenuOpen(false);
  };

  return (
    <header className="relative z-40 w-full border-b border-[#e8eee8] bg-[#fffdf8] text-[#243b36]">
      <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
        <Link
          className="flex shrink-0 items-center"
          to="/"
          aria-label="CareCircle home"
          onClick={closeMenus}
        >
          <img
            className="w-24 sm:w-28 lg:w-32"
            src={careCircleLogo}
            alt="Care Circle"
          />
        </Link>

        <nav
          className="hidden items-center justify-center gap-1 md:flex lg:gap-2"
          aria-label="Main navigation"
        >
          {mainLinks.map((link) => (
            <NavLink
              className={navLinkClassName}
              key={link.to}
              to={link.to}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden min-w-24 justify-end md:flex">
          {token ? (
            <div className="relative">
              <button
                className="grid h-10 w-10 place-items-center rounded-full transition hover:bg-[#edf4ee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4f8a78]"
                type="button"
                aria-label="Toggle account menu"
                aria-haspopup="true"
                aria-expanded={isProfileMenuOpen}
                aria-controls="desktop-account-menu"
                onClick={() =>
                  setIsProfileMenuOpen((isOpen) => !isOpen)
                }
              >
                <img
                  className="h-5 w-5 object-contain"
                  src={profileIcon}
                  alt=""
                />
              </button>
              {isProfileMenuOpen && (
                <nav
                  className="absolute right-0 top-full mt-2 w-48 overflow-hidden rounded-xl border border-[#e2e9e3] bg-[#fffdf8] py-1 shadow-lg"
                  id="desktop-account-menu"
                  aria-label="Account navigation"
                >
                  {accountLinks.map((link) => (
                    <Link
                      className="block px-4 py-2 text-sm text-[#52645d] hover:bg-[#eaf1ec] hover:text-[#275c52]"
                      key={link.to}
                      to={link.to}
                      onClick={closeMenus}
                    >
                      {link.label}
                    </Link>
                  ))}
                  <button
                    className="block w-full px-4 py-2 text-left text-sm text-[#52645d] hover:bg-[#eaf1ec] hover:text-[#275c52]"
                    type="button"
                    onClick={() => {
                      closeMenus();
                      onLogout();
                    }}
                  >
                    Log out
                  </button>
                </nav>
              )}
            </div>
          ) : (
            <NavLink className={navLinkClassName} to="/login">
              Login
            </NavLink>
          )}
        </div>

        <button
          className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-[#275c52] transition hover:bg-[#edf4ee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4f8a78] md:hidden"
          type="button"
          aria-label={isMobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={isMobileMenuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setIsMobileMenuOpen((isOpen) => !isOpen)}
        >
          <svg
            className="h-6 w-6"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            {isMobileMenuOpen ? (
              <path d="m6 6 12 12M18 6 6 18" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>
      </div>

      {isMobileMenuOpen && (
        <nav
          className="border-t border-[#e8eee8] bg-[#fffdf8] px-4 py-3 shadow-sm md:hidden sm:px-6"
          id="mobile-navigation"
          aria-label="Mobile navigation"
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-1">
            {mainLinks.map((link) => (
              <NavLink
                className={navLinkClassName}
                key={link.to}
                to={link.to}
                onClick={closeMenus}
              >
                {link.label}
              </NavLink>
            ))}
            <div className="my-2 border-t border-[#e8eee8]" />
            {token ? (
              <>
                {accountLinks.map((link) => (
                  <Link
                    className="rounded-lg px-3 py-2 text-sm font-medium text-[#52645d] hover:bg-[#edf4ee] hover:text-[#275c52]"
                    key={link.to}
                    to={link.to}
                    onClick={closeMenus}
                  >
                    {link.label}
                  </Link>
                ))}
                <button
                  className="rounded-lg px-3 py-2 text-left text-sm font-medium text-[#52645d] hover:bg-[#edf4ee] hover:text-[#275c52]"
                  type="button"
                  onClick={() => {
                    closeMenus();
                    onLogout();
                  }}
                >
                  Log out
                </button>
              </>
            ) : (
              <NavLink
                className={navLinkClassName}
                to="/login"
                onClick={closeMenus}
              >
                Login
              </NavLink>
            )}
          </div>
        </nav>
      )}
    </header>
  );
};

export default Navbar;
