import styles from "./Login.module.css";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useLogin, useRegister } from "../../hooks/userHooks.js";
import { Eye, EyeOff } from "lucide-react";

export default function Login() {
  const [searchParams, setSearchParams] = useSearchParams();

  const isRegister = searchParams.get("mode") === "register";

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [passwordVisibility, setPasswordVisibility] = useState(false);

  const navigate = useNavigate();
  const {
    mutate: login,
    isPending: isLoggingIn,
    error: loginError,
    reset: resetLogin,
  } = useLogin();

  const {
    mutate: register,
    isPending: isRegistering,
    error: registerError,
    reset: resetRegister,
  } = useRegister();

  const submitAuth = isRegister ? register : login;
  const activeError = isRegister ? registerError : loginError;
  const isSubmitting = isLoggingIn || isRegistering;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    submitAuth(
      { username, password },
      {
        onSuccess: () => {
          navigate(isRegister ? "/login" : "/");
        },
      },
    );
  };

  const toggleMode = () => {
    resetLogin();
    resetRegister();
    setSearchParams(
      { mode: isRegister ? "login" : "register" },
      { replace: true },
    );
  };

  return (
    <section className={styles.section}>
      <h1>{isRegister ? "Rejestracja" : "Logowanie"}</h1>

      <form onSubmit={handleSubmit}>
        <label>
          Nazwa użytkownika
          <input
            type="text"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            required
          />
        </label>

        <label className={styles.passwordLabel}>
          Hasło
          <input
            type={passwordVisibility ? "text" : "password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          {passwordVisibility ? (
            <EyeOff
              className={styles.eyeIcon}
              onClick={() => setPasswordVisibility((prev) => !prev)}
            />
          ) : (
            <Eye
              className={styles.eyeIcon}
              onClick={() => setPasswordVisibility((prev) => !prev)}
            />
          )}
        </label>

        <button
          className={styles.loginbtn}
          type="submit"
          disabled={isSubmitting}
        >
          {isLoggingIn
            ? "Logowanie…"
            : isRegistering
              ? "Rejestrowanie…"
              : isRegister
                ? "Zarejestruj się"
                : "Zaloguj się"}
        </button>

        {activeError && <p>{activeError.message}</p>}
      </form>

      <button className={styles.toggleBtn} type="button" onClick={toggleMode}>
        {isRegister
          ? "Masz już konto? Zaloguj się"
          : "Nie masz konta? Zarejestruj się"}
      </button>
    </section>
  );
}
