
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

function Review() {
  const navigate = useNavigate();

  const [filename, setFilename] = useState("sample.py");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!code.trim()) {
      setError("Please enter your source code.");
      return;
    }

    try {
      setLoading(true);

      const response = await api.post("/reviews/", {
        filename,
        code,
      });

      navigate("/review-result", {
        state: response.data.review,
      });
    } catch (err) {
      setError(
        err.response?.data?.error ||
        "Unable to review code. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 p-6 text-white">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-3xl font-bold">New Code Review</h1>

        <p className="mt-2 text-slate-400">
          Submit your source code for AI-powered analysis.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-8 space-y-6 rounded-2xl border border-slate-800 bg-slate-900 p-6"
        >
          <div>
            <label className="mb-2 block font-medium">
              File Name
            </label>

            <input
              type="text"
              value={filename}
              onChange={(e) => setFilename(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-700 bg-slate-800 p-3 outline-none focus:border-blue-500"
              placeholder="example.py"
            />
          </div>

          <div>
            <label className="mb-2 block font-medium">
              Source Code
            </label>

            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
              rows={15}
              spellCheck={false}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 p-4 font-mono text-sm outline-none focus:border-blue-500"
              placeholder="Paste your Python code here..."
            />
          </div>

          {error && (
            <p className="text-sm text-red-400">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-blue-600 px-6 py-3 font-semibold hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "Analyzing Code..." : "Review My Code"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Review;
