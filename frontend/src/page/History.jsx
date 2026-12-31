
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

function History() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [severityFilter, setSeverityFilter] = useState("all");

  // Fetch review history when the page opens.
  useEffect(() => {
    let cancelled = false;

    const loadHistory = async () => {
      try {
        const response = await api.get("/history/");

        if (!cancelled) {
          setReviews(response.data.reviews || []);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.error ||
              "Unable to load review history."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadHistory();

    return () => {
      cancelled = true;
    };
  }, []);

  // Format quality rating
  const formatQualityRating = (value) => {
    const rating = Number(value);

    if (!Number.isFinite(rating) || rating < 0 || rating > 100) {
      return "N/A";
    }

    const normalizedRating =
      rating <= 10 ? rating * 10 : rating;

    return `${Math.round(normalizedRating)}/100`;
  };

  // Delete review and fetch updated sequential numbers
  const handleDelete = async (reviewId, reviewNumber, fileName) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${fileName}" (Review Number: ${reviewNumber})? This action cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(reviewId);
    setError("");

    try {
      await api.delete(`/history/${reviewId}`);

      // Reload history so the backend returns recalculated numbers
      const response = await api.get("/history/");

      setReviews(response.data.reviews || []);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          "Unable to delete this review. Please try again."
      );
    } finally {
      setDeletingId(null);
    }
  };

  // Search and filter reviews
  const filteredReviews = useMemo(() => {
    return reviews.filter((review) => {
      const reviewNumber = review.review_number;

      const fileName =
        review.project?.project_name ||
        review.filename ||
        "Unknown File";

      const searchText = [
        fileName,
        review.summary || "",
        reviewNumber ?? "",
      ].join(" ").toLowerCase();

      const matchesSearch = searchText.includes(
        searchTerm.trim().toLowerCase()
      );

      const status = (review.status || "completed").toLowerCase();

      const matchesStatus =
        statusFilter === "all" ||
        status === statusFilter;

      const severityCounts = review.severity_counts || {};

      const matchesSeverity =
        severityFilter === "all" ||
        Number(severityCounts[severityFilter] || 0) > 0;

      return matchesSearch && matchesStatus && matchesSeverity;
    });
  }, [reviews, searchTerm, statusFilter, severityFilter]);

  const clearFilters = () => {
    setSearchTerm("");
    setStatusFilter("all");
    setSeverityFilter("all");
  };

  return (
    <div className="min-h-screen bg-slate-950 p-6 text-white">
      <div className="mx-auto max-w-5xl">

        <h1 className="text-3xl font-bold">
          Review History
        </h1>

        <p className="mt-2 text-slate-400">
          View, search, filter, and manage your previous code reviews.
        </p>

        {/* Search and Filters */}
        <div className="mt-8 rounded-xl border border-slate-800 bg-slate-900 p-5">
          <h2 className="mb-4 text-lg font-semibold">
            Search and Filters
          </h2>

          <div className="grid gap-4 md:grid-cols-3">

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Search Reviews
              </label>

              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search filename, review number, summary..."
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Filter by Status
              </label>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-blue-500"
              >
                <option value="all">All Statuses</option>
                <option value="completed">Completed</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Filter by Severity
              </label>

              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-blue-500"
              >
                <option value="all">All Severities</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
                <option value="info">Info</option>
              </select>
            </div>

          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-400">
              Showing {filteredReviews.length} of {reviews.length} reviews
            </p>

            <button
              onClick={clearFilters}
              className="rounded-lg border border-slate-600 px-4 py-2 text-sm font-semibold hover:bg-slate-800"
            >
              Clear Filters
            </button>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <p className="mt-8 text-slate-400">
            Loading review history...
          </p>
        )}

        {/* Error */}
        {error && (
          <p className="mt-8 rounded-lg border border-red-800 bg-red-950 p-3 text-red-300">
            {error}
          </p>
        )}

        {/* Empty History */}
        {!loading && !error && reviews.length === 0 && (
          <p className="mt-8 text-slate-400">
            No previous reviews found.
          </p>
        )}

        {/* No Matching Results */}
        {!loading &&
          !error &&
          reviews.length > 0 &&
          filteredReviews.length === 0 && (
            <div className="mt-8 rounded-xl border border-slate-800 bg-slate-900 p-6 text-center">
              <p className="text-slate-300">
                No reviews match your search or filters.
              </p>

              <button
                onClick={clearFilters}
                className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold hover:bg-blue-700"
              >
                Clear Filters
              </button>
            </div>
          )}

        {/* Review Cards */}
        {!loading && !error && (
          <div className="mt-8 space-y-4">
            {filteredReviews.map((review) => {
              const reviewId = review.id || review.review_id;
              const reviewNumber = review.review_number ?? "N/A";

              const fileName =
                review.project?.project_name ||
                review.filename ||
                "Unknown File";

              const status = review.status || "Completed";

              return (
                <div
                  key={reviewId}
                  className="rounded-xl border border-slate-800 bg-slate-900 p-6"
                >
                  <h2 className="text-lg font-semibold text-blue-400">
                    {fileName}
                  </h2>

                  <p className="mt-2 text-sm text-slate-400">
                    Status: {status}
                  </p>

                  <p className="mt-2 text-sm text-slate-400">
                    Quality Rating: {formatQualityRating(review.review_score)}
                  </p>

                  <p className="mt-2 text-sm text-slate-400">
                    Review Number: {reviewNumber}
                  </p>

                  <p className="mt-2 text-sm text-slate-400">
                    Date:{" "}
                    {review.created_at
                      ? new Date(review.created_at).toLocaleString()
                      : "Not available"}
                  </p>

                  {review.summary && (
                    <p className="mt-3 text-sm text-slate-300">
                      Summary: {review.summary}
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap gap-3">
                    <Link
                      to={`/history/${reviewId}`}
                      className="inline-block rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold hover:bg-blue-700"
                    >
                      View Details
                    </Link>

                    <button
                      onClick={() =>
                        handleDelete(reviewId, reviewNumber, fileName)
                      }
                      disabled={deletingId !== null}
                      className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {deletingId === reviewId ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <Link
          to="/dashboard"
          className="mt-8 inline-block rounded-lg border border-slate-600 px-5 py-3 font-semibold hover:bg-slate-800"
        >
          Back to Dashboard
        </Link>

      </div>
    </div>
  );
}

export default History;
