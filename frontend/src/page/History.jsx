
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

function History() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const response = await api.get("/history/");
        setReviews(response.data.reviews || []);
      } catch (err) {
        setError(
          err.response?.data?.error ||
          "Unable to load review history."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 p-6 text-white">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-3xl font-bold">
          Review History
        </h1>

        <p className="mt-2 text-slate-400">
          View your previously submitted code reviews.
        </p>

        {loading && (
          <p className="mt-8 text-slate-400">
            Loading review history...
          </p>
        )}

        {error && (
          <p className="mt-8 text-red-400">{error}</p>
        )}

        {!loading && !error && reviews.length === 0 && (
          <p className="mt-8 text-slate-400">
            No previous reviews found.
          </p>
        )}

        <div className="mt-8 space-y-4">
          {reviews.map((review) => {
            const reviewId = review.id || review.review_id;

            const fileName =
              review.project?.project_name ||
              review.filename ||
              "Unknown File";

            return (
              <div
                key={reviewId}
                className="rounded-xl border border-slate-800 bg-slate-900 p-6"
              >
                <h2 className="text-lg font-semibold text-blue-400">
                  {fileName}
                </h2>

                <p className="mt-2 text-sm text-slate-400">
                  Status: {review.status || "Completed"}
                </p>

                <p className="mt-2 text-sm text-slate-400">
                  Quality Rating: {review.review_score ?? "N/A"}/10
                </p>

                <p className="mt-2 text-sm text-slate-400">
                  Review ID: {reviewId}
                </p>

                <p className="mt-2 text-sm text-slate-400">
                  Date: {review.created_at
                    ? new Date(review.created_at).toLocaleString()
                    : "Not available"}
                </p>

                <Link
                  to={`/history/${reviewId}`}
                  className="mt-4 inline-block rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold hover:bg-blue-700"
                >
                  View Details
                </Link>
              </div>
            );
          })}
        </div>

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
