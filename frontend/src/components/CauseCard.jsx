import { Link } from "react-router-dom";
import getCharityImageUrl from "../utils/charityImageUrl";

const CauseCard = ({ charity }) => (
  <article className="mx-auto flex w-full max-w-sm min-w-0 flex-col overflow-hidden rounded-2xl border border-[#e2e9e3] bg-[#fffdf8] shadow-sm">
    <Link
      className="block h-56 w-full overflow-hidden bg-[#edf4ee]"
      to={`/causes/${charity.id}`}
      aria-label={`View ${charity.name}`}
    >
      {charity.imageUrl ? (
        <img
          className="h-full w-full object-cover"
          src={getCharityImageUrl(charity.imageUrl)}
          alt={charity.name}
        />
      ) : (
        <div className="flex h-full items-center justify-center px-6 text-center text-lg font-semibold text-[#52766d]">
          {charity.name}
        </div>
      )}
    </Link>
    <div className="flex flex-1 flex-col p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#a45a16]">
        Approved charity
      </p>
      <h2 className="mt-2 line-clamp-2 text-xl font-semibold text-[#275c52]">
        {charity.name}
      </h2>
      <p className="mt-3 min-h-[3rem] line-clamp-2 whitespace-pre-wrap break-words text-sm leading-6 text-[#71827b]">
        {charity.description}
      </p>
      {charity.projects?.length > 0 && (
        <p className="mt-4 text-sm font-medium text-[#52645d]">
          {charity.projects.length}{" "}
          {charity.projects.length === 1 ? "project" : "projects"}
        </p>
      )}
      <div className="mt-5 grid grid-cols-2 gap-3">
        <Link
          className="rounded-lg border border-[#275c52] px-3 py-2.5 text-center text-sm font-medium text-[#275c52] transition hover:bg-[#eaf1ec]"
          to={`/causes/${charity.id}`}
        >
          View cause
        </Link>
        <Link
          className="rounded-lg bg-[#275c52] px-3 py-2.5 text-center text-sm font-medium text-white transition hover:bg-[#1e493f]"
          to={`/donate?charityId=${charity.id}`}
        >
          Donate
        </Link>
      </div>
    </div>
  </article>
);

export default CauseCard;
