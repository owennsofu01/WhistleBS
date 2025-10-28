import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { setUserSession, getUserSession } from "../components/Common/auth";
import { FiEye, FiEyeOff } from "react-icons/fi";

interface User {
  username: string;
  email: string;
  password: string;
  role: "admin" | "officer" | "hr"; // added hr
}

const users: User[] = [
  { username: "admin", email: "admin@example.com", password: "admin123", role: "admin" },
  { username: "John Banda", email: "john@example.com", password: "john123", role: "officer" },
  { username: "Mary Phiri", email: "mary@example.com", password: "mary123", role: "officer" },
  { username: "HR User", email: "hr@example.com", password: "hr123", role: "hr" }, // hr user
];

interface LoginProps {
  setLoggedInOfficer?: (name: string) => void;
}

const Login: React.FC<LoginProps> = ({ setLoggedInOfficer }) => {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const user = getUserSession();
    if (user) {
      if (user.role === "admin") navigate("/admin");
      else if (user.role === "officer" || user.role === "hr") navigate("/officer"); // hr uses officer dashboard
    }
  }, [navigate]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    setTimeout(() => {
      const user = users.find(
        (u) => (u.username === identifier || u.email === identifier) && u.password === password
      );

      if (!user) {
        setError("Invalid username/email or password");
        setLoading(false);
        return;
      }

      setUserSession({ username: user.username, role: user.role });

      if ((user.role === "officer" || user.role === "hr") && setLoggedInOfficer) {
        setLoggedInOfficer(user.username);
      }

      if (user.role === "admin") navigate("/admin");
      else if (user.role === "officer" || user.role === "hr") navigate("/officer"); // hr uses same dashboard

      setLoading(false);
    }, 1000);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-100 to-blue-200 p-4">
      <div className="bg-white p-10 rounded-2xl shadow-2xl w-full max-w-md transform transition duration-300 hover:scale-105">
        <h2 className="text-3xl font-bold text-gray-800 mb-6 text-center">Welcome Back</h2>

        {error && <p className="text-red-600 mb-4 text-center">{error}</p>}

        <form onSubmit={handleLogin} className="space-y-5">
          <input
            type="text"
            placeholder="Email or Username"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            className="w-full border border-gray-300 px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          />

          {/* Password field with visibility toggle */}
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-gray-300 px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 pr-12"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-3 text-gray-600 hover:text-gray-800"
            >
              {showPassword ? <FiEyeOff /> : <FiEye />}
            </button>
          </div>

          <button
            type="submit"
            className={`w-full flex items-center justify-center gap-2 bg-blue-600 text-white px-4 py-3 rounded-lg font-medium transition hover:bg-blue-700 ${
              loading ? "cursor-not-allowed opacity-70" : ""
            }`}
            disabled={loading}
          >
            {loading ? (
              <svg
                className="animate-spin h-5 w-5 text-white"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                ></path>
              </svg>
            ) : null}
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="mt-6 text-gray-500 text-center text-sm">
          Don't have an account? <span className="text-blue-600 font-medium">Contact Admin</span>
        </p>

        {/* Home button */}
        <div className="mt-6 text-center">
          <Link
            to="/"
            className="inline-block bg-gray-200 text-gray-800 px-6 py-2 rounded-lg hover:bg-gray-300 transition font-medium"
          >
            Go to Home
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
