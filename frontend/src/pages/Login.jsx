import { useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { useLocation, useNavigate } from "react-router-dom";

const Login = ({ onLogin }) => {
  const [currentState, setCurrentState] = useState("Login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  const requestedPath = location.state?.from;
  const redirectPath =
    typeof requestedPath === "string" &&
    requestedPath.startsWith("/") &&
    !requestedPath.startsWith("//")
      ? requestedPath
      : "/";

  const onSubmitHandler = async (e) => {
    e.preventDefault();

    try {
      if (currentState === "Login") {
        const response = await axios.post("http://localhost:3000/auth/login", {
          email,
          password,
        });

        if (response.data.success) {
          onLogin(response.data.token);
          navigate(redirectPath, { replace: true });
        } else {
          toast.error(response.data.message);
        }
      } else {
        const response = await axios.post(
          "http://localhost:3000/auth/register",
          { name, email, password },
        );

        if (response.data.success) {
          onLogin(response.data.token);
          navigate(redirectPath, { replace: true });
        } else {
          toast.error(response.data.message);
        }
      }
    } catch (error) {
      console.log(error);
      toast.error(error.response?.data?.message || error.message);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f3f6f1] px-4 py-10 text-[#243b36]">
      <form
        onSubmit={onSubmitHandler}
        className="flex w-full max-w-96 flex-col items-center gap-4 rounded-2xl border border-[#e2e9e3] bg-[#fffdf8] p-8 shadow-[0_18px_50px_rgba(36,59,54,0.10)] sm:p-10"
      >
        <div className="mb-2 flex flex-col items-center gap-2">
          <span className="h-1 w-10 rounded-full bg-[#d5a45e]" />
          <h1 className="prata-regular text-3xl text-[#275c52]">
            {currentState}
          </h1>
          <p className="text-center text-sm text-[#71827b]">
            {currentState === "Login"
              ? "Welcome back to your care circle."
              : "Create an account to join your care circle."}
          </p>
        </div>

        {currentState === "Login" ? null : (
          <input
            className="w-full rounded-lg border border-[#d5e0d9] bg-white px-4 py-3 text-[#243b36] outline-none transition placeholder:text-[#94a39c] focus:border-[#4f8a78] focus:ring-2 focus:ring-[#4f8a78]/20"
            value={name}
            onChange={(e) => setName(e.target.value)}
            type="text"
            name="name"
            placeholder="Your name"
            required
          />
        )}
        <input
          className="w-full rounded-lg border border-[#d5e0d9] bg-white px-4 py-3 text-[#243b36] outline-none transition placeholder:text-[#94a39c] focus:border-[#4f8a78] focus:ring-2 focus:ring-[#4f8a78]/20"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          type="email"
          name="email"
          placeholder="Email address"
          required
        />

        <input
          className="w-full rounded-lg border border-[#d5e0d9] bg-white px-4 py-3 text-[#243b36] outline-none transition placeholder:text-[#94a39c] focus:border-[#4f8a78] focus:ring-2 focus:ring-[#4f8a78]/20"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          type="password"
          name="password"
          placeholder="Password"
          required
        />

        <div className="mt-1 flex w-full justify-end text-sm">
          {currentState === "Login" ? (
            <button
              className="cursor-pointer text-[#4f7869] transition hover:text-[#275c52]"
              onClick={() => setCurrentState("Signup")}
              type="button"
            >
              Create account
            </button>
          ) : (
            <button
              className="cursor-pointer text-[#4f7869] transition hover:text-[#275c52]"
              onClick={() => setCurrentState("Login")}
              type="button"
            >
              Already have an account
            </button>
          )}
        </div>

        <button
          className="mt-2 w-full rounded-lg bg-[#275c52] px-5 py-3 text-base font-medium text-white transition hover:bg-[#1e493f] focus:outline-none focus:ring-2 focus:ring-[#4f8a78] focus:ring-offset-2"
          type="submit"
        >
          {currentState}
        </button>
      </form>
    </main>
  );
};

export default Login;
