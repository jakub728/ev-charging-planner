import styles from "./BestChargingTime.module.css";
import { useState } from "react";
import { useBestChargingWindow } from "../../hooks/energyHooks";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";

dayjs.extend(utc);
dayjs.extend(timezone);

const UK_TZ = "Europe/London";

export default function BestChargingTime() {
  const [hour, setHour] = useState<number | null>(null);
  const { data, isPending, isFetching, isError, error } =
    useBestChargingWindow(hour);

  const hasSelectedHour = hour !== null;

  return (
    <div className={styles.container}>
      <h2 className={styles.heading}>Najlepszy Czas Ładowania</h2>

      <div className={styles.toolbar}>
        <label className={styles.selectLabel}>
          Liczba godzin:
          <select
            className={styles.select}
            value={hour ?? ""}
            onChange={(e) =>
              setHour(e.target.value ? Number(e.target.value) : null)
            }
          >
            <option value="">Wybierz liczbę godzin</option>
            {[1, 2, 3, 4, 5, 6].map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
        </label>
      </div>

      {!hasSelectedHour && (
        <p className={styles.status}>
          Wybierz liczbę godzin, aby zobaczyć okno ładowania
        </p>
      )}

      {hasSelectedHour && (isPending || isFetching) && (
        <p className={styles.status}>Ładowanie danych…</p>
      )}

      {isError && (
        <p className={`${styles.status} ${styles.error}`}>
          Błąd: {error?.message || "Nie udało się pobrać danych"}
        </p>
      )}

      {hasSelectedHour && data && (
        <div className={styles.resultCard}>
          <p>
            <strong>Od</strong>{" "}
            {dayjs.utc(data.startTime).tz(UK_TZ).format("DD.MM.YYYY HH:mm")}{" "}
            <strong>do</strong>{" "}
            {dayjs.utc(data.endTime).tz(UK_TZ).format("DD.MM.YYYY HH:mm")}
          </p>

          <p>
            <strong>Procent czystej energii:</strong>{" "}
            <span style={{ color: "green" }}>{data.cleanEnergyPerc}%</span>
          </p>
        </div>
      )}
    </div>
  );
}
