import { Link } from "react-router-dom";

export default function Home() {
  return (
    <div className="hero py-16">
      <div className="hero-content text-center">
        <div className="max-w-md">
          <h1 className="text-4xl font-bold">⚽ Fotbal 2026</h1>
          <p className="py-6 opacity-70">
            Open a session link to register, or sign in as admin.
          </p>
          <Link to="/admin/login" className="btn btn-primary">Admin login</Link>
        </div>
      </div>
    </div>
  );
}
