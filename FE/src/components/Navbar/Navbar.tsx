import styles from "./Navbar.module.css";
import { NavLink, useNavigate } from "react-router-dom";
import { Moon, Sun, House, UserRound } from "lucide-react";
import { useCurrentUser, useLogout } from "../../hooks/userHooks";
import { useState } from "react";

type NavbarProps = {
  isDark: boolean;
  onToggleTheme: () => void;
};

export default function Navbar({ isDark, onToggleTheme }: NavbarProps) {
  const { data: user } = useCurrentUser();
  const { mutate: logout, isPending, isError, error } = useLogout();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <nav className={styles.navbar}>
      <div className={styles.links}>
        <button
          type="button"
          className={styles.themeButton}
          onClick={onToggleTheme}
        >
          {isDark ? <Sun /> : <Moon />}
        </button>
        <NavLink to="/" className={styles.brand}>
          <House /> Home
        </NavLink>
      </div>
      <div className={styles.links}>
        <NavLink to="/energy-mix" className={styles.link}>
          Miks energetyczny Wielkiej Brytanii
        </NavLink>

        <NavLink to="/best-charging-time" className={styles.link}>
          Najlepszy czas ładowania
        </NavLink>

        
        <NavLink to="/reservation" className={styles.link}>
          Rezerwacja ładowarki
        </NavLink>

        {user ? (
          <div
            onMouseEnter={() => setIsMenuOpen(true)}
            onMouseLeave={() => setIsMenuOpen(false)}
            className={styles.userMenu}
          >
            <span className={styles.userBadge}>
              <UserRound size={18} />
              {user.username}
            </span>
            {isMenuOpen && (
              <div className={styles.userDropdown}>
                <button
                  type="button"
                  className={styles.dropdownButton}
                  disabled={isPending}
                  onClick={() => {
                    logout(undefined, {
                      onSuccess: () => {
                        setIsMenuOpen(false);
                        navigate("/login");
                      },
                    });
                  }}
                >
                  {isPending ? "Wylogowywanie..." : "Wyloguj"}
                </button>
                {isError && (
                  <span className={styles.dropdownError}>{error.message}</span>
                )}
              </div>
            )}
          </div>
        ) : (
          <NavLink to="/login" className={styles.link}>
            Zaloguj
          </NavLink>
        )}
      </div>
    </nav>
  );
}