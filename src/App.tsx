import { useEffect, useState } from "react";
import { API_BASE_URL } from "./config";

export default function App() {
  const [health, setHealth] = useState("checking...");

  useEffect(() => {
    fetch(`${API_BASE_URL}/health/`)
      .then((res) => res.json())
      .then((data) => setHealth(data.status))
      .catch(() => setHealth("API not reachable"));
  }, []);

  return (
    <div className="min-h-screen grid place-items-center bg-slate-100 p-4">
      <div className="rounded-xl bg-white p-6 shadow">
        <h1 className="text-2xl font-bold text-slate-800">WMS UI</h1>
        <p className="mt-2 text-sm text-slate-600">API: {API_BASE_URL}</p>
        <p className="mt-1">
          Health: <span className="font-semibold text-green-600">{health}</span>
        </p>
      </div>
    </div>
  );
}