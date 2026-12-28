
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";
import {
  Code2,
  TrendingUp,
  Award,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import api from "../services/api";

const COLORS = [
  "#3b82f6",
  "#22c55e",
  "#f59e0b",
  "#ef4444",
  "#a855f7",
  "#06b6d4",
];

// StatCard is declared outside Analytics to prevent
// component recreation during rendering.
function StatCard({ title, value, icon: Icon, color }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{title}</p>
        <Icon className={`h-6 w-6 ${color}`} />
      </div>
      <p className="mt-4 text-3xl font-bold text-white">
        {value}
      </p>
    </div>
  );
}

function Analytics() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch analytics when the user clicks Refresh or Retry.
  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/analytics/");
      setAnalytics(response.data);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          "Unable to load analytics."
      );
    } finally {
      setLoading(false);
    }
  };

  // Load analytics when the page first opens.
  useEffect(() => {
    let active = true;

    const loadAnalytics = async () => {
      try {
        const response = await api.get("/analytics/");

        if (active) {
          setAnalytics(response.data);
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.error ||
              "Unable to load analytics."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadAnalytics();

    return () => {
      active = false;
    };
  }, []);

  const overview = analytics?.overview || {};

  const scoreTrend = (analytics?.score_trend || []).map(
    (item) => ({
      ...item,
      name: item.filename,
    })
  );

  const categoryData = Object.entries(
    analytics?.issue_categories || {}
  ).map(([name, value]) => ({ name, value }));

  const severityData = Object.entries(
    analytics?.issue_severity || {}
  ).map(([name, value]) => ({ name, value }));

  const sourceData = Object.entries(
    analytics?.issue_sources || {}
  ).map(([name, value]) => ({ name, value }));

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 p-6 text-white">
        Loading analytics...
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-950 p-6 text-white">
        <h1 className="text-2xl font-bold">
          Repository Analytics
        </h1>

        <p className="mt-6 rounded-lg border border-red-800 bg-red-950 p-4 text-red-300">
          {error}
        </p>

        <button
          onClick={fetchAnalytics}
          className="mt-4 rounded-lg bg-blue-600 px-5 py-2 hover:bg-blue-700"
        >
          Retry
        </button>

        <Link
          to="/dashboard"
          className="ml-3 inline-block rounded-lg border border-slate-600 px-5 py-2"
        >
          Back to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 p-6 text-white">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">
              Repository Analytics
            </h1>
            <p className="mt-2 text-slate-400">
              Analyze code review performance and quality.
            </p>
          </div>

          <button
            onClick={fetchAnalytics}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 font-semibold hover:bg-blue-700"
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>

        {/* Overview Cards */}
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard
            title="Total Reviews"
            value={overview.total_reviews ?? 0}
            icon={Code2}
            color="text-blue-400"
          />

          <StatCard
            title="Average Score"
            value={`${overview.average_score ?? 0}/100`}
            icon={TrendingUp}
            color="text-green-400"
          />

          <StatCard
            title="Highest Score"
            value={`${overview.highest_score ?? 0}/100`}
            icon={Award}
            color="text-yellow-400"
          />

          <StatCard
            title="Lowest Score"
            value={`${overview.lowest_score ?? 0}/100`}
            icon={AlertTriangle}
            color="text-red-400"
          />

          <StatCard
            title="Total Issues"
            value={overview.total_issues ?? 0}
            icon={AlertTriangle}
            color="text-purple-400"
          />
        </div>

        {/* Score Trend */}
        <div className="mt-8 rounded-xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="mb-6 text-xl font-semibold">
            Code Quality Score Trend
          </h2>

          {scoreTrend.length === 0 ? (
            <p className="text-slate-400">
              No quality score data available yet.
            </p>
          ) : (
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={scoreTrend}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#334155"
                  />
                  <XAxis
                    dataKey="name"
                    stroke="#94a3b8"
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    stroke="#94a3b8"
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      border: "1px solid #334155",
                      color: "#fff",
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="score"
                    stroke="#3b82f6"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Issue Charts */}
        <div className="mt-8 grid gap-6 lg:grid-cols-2">

          {/* Category Chart */}
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
            <h2 className="mb-4 text-xl font-semibold">
              Issues by Category
            </h2>

            {categoryData.length === 0 ? (
              <p className="text-slate-400">
                No category data available.
              </p>
            ) : (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      dataKey="value"
                      nameKey="name"
                      outerRadius={100}
                      label
                    >
                      {categoryData.map((item, index) => (
                        <Cell
                          key={item.name}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Severity Chart */}
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
            <h2 className="mb-4 text-xl font-semibold">
              Issues by Severity
            </h2>

            {severityData.length === 0 ? (
              <p className="text-slate-400">
                No severity data available.
              </p>
            ) : (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={severityData}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#334155"
                    />
                    <XAxis dataKey="name" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip />
                    <Bar
                      dataKey="value"
                      fill="#3b82f6"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* Issue Sources */}
        <div className="mt-8 rounded-xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="mb-4 text-xl font-semibold">
            Issues by Source
          </h2>

          {sourceData.length === 0 ? (
            <p className="text-slate-400">
              No source data available.
            </p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sourceData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#334155"
                  />
                  <XAxis dataKey="name" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip />
                  <Bar
                    dataKey="value"
                    fill="#22c55e"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Recent Reviews */}
        <div className="mt-8 rounded-xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="mb-5 text-xl font-semibold">
            Recent Review Activity
          </h2>

          {!analytics?.recent_reviews?.length ? (
            <p className="text-slate-400">
              No recent reviews found.
            </p>
          ) : (
            <div className="space-y-4">
              {analytics.recent_reviews.map((review) => (
                <div
                  key={review.review_id}
                  className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4 last:border-0"
                >
                  <div>
                    <p className="font-semibold text-blue-400">
                      {review.filename}
                    </p>
                    <p className="mt-1 text-sm text-slate-400">
                      {review.date
                        ? new Date(review.date).toLocaleString()
                        : "Date unavailable"}
                    </p>
                    <p className="mt-1 text-sm text-slate-400">
                      Issues: {review.findings_count}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-lg font-bold text-green-400">
                      {review.score ?? "N/A"}
                      {review.score !== null ? "/100" : ""}
                    </p>
                    <Link
                      to={`/history/${review.review_id}`}
                      className="text-sm text-blue-400 hover:underline"
                    >
                      View Review
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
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

export default Analytics;
