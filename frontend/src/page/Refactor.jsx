
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Sparkles,
  Copy,
  Check,
  RefreshCw,
  Code2,
  AlertTriangle,
} from "lucide-react";

import api from "../services/api";

function Refactor() {
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("python");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const handleRefactor = async () => {
    if (!code.trim()) {
      setError("Please enter source code first.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setResult(null);
      setCopied(false);

      const response = await api.post("/refactor/", {
        code,
        language,
      });

      setResult(response.data.result);
    } catch (err) {
      setError(
        err.response?.data?.error ||
        "Unable to refactor code. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result?.refactored_code) return;

    try {
      await navigator.clipboard.writeText(result.refactored_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Unable to copy code. Please copy it manually.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 p-4 text-white md:p-8">
      <div className="mx-auto max-w-7xl">

        <Link
          to="/dashboard"
          className="mb-6 inline-flex items-center gap-2 text-slate-400 hover:text-white"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        <header className="mb-8">
          <div className="flex items-center gap-3">
            <Sparkles size={30} className="text-purple-400" />

            <h1 className="text-3xl font-bold">
              AI Code Refactoring
            </h1>
          </div>

          <p className="mt-3 text-slate-400">
            Improve code readability, performance and maintainability
            using AI while preserving its original functionality.
          </p>
        </header>

        <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">

          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <h2 className="flex items-center gap-2 text-xl font-semibold">
              <Code2 className="text-blue-400" />
              Original Source Code
            </h2>

            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-white outline-none"
            >
              <option value="python">Python</option>
              <option value="javascript">JavaScript</option>
              <option value="typescript">TypeScript</option>
              <option value="java">Java</option>
              <option value="cpp">C++</option>
              <option value="c">C</option>
              <option value="html">HTML</option>
              <option value="css">CSS</option>
              <option value="sql">SQL</option>
            </select>
          </div>

          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Paste your source code here..."
            spellCheck="false"
            className="min-h-[350px] w-full resize-y rounded-lg border border-slate-700 bg-slate-950 p-4 font-mono text-sm text-green-300 outline-none focus:border-blue-500"
          />

          <button
            onClick={handleRefactor}
            disabled={loading}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-purple-600 px-6 py-3 font-semibold hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <>
                <RefreshCw size={18} className="animate-spin" />
                Refactoring...
              </>
            ) : (
              <>
                <Sparkles size={18} />
                Refactor with AI
              </>
            )}
          </button>

          {error && (
            <p className="mt-4 rounded-lg border border-red-800 bg-red-950 p-3 text-sm text-red-300">
              {error}
            </p>
          )}
        </section>

        {result && (
          <div className="mt-8 space-y-6">

            <section className="rounded-xl border border-green-800 bg-slate-900 p-6">

              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-semibold text-green-400">
                  Refactored Code
                </h2>

                <button
                  onClick={handleCopy}
                  className="inline-flex items-center gap-2 rounded-lg bg-green-700 px-4 py-2 text-sm font-semibold hover:bg-green-600"
                >
                  {copied ? <Check size={17} /> : <Copy size={17} />}
                  {copied ? "Copied!" : "Copy Code"}
                </button>
              </div>

              <pre className="max-h-[600px] overflow-auto whitespace-pre-wrap rounded-lg bg-slate-950 p-4 font-mono text-sm text-green-300">
                <code>{result.refactored_code}</code>
              </pre>
            </section>

            <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
              <h2 className="mb-3 text-xl font-semibold">
                Refactoring Summary
              </h2>

              <p className="text-slate-300">
                {result.summary}
              </p>

              <h3 className="mb-3 mt-6 font-semibold text-blue-400">
                Improvements Made
              </h3>

              {result.changes?.length > 0 ? (
                <ul className="list-inside list-disc space-y-2 text-slate-300">
                  {result.changes.map((change, index) => (
                    <li key={index}>{change}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-400">
                  No additional changes listed.
                </p>
              )}

              {result.warnings?.length > 0 && (
                <>
                  <h3 className="mb-3 mt-6 flex items-center gap-2 font-semibold text-amber-400">
                    <AlertTriangle size={18} />
                    Warnings
                  </h3>

                  <ul className="list-inside list-disc space-y-2 text-slate-300">
                    {result.warnings.map((warning, index) => (
                      <li key={index}>{warning}</li>
                    ))}
                  </ul>
                </>
              )}
            </section>

          </div>
        )}

      </div>
    </div>
  );
}

export default Refactor;
