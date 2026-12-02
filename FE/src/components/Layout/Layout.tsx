import styles from "./Layout.module.css";
import { useEffect, useState } from "react";
import { Outlet } from "react-router";
import Navbar from "../Navbar/Navbar";

export function Layout() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const root = document.documentElement;

    if (isDark) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [isDark]);

  return (
    <>
      <Navbar
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
      />
      <main className={styles.main}>
        <Outlet />
      </main>
    </>
  );
}
