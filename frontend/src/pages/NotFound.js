import { Link } from "react-router-dom";
import { Sailboat } from "../components/Brand";

export default function NotFound() {
  return (
    <div className="container-page flex flex-col items-center py-20 text-center">
      <div className="animate-bob"><Sailboat size={120} /></div>
      <h1 className="mt-6 text-4xl font-extrabold">This page has drifted away</h1>
      <p className="mt-2 text-ink-600">The link may be old or mistyped.</p>
      <div className="mt-6 flex gap-3">
        <Link to="/" className="btn-primary">Go home</Link>
        <Link to="/find" className="btn-ghost">Find workers</Link>
      </div>
    </div>
  );
}
