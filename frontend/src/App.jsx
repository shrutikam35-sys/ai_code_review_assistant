
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./page/Login";
import Register from "./page/Register";
import Dashboard from "./page/Dashboard";
import Review from "./page/Review";
import ReviewResult from "./page/ReviewResult";
import History from "./page/History";
import HistoryDetails from "./page/HistoryDetails";
import Upload from "./page/Upload";
import Profile from "./page/Profile";
import ForgotPassword from "./page/ForgotPassword";
import ResetPassword from "./page/ResetPassword.jsx";
import Analytics from "./page/Analytics";
import Refactor from "./page/Refactor";
import OAuthCallback from "./page/OAuthCallback";
import Comparison from "./page/Comparison";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />

        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route path="/oauth/callback" element={<OAuthCallback />} />

        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/review" element={<Review />} />
        <Route path="/review-result" element={<ReviewResult />} />
        <Route path="/history" element={<History />} />
        <Route path="/history/:reviewId" element={<HistoryDetails />} />
        <Route path="/upload" element={<Upload />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/refactor" element={<Refactor />} />

        {/* Repository Comparison */}
        <Route path="/comparison" element={<Comparison />} />

        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
