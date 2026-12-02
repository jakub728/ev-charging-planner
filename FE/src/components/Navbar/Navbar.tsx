import styles from "./Navbar.module.css";
import { NavLink, useNavigate } from "react-router-dom";
import { Moon, Sun, House, UserRound, Menu, X } from "lucide-react";
import { useCurrentUser, useLogout } from "../../hooks/userHooks";
import { useState } from "react";

type NavbarProps = {
  isDark: boolean;
  onToggleTheme: () => void;
};

const NAV_LINKS = [
  { to: "/energy-mix", label: "Miks energetyczny Wielkiej Brytanii" },
  { to: "/best-charging-time", label: "Najlepszy czas ładowania" },
  { to: "/reservation", label: "Rezerwacja ładowarki" },
];

export default function Navbar({ isDark, onToggleTheme }: NavbarProps) {
  const { data: user } = useCurrentUser();
  const { mutate: logout, isPending, isError, error } = useLogout();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const navigate = useNavigate();

  const closeMobile = () => setIsMobileOpen(false);

  const handleLogout = () => {
    logout(undefined, {
      onSuccess: () => {
        setIsMenuOpen(false);
        closeMobile();
        navigate("/login");
      },
    });
  };

  return (
    <nav className={styles.navbar}>
      <div className={styles.links}>
        <button
          type="button"
          className={styles.themeButton}
          onClick={onToggleTheme}
          aria-label={isDark ? "Włącz jasny motyw" : "Włącz ciemny motyw"}
        >
          {isDark ? <Sun /> : <Moon />}
        </button>
        <NavLink to="/" className={styles.brand} onClick={closeMobile}>
          <House /> Home
        </NavLink>
      </div>

      {/* Desktop */}
      <div className={`${styles.links} ${styles.desktopLinks}`}>
        {NAV_LINKS.map((link) => (
          <NavLink key={link.to} to={link.to} className={styles.link}>
            {link.label}
          </NavLink>
        ))}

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
                  onClick={handleLogout}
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

      {/* Mobile: przycisk */}
      <button
        type="button"
        className={styles.menuButton}
        onClick={() => setIsMobileOpen((open) => !open)}
        aria-expanded={isMobileOpen}
        aria-controls="mobile-menu"
        aria-label={isMobileOpen ? "Zamknij menu" : "Otwórz menu"}
      >
        {isMobileOpen ? <X /> : <Menu />}
      </button>

      {/* Mobile: panel */}
      {isMobileOpen && (
        <div id="mobile-menu" className={styles.mobileMenu}>
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `${styles.mobileLink} ${isActive ? styles.mobileLinkActive : ""}`
              }
              onClick={closeMobile}
            >
              {link.label}
            </NavLink>
          ))}

          <div className={styles.mobileUser}>
            {user ? (
              <>
                <span className={styles.userBadge}>
                  <UserRound size={18} />
                  {user.username}
                </span>
                <button
                  type="button"
                  className={styles.mobileLogout}
                  disabled={isPending}
                  onClick={handleLogout}
                >
                  {isPending ? "Wylogowywanie..." : "Wyloguj"}
                </button>
                {isError && (
                  <span className={styles.dropdownError}>{error.message}</span>
                )}
              </>
            ) : (
              <NavLink
                to="/login"
                className={styles.mobileLink}
                onClick={closeMobile}
              >
                Zaloguj
              </NavLink>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
