/**
 * AuthCard - Glassmorphism card wrapper for authentication forms
 *
 * Provides consistent styling across Login, Register, and Forgot Password forms.
 * Features:
 * - Glassmorphism effect with backdrop blur
 * - Smooth hover transitions
 * - Dark/light theme support
 * - Staggered child animations
 */
export default function AuthCard({ children, className = "" }) {
  return (
    <div className={`auth-card ${className}`.trim()}>
      {children}
    </div>
  );
}