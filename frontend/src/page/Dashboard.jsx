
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

  const isDark = theme === "dark";

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  // Consistent colors for both themes
  const colors = {
    page: isDark ? "#020617" : "#f8fafc",
    sidebar: isDark ? "#0f172a" : "#ffffff",
    card: isDark ? "#0f172a" : "#ffffff",
    primary: isDark ? "#f8fafc" : "#0f172a",
    secondary: isDark ? "#cbd5e1" : "#334155",
    muted: isDark ? "#94a3b8" : "#475569",
    border: isDark ? "#334155" : "#cbd5e1",
    hover: isDark ? "#1e293b" : "#f1f5f9",
  };

  const cardStyle = {
    backgroundColor: colors.card,
    borderColor: colors.border,
  };

  const navStyle = {
    color: isDark ? "#e2e8f0" : "#334155",
    backgroundColor: "transparent",
  };

  // Solid backgrounds prevent gradient-related text contrast problems.
  const heroStyle = {
    backgroundColor: isDark ? "#172554" : "#eff6ff",
    borderColor: isDark ? "#334155" : "#bfdbfe",
  };

  const primaryButtonStyle = {
    backgroundColor: "#2563eb",
    color: "#ffffff",
    borderColor: "#2563eb",
  };

  const handleHover = (e, backgroundColor) => {
    e.currentTarget.style.backgroundColor = backgroundColor;
  };

  const handleLeave = (e) => {
    e.currentTarget.style.backgroundColor = "transparent";
  };

  const navigationLinks = [
    { to: "/review", label: "New Code Review", icon: Code2 },
    { to: "/refactor", label: "AI Code Refactoring", icon: WandSparkles },
    { to: "/upload", label: "Upload Code File", icon: UploadCloud },
    { to: "/history", label: "Review History", icon: History },
    { to: "/analytics", label: "Repository Analytics", icon: BarChart3 },
    { to: "/comparison", label: "Repository Comparison", icon: GitCompareArrows },
    { to: "/workspaces", label: "Team Workspaces", icon: Users },
    { to: "/profile", label: "My Profile", icon: User },
  ];

  const featureCards = [
    {
      title: "Code Analysis",
      description: "Analyze your source code with AI.",
      icon: Code2,
      iconColor: "#3b82f6",
    },
    {
      title: "Security Detection",
      description: "Identify potential security issues.",
      icon: ShieldCheck,
      iconColor: "#10b981",
    },
    {
      title: "Review History",
      description: "Access your previous code reviews.",
      icon: History,
      iconColor: "#a855f7",
    },
  ];

  const linkedCards = [
    {
      to: "/analytics",
      title: "Repository Analytics",
      description:
        "View quality scores, issue statistics and review trends.",
      action: "View Analytics →",
      icon: BarChart3,
      iconColor: "#06b6d4",
      actionColor: "#3b82f6",
    },
    {
      to: "/refactor",
      title: "AI Code Refactoring",
      description:
        "Improve code quality and generate cleaner code using AI.",
      action: "Refactor Code →",
      icon: WandSparkles,
      iconColor: "#a855f7",
      actionColor: "#a855f7",
    },
    {
      to: "/comparison",
      title: "Repository Comparison",
      description:
        "Compare two code reviews, track quality changes and identify newly resolved issues.",
      action: "Compare Reviews →",
      icon: GitCompareArrows,
      iconColor: "#3b82f6",
      actionColor: "#3b82f6",
    },
    {
      to: "/workspaces",
      title: "Team Workspaces",
      description:
        "Create collaborative workspaces, invite developers and manage team members.",
      action: "Manage Workspaces →",
      icon: Users,
      iconColor: "#6366f1",
      actionColor: "#6366f1",
    },
  ];

  return (
    <div
      className="flex min-h-screen"
      style={{
        backgroundColor: colors.page,
        color: colors.primary,
      }}
    >
      {/* Sidebar */}
      <aside
        className="hidden w-64 shrink-0 border-r p-6 md:block"
        style={{
          backgroundColor: colors.sidebar,
          borderColor: colors.border,
        }}
      >
        <h2
          className="text-xl font-bold"
          style={{ color: "#3b82f6" }}
        >
          AI Code Review
        </h2>

        <nav className="mt-10 space-y-3">
          <Link
            to="/dashboard"
            className="flex items-center gap-3 rounded-lg bg-blue-600 p-3 font-medium transition hover:bg-blue-700"
            style={{ color: "#ffffff" }}
          >
            <LayoutDashboard size={20} />
            <span>Dashboard</span>
          </Link>

          {navigationLinks.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex items-center gap-3 rounded-lg p-3 font-medium transition"
              style={navStyle}
              onMouseEnter={(e) =>
                handleHover(e, colors.hover)
              }
              onMouseLeave={handleLeave}
            >
              <Icon size={20} />
              {label}
            </Link>
          ))}
        </nav>

        <button
          onClick={handleLogout}
          className="mt-12 flex w-full items-center gap-3 rounded-lg p-3 font-medium transition"
          style={{ color: "#ef4444" }}
          onMouseEnter={(e) =>
            handleHover(e, colors.hover)
          }
          onMouseLeave={handleLeave}
        >
          <LogOut size={20} />
          Logout
        </button>
      </aside>

      {/* Main Content */}
      <main
        className="min-w-0 flex-1 p-6 md:p-10"
        style={{ color: colors.primary }}
      >
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1
              className="text-3xl font-bold"
              style={{ color: colors.primary }}
            >
              Dashboard
            </h1>

            <p
              className="mt-2"
              style={{ color: colors.secondary }}
            >
              Welcome to your AI-powered code review workspace.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={toggleTheme}
              className="flex items-center gap-2 rounded-lg border px-4 py-2 font-medium transition"
              style={{
                backgroundColor: colors.card,
                color: colors.primary,
                borderColor: colors.border,
              }}
            >
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
              {isDark ? "Light Mode" : "Dark Mode"}
            </button>

            <div
              className="rounded-lg border px-4 py-2"
              style={{
                backgroundColor: colors.card,
                color: colors.primary,
                borderColor: colors.border,
              }}
            >
              {user?.name ||
                user?.username ||
                user?.email ||
                "Developer"}
            </div>
          </div>
        </header>

        {/* Hero Section */}
        <section
          className="mt-10 rounded-2xl border p-8 transition-colors duration-300"
          style={heroStyle}
        >
          <Sparkles
            className="mb-4"
            color="#60a5fa"
            size={32}
          />

          <h2
            className="text-2xl font-bold"
            style={{
              color: isDark ? "#ffffff" : "#0f172a",
            }}
          >
            Improve Your Code with AI
          </h2>

          <p
            className="mt-3 max-w-xl"
            style={{
              color: isDark ? "#cbd5e1" : "#334155",
            }}
          >
            Detect bugs, identify security vulnerabilities,
            analyze complexity and receive intelligent suggestions.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/review"
              className="inline-block rounded-lg border px-6 py-3 font-semibold transition hover:bg-blue-700"
              style={primaryButtonStyle}
            >
              Start New Code Review
            </Link>

            <Link
              to="/upload"
              className="inline-flex items-center gap-2 rounded-lg border px-6 py-3 font-semibold transition"
              style={{
                backgroundColor: isDark ? "#1e293b" : "#ffffff",
                color: isDark ? "#f8fafc" : "#1e40af",
                borderColor: isDark ? "#64748b" : "#93c5fd",
              }}
            >
              <UploadCloud size={20} />
              Upload Code File
            </Link>

            <Link
              to="/refactor"
              className="inline-flex items-center gap-2 rounded-lg border px-6 py-3 font-semibold transition"
              style={{
                backgroundColor: isDark ? "#1e293b" : "#ffffff",
                color: isDark ? "#f8fafc" : "#6b21a8",
                borderColor: isDark ? "#a855f7" : "#c084fc",
              }}
            >
              <WandSparkles size={20} />
              Refactor Code
            </Link>
          </div>
        </section>

        {/* Feature Cards */}
        <section className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featureCards.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.title}
                className="rounded-xl border p-6"
                style={cardStyle}
              >
                <Icon
                  className="mb-4"
                  color={item.iconColor}
                  size={28}
                />

                <h3
                  className="font-semibold"
                  style={{ color: colors.primary }}
                >
                  {item.title}
                </h3>

                <p
                  className="mt-2 text-sm"
                  style={{ color: colors.muted }}
                >
                  {item.description}
                </p>
              </div>
            );
          })}

          {/* Linked Feature Cards */}
          {linkedCards.map((item) => {
            const Icon = item.icon;

            return (
              <Link
                key={item.to}
                to={item.to}
                className="rounded-xl border p-6 transition"
                style={cardStyle}
                onMouseEnter={(e) =>
                  handleHover(e, colors.hover)
                }
                onMouseLeave={(e) =>
                  handleHover(e, colors.card)
                }
              >
                <Icon
                  className="mb-4"
                  color={item.iconColor}
                  size={28}
                />

                <h3
                  className="font-semibold"
                  style={{ color: colors.primary }}
                >
                  {item.title}
                </h3>

                <p
                  className="mt-2 text-sm"
                  style={{ color: colors.muted }}
                >
                  {item.description}
                </p>

                <span
                  className="mt-4 inline-block text-sm font-semibold"
                  style={{ color: item.actionColor }}
                >
                  {item.action}
                </span>
              </Link>
            );
          })}
        </section>
      </main>
    </div>
  );
}

export default Dashboard;
