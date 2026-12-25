
import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { UploadCloud, FileCode } from "lucide-react";

function Upload() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleFileChange = (e) => {
    setFile(e.target.files[0] || null);
    setMessage("");
    setError("");
  };

  const handleUpload = async (e) => {
    e.preventDefault();

    if (!file) {
      setError("Please select a source code file.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setMessage("");

      const formData = new FormData();
      formData.append("file", file);

      const response = await api.post("/uploads/", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      setMessage(
        response.data.message || "File uploaded successfully."
      );
      setFile(null);
      e.target.reset();

    } catch (err) {
      setError(
        err.response?.data?.error ||
        "File upload failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 p-6 text-white">
      <div className="mx-auto max-w-3xl">

        <h1 className="text-3xl font-bold">
          Upload Source Code
        </h1>

        <p className="mt-2 text-slate-400">
          Upload your source code file for secure storage.
        </p>

        <form
          onSubmit={handleUpload}
          className="mt-8 rounded-2xl border border-slate-800 bg-slate-900 p-8"
        >
          <div className="rounded-xl border-2 border-dashed border-slate-700 p-10 text-center">

            <UploadCloud
              size={48}
              className="mx-auto mb-4 text-blue-400"
            />

            <h2 className="text-lg font-semibold">
              Select Your Code File
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              Choose a supported source code file from your computer.
            </p>

            <input
              type="file"
              onChange={handleFileChange}
              accept=".py,.js,.jsx,.ts,.tsx,.java,.cpp,.c,.html,.css"
              className="mt-6 block w-full text-sm text-slate-300 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-600 file:px-4 file:py-2 file:font-semibold file:text-white hover:file:bg-blue-700"
            />

            {file && (
              <div className="mt-5 flex items-center justify-center gap-2 text-green-400">
                <FileCode size={20} />
                {file.name}
              </div>
            )}
          </div>

          {message && (
            <p className="mt-5 text-sm text-green-400">
              {message}
            </p>
          )}

          {error && (
            <p className="mt-5 text-sm text-red-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !file}
            className="mt-6 w-full rounded-lg bg-blue-600 p-3 font-semibold hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "Uploading..." : "Upload File"}
          </button>
        </form>

        <Link
          to="/dashboard"
          className="mt-6 inline-block text-blue-400 hover:underline"
        >
          Back to Dashboard
        </Link>

      </div>
    </div>
  );
}

export default Upload;
