
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

import {
  LayoutDashboard,
  Code2,
  History,
  User,
  LogOut,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  Moon,
  Sun,
  BarChart3,
  WandSparkles,
  GitCompareArrows,
  Users,
} from "lucide-react";

function Dashboard() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex">
      {/* Sidebar */}
      <aside className="w-64 border-r border-slate-800 bg-slate-900 p-6 hidden md:block">
        <h2 className="text-xl font-bold text-blue-400">
          AI Code Review
        </h2>

        <nav className="mt-10 space-y-3">
          <Link
            to="/dashboard"
            className="flex gap-3 rounded-lg bg-blue-600 p-3"
          >
            <LayoutDashboard size={20} /> Dashboard
          </Link>

          <Link
            to="/review"
            className="flex gap-3 rounded-lg p-3 hover:bg-slate-800"
          >
            <Code2 size={20} /> New Code Review
          </Link>

          <Link
            to="/refactor"
            className="flex gap-3 rounded-lg p-3 hover:bg-slate-800"
          >
            <WandSparkles size={20} /> AI Code Refactoring
          </Link>

          <Link
            to="/upload"
            className="flex gap-3 rounded-lg p-3 hover:bg-slate-800"
          >
            <UploadCloud size={20} /> Upload Code File
          </Link>

          <Link
            to="/history"
            className="flex gap-3 rounded-lg p-3 hover:bg-slate-800"
          >
            <History size={20} /> Review History
          </Link>

          <Link
            to="/analytics"
            className="flex gap-3 rounded-lg p-3 hover:bg-slate-800"
          >
            <BarChart3 size={20} /> Repository Analytics
          </Link>

          <Link
            to="/comparison"
            className="flex gap-3 rounded-lg p-3 hover:bg-slate-800"
          >
            <GitCompareArrows size={20} /> Repository Comparison
          </Link>

          <Link
            to="/workspaces"
            className="flex gap-3 rounded-lg p-3 hover:bg-slate-800"
          >
            <Users size={20} /> Team Workspaces
          </Link>

          <Link
            to="/profile"
            className="flex gap-3 rounded-lg p-3 hover:bg-slate-800"
          >
            <User size={20} /> My Profile
          </Link>
        </nav>

        <button
          onClick={handleLogout}
          className="mt-12 flex w-full gap-3 rounded-lg p-3 text-red-400 hover:bg-slate-800"
        >
          <LogOut size={20} /> Logout
        </button>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-10">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Dashboard</h1>
            <p className="mt-2 text-slate-400">
              Welcome to your AI-powered code review workspace.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={toggleTheme}
              className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 hover:bg-slate-800"
            >
              {theme === "dark" ? (
                <Sun size={18} />
              ) : (
                <Moon size={18} />
              )}

              {theme === "dark" ? "Light Mode" : "Dark Mode"}
            </button>

            <div className="rounded-lg border border-slate-700 px-4 py-2">
              {user?.name || user?.username || user?.email || "Developer"}
            </div>
          </div>
        </header>

        {/* Hero Section */}
        <section className="mt-10 rounded-2xl border border-blue-900 bg-gradient-to-r from-blue-950 to-slate-900 p-8">
          <Sparkles className="mb-4 text-blue-400" size={32} />

          <h2 className="text-2xl font-bold">
            Improve Your Code with AI
          </h2>

          <p className="mt-3 max-w-xl text-slate-300">
            Detect bugs, identify security vulnerabilities,
            analyze complexity and receive intelligent suggestions.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/review"
              className="inline-block rounded-lg bg-blue-600 px-6 py-3 font-semibold hover:bg-blue-700"
            >
              Start New Code Review
            </Link>

            <Link
              to="/upload"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-600 px-6 py-3 font-semibold hover:bg-slate-800"
            >
              <UploadCloud size={20} />
              Upload Code File
            </Link>

            <Link
              to="/refactor"
              className="inline-flex items-center gap-2 rounded-lg border border-purple-500 px-6 py-3 font-semibold hover:bg-purple-900"
            >
              <WandSparkles size={20} />
              Refactor Code
            </Link>
          </div>
        </section>

        {/* Feature Cards */}
        <section className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
            <Code2 className="mb-4 text-blue-400" size={28} />
            <h3 className="font-semibold">Code Analysis</h3>
            <p className="mt-2 text-sm text-slate-400">
              Analyze your source code with AI.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
            <ShieldCheck className="mb-4 text-green-400" size={28} />
            <h3 className="font-semibold">Security Detection</h3>
            <p className="mt-2 text-sm text-slate-400">
              Identify potential security issues.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
            <History className="mb-4 text-purple-400" size={28} />
            <h3 className="font-semibold">Review History</h3>
            <p className="mt-2 text-sm text-slate-400">
              Access your previous code reviews.
            </p>
          </div>

          <Link
            to="/analytics"
            className="rounded-xl border border-slate-800 bg-slate-900 p-6 transition hover:border-blue-500 hover:bg-slate-800"
          >
            <BarChart3 className="mb-4 text-cyan-400" size={28} />
            <h3 className="font-semibold">Repository Analytics</h3>
            <p className="mt-2 text-sm text-slate-400">
              View quality scores, issue statistics and review trends.
            </p>
            <span className="mt-4 inline-block text-sm font-semibold text-blue-400">
              View Analytics →
            </span>
          </Link>

          <Link
            to="/refactor"
            className="rounded-xl border border-slate-800 bg-slate-900 p-6 transition hover:border-purple-500 hover:bg-slate-800"
          >
            <WandSparkles className="mb-4 text-purple-400" size={28} />
            <h3 className="font-semibold">AI Code Refactoring</h3>
            <p className="mt-2 text-sm text-slate-400">
              Improve code quality and generate cleaner code using AI.
            </p>
            <span className="mt-4 inline-block text-sm font-semibold text-purple-400">
              Refactor Code →
            </span>
          </Link>

          <Link
            to="/comparison"
            className="rounded-xl border border-slate-800 bg-slate-900 p-6 transition hover:border-blue-500 hover:bg-slate-800"
          >
            <GitCompareArrows className="mb-4 text-blue-400" size={28} />
            <h3 className="font-semibold">Repository Comparison</h3>
            <p className="mt-2 text-sm text-slate-400">
              Compare two code reviews, track quality changes
              and identify newly resolved issues.
            </p>
            <span className="mt-4 inline-block text-sm font-semibold text-blue-400">
              Compare Reviews →
            </span>
          </Link>

          {/* Team Workspaces */}
          <Link
            to="/workspaces"
            className="rounded-xl border border-slate-800 bg-slate-900 p-6 transition hover:border-indigo-500 hover:bg-slate-800"
          >
            <Users className="mb-4 text-indigo-400" size={28} />
            <h3 className="font-semibold">Team Workspaces</h3>
            <p className="mt-2 text-sm text-slate-400">
              Create collaborative workspaces, invite developers
              and manage team members.
            </p>
            <span className="mt-4 inline-block text-sm font-semibold text-indigo-400">
              Manage Workspaces →
            </span>
          </Link>

        </section>
      </main>
    </div>
  );
}

export default Dashboard;
