import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import slide1 from "../assets/hero_section_img1.png";
import slide2 from "../assets/hero_section_img2.png";
import slide3 from "../assets/hero_section_img3.png";
import slide4 from "../assets/hero_section_img4.png";
import slide5 from "../assets/hero_section_img5.png";
import slide6 from "../assets/hero_section_img6.png";
import slide7 from "../assets/hero_section_img7.png";

const images = [slide1, slide2, slide3, slide4, slide5, slide6, slide7];

const HeroSection = () => {
  const [current, setCurrent] = useState(0);

  const showPrevious = () => {
    setCurrent((index) => (index - 1 + images.length) % images.length);
  };

  const showNext = () => {
    setCurrent((index) => (index + 1) % images.length);
  };

  const previous = (current - 1 + images.length) % images.length;
  const next = (current + 1) % images.length;

  const slideClassName = (index) => {
    const base =
      "absolute top-0 h-full rounded-2xl bg-[#fffdf8] object-contain transition-all duration-700";

    if (index === current) {
      return `${base} left-4 z-10 w-[calc(100%-2rem)] opacity-100 sm:left-[12.5%] sm:w-[75%]`;
    }
    if (index === previous) {
      return `${base} left-[-65%] w-[75%] opacity-0 sm:opacity-100`;
    }
    if (index === next) {
      return `${base} left-[90%] w-[75%] opacity-0 sm:opacity-100`;
    }
    return `${base} left-4 w-[calc(100%-2rem)] opacity-0 sm:left-[12.5%] sm:w-[75%]`;
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrent((index) => (index + 1) % images.length);
    }, 3000);

    return () => clearTimeout(timer);
  }, [current]);

  return (
    <div
      className="relative mx-auto mt-3 flex aspect-[3.45/1] min-h-24 w-full items-center justify-center overflow-hidden bg-[#fffdf8] sm:aspect-[4.13/1]"
      role="region"
      aria-roledescription="carousel"
      aria-label="CareCircle image carousel"
    >
      {images.map((image, index) =>
        index === current ? (
          <Link
            key={image}
            className={`${slideClassName(index)} cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#275c52]`}
            to="/donate"
            aria-label={`Donate now — featured slide ${index + 1}`}
          >
            <img
              className="h-full w-full object-contain"
              src={image}
              alt={`Featured slide ${index + 1}`}
              draggable="false"
            />
          </Link>
        ) : (
          <img
            key={image}
            src={image}
            alt=""
            aria-hidden="true"
            className={slideClassName(index)}
            draggable="false"
          />
        ),
      )}
      <button
        className="absolute left-10 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-[#275c52] shadow transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#275c52] sm:left-[12.5%]"
        type="button"
        aria-label="Show previous image"
        onClick={showPrevious}
      >
        <svg
          aria-hidden="true"
          className="h-5 w-5 sm:h-6 sm:w-6"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="m15 18-6-6 6-6" />
        </svg>
      </button>
      <button
        className="absolute right-10 top-1/2 z-20 translate-x-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-[#275c52] shadow transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#275c52] sm:right-[12.5%]"
        type="button"
        aria-label="Show next image"
        onClick={showNext}
      >
        <svg
          aria-hidden="true"
          className="h-5 w-5 sm:h-6 sm:w-6"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="m9 18 6-6-6-6" />
        </svg>
      </button>
    </div>
  );
};

export default HeroSection;
