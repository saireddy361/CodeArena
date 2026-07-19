import ThemeToggle from "../components/ThemeToggle";
import LoginForm from "../components/auth/LoginForm";

export default function Login() {
  return (
    <div className="auth-shell">
      <div className="auth-theme-bar">
        <ThemeToggle />
      </div>
      <LoginForm />
    </div>
  );
}
