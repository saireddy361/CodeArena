import { Routes, Route } from "react-router-dom";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Problems from "./pages/Problems";
import ProblemDetails from "./pages/ProblemDetails";
import Submissions from "./pages/Submissions";
import Leaderboard from "./pages/Leaderboard";
import Profile from "./pages/Profile";
import ForgotPassword from "./pages/ForgotPassword";
import AdminDashboard from "./pages/AdminDashboard";
import ManageProblems from "./pages/ManageProblems";
import ManageUsers from "./pages/ManageUsers";
import ManageSubmissions from "./pages/ManageSubmissions";
import Sandbox from "./pages/Sandbox";
import Assessments from "./pages/assessment/Assessments";
import CreateAssessment from "./pages/assessment/CreateAssessment";
import HostDashboard from "./pages/assessment/HostDashboard";
import JoinAssessment from "./pages/assessment/JoinAssessment";
import WaitingRoom from "./pages/assessment/WaitingRoom";
import AssessmentArena from "./pages/assessment/AssessmentArena";
import AssessmentResults from "./pages/assessment/AssessmentResults";
import ProtectedRoute from "./components/ProtectedRoute";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />

      {/* Guest assessment flow — no CodeArena account */}
      <Route path="/assessments/join" element={<JoinAssessment />} />
      <Route path="/assessments/join/:code" element={<JoinAssessment />} />
      <Route path="/assessments/waiting" element={<WaitingRoom />} />
      <Route path="/assessments/arena" element={<AssessmentArena />} />
      <Route path="/assessments/results" element={<AssessmentResults />} />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/sandbox"
        element={
          <ProtectedRoute>
            <Sandbox />
          </ProtectedRoute>
        }
      />
      <Route
        path="/assessments"
        element={
          <ProtectedRoute>
            <Assessments />
          </ProtectedRoute>
        }
      />
      <Route
        path="/assessments/create"
        element={
          <ProtectedRoute>
            <CreateAssessment />
          </ProtectedRoute>
        }
      />
      <Route
        path="/assessments/:id/host"
        element={
          <ProtectedRoute>
            <HostDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/problems"
        element={
          <ProtectedRoute>
            <Problems />
          </ProtectedRoute>
        }
      />
      <Route
        path="/problems/:id"
        element={
          <ProtectedRoute>
            <ProblemDetails />
          </ProtectedRoute>
        }
      />
      <Route
        path="/submissions"
        element={
          <ProtectedRoute>
            <Submissions />
          </ProtectedRoute>
        }
      />
      <Route
        path="/leaderboard"
        element={
          <ProtectedRoute>
            <Leaderboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin"
        element={
          <ProtectedRoute role="ADMIN">
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/problems"
        element={
          <ProtectedRoute role="ADMIN">
            <ManageProblems />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <ProtectedRoute role="ADMIN">
            <ManageUsers />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/submissions"
        element={
          <ProtectedRoute role="ADMIN">
            <ManageSubmissions />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

export default App;
