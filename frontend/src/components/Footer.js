import { Link } from "react-router-dom";
import { Logo } from "./Brand";

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-ink-900/5 bg-white pb-24 pt-10 md:pb-10">
      <div className="container-page flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div>
          <Logo />
          <p className="mt-2 max-w-md text-sm text-ink-600">
            ROJGAR Boat connects people who need work done with local workers. We are a meeting place — not an employer — and we don't handle payments.
          </p>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2 font-display font-semibold text-ink-700">
          <Link to="/find" className="hover:text-ocean-600">Find workers</Link>
          <Link to="/join/worker" className="hover:text-ocean-600">Join as a worker</Link>
          <Link to="/safety" className="hover:text-ocean-600">Safety tips</Link>
          <Link to="/terms" className="hover:text-ocean-600">Terms</Link>
        </div>
      </div>
    </footer>
  );
}
