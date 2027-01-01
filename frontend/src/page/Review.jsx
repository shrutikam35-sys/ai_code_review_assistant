
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Editor from "@monaco-editor/react";
import { ArrowLeft } from "lucide-react";
import api from "../services/api";

function Review() {
  const navigate = useNavigate();

  const [filename, setFilename] = useState("sample.py");
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("python");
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

  const handleLanguageChange = (value) => {
    setLanguage(value);

    const extensions = {
      python: ".py",
      javascript: ".js",
      typescript: ".ts",
      java: ".java",
      cpp: ".cpp",
      c: ".c",
      html: ".html",
      css: ".css",
      sql: ".sql",
    };

    setFilename((current) => {
      const name = current.replace(/\.[^/.]+$/, "");
      return name + extensions[value];
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 p-6 text-white">
      <div className="mx-auto max-w-6xl">

        {/* Back to Dashboard */}
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="mb-6 inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-blue-500 hover:bg-slate-800 hover:text-white"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        <h1 className="text-3xl font-bold">
          New Code Review
        </h1>

        <p className="mt-2 text-slate-400">
          Write or paste your source code using the professional code editor.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-8 space-y-6 rounded-2xl border border-slate-800 bg-slate-900 p-6"
        >

          {/* File Name */}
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

          {/* Language Selection */}
          <div>
            <label className="mb-2 block font-medium">
              Programming Language
            </label>

            <select
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 p-3 outline-none focus:border-blue-500"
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

          {/* Monaco Code Editor */}
          <div>
            <label className="mb-2 block font-medium">
              Source Code Editor
            </label>

            <div className="overflow-hidden rounded-lg border border-slate-700">
              <Editor
                height="450px"
                language={language}
                theme="vs-dark"
                value={code}
                onChange={(value) => setCode(value || "")}
                options={{
                  minimap: { enabled: true },
                  fontSize: 14,
                  lineNumbers: "on",
                  automaticLayout: true,
                  scrollBeyondLastLine: false,
                  wordWrap: "on",
                  tabSize: 4,
                  suggestOnTriggerCharacters: true,
                  quickSuggestions: true,
                }}
              />
            </div>
          </div>

          {error && (
            <p className="text-sm text-red-400">
              {error}
            </p>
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
