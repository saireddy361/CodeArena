import ThemeToggle from "../components/ThemeToggle";
import RegisterForm from "../components/auth/RegisterForm";

export default function Register() {
  return (
    <div className="auth-shell">
      <div className="auth-theme-bar">
        <ThemeToggle />
      </div>
      <RegisterForm />
    </div>
  );
}
