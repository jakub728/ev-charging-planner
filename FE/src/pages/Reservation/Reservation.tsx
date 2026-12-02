import { useMemo, useState } from "react";
import styles from "./Reservation.module.css";
import { useNavigate } from "react-router-dom";
import { useCurrentUser } from "../../hooks/userHooks";
import {
  useCreateReservation,
  useDeleteReservation,
  useMyReservations,
} from "../../hooks/reservationHooks";
import { useCharger, useChargers } from "../../hooks/chargerHooks";
import { ChargerCalendar } from "../../components/Calendar/ChargerCalendar";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";

dayjs.extend(utc);
dayjs.extend(timezone);

const UK_TZ = "Europe/London";

const TIME_SLOTS = Array.from({ length: 48 }, (_, index) => {
  const hours = String(Math.floor(index / 2)).padStart(2, "0");
  const minutes = index % 2 === 0 ? "00" : "30";
  return `${hours}:${minutes}`;
});

function getUkBounds() {
  const nowUk = dayjs().tz(UK_TZ);
  const remainder = nowUk.minute() % 30;
  const minUk =
    remainder === 0
      ? nowUk.second(0).millisecond(0)
      : nowUk
          .add(30 - remainder, "minute")
          .second(0)
          .millisecond(0);

  const maxUk = minUk.add(7, "day");

  return {
    minUk,
    maxUk,
    minDateStr: minUk.format("YYYY-MM-DD"),
    maxDateStr: maxUk.format("YYYY-MM-DD"),
  };
}

export default function Reservation() {
  const [selectedChargerId, setSelectedChargerId] = useState<string>("");
  const [startDate, setStartDate] = useState<string>("");
  const [startTime, setStartTime] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [endTime, setEndTime] = useState<string>("");
  const [formError, setFormError] = useState<string | null>(null);
  const navigate = useNavigate();

  const { data: user } = useCurrentUser();

  const {
    data: chargers = [],
    isPending: isLoadingChargers,
    isError: isChargersError,
  } = useChargers();

  const {
    data: selectedCharger,
    isPending: isChargerPending,
    isError: isChargerError,
    isPlaceholderData: isChargerPlaceholder,
  } = useCharger(selectedChargerId || null);

  const {
    data: reservations = [],
    isPending,
    isError,
    error,
  } = useMyReservations();

  const createMutation = useCreateReservation();
  const deleteMutation = useDeleteReservation();

  const isChargerReady =
    !!selectedCharger &&
    selectedCharger.id === selectedChargerId &&
    !isChargerPending &&
    !isChargerPlaceholder;
  const busySlots = useMemo(
    () => (isChargerReady ? (selectedCharger?.reservations ?? []) : []),
    [isChargerReady, selectedCharger],
  );
  const { minUk, maxUk, minDateStr, maxDateStr } = getUkBounds();

  const startOptions = useMemo(() => {
    if (!startDate) return TIME_SLOTS;
    return TIME_SLOTS.filter((slot) => {
      const candidate = dayjs.tz(`${startDate}T${slot}`, UK_TZ);
      return !candidate.isBefore(minUk) && !candidate.isAfter(maxUk);
    });
  }, [startDate, minUk, maxUk]);

  const endOptions = useMemo(() => {
    if (!endDate) return TIME_SLOTS;
    const startCandidate =
      startDate && startTime
        ? dayjs.tz(`${startDate}T${startTime}`, UK_TZ)
        : null;

    return TIME_SLOTS.filter((slot) => {
      const candidate = dayjs.tz(`${endDate}T${slot}`, UK_TZ);
      if (candidate.isAfter(maxUk)) return false;
      if (startCandidate?.isValid()) {
        return candidate.isAfter(startCandidate);
      }
      return !candidate.isBefore(minUk);
    });
  }, [endDate, startDate, startTime, minUk, maxUk]);

  const clearDateTimeInputs = () => {
    setStartDate("");
    setStartTime("");
    setEndDate("");
    setEndTime("");
  };

  const resetForm = () => {
    clearDateTimeInputs();
    setFormError(null);
    createMutation.reset();
  };

  const handleAddReservation = () => {
    setFormError(null);
    createMutation.reset();

    if (
      !selectedChargerId ||
      !startDate ||
      !startTime ||
      !endDate ||
      !endTime
    ) {
      setFormError(
        "Wybierz ładowarkę oraz datę i godzinę początku oraz końca.",
      );
      return;
    }

    const startUk = dayjs.tz(`${startDate}T${startTime}`, UK_TZ);
    const endUk = dayjs.tz(`${endDate}T${endTime}`, UK_TZ);

    if (!startUk.isValid() || !endUk.isValid()) {
      setFormError("Nieprawidłowy format daty lub godziny.");
      return;
    }

    if (startUk.isBefore(minUk) || endUk.isAfter(maxUk)) {
      setFormError(
        "Rezerwacja musi mieścić się w przedziale od teraz do 7 dni do przodu.",
      );
      return;
    }

    if (!startUk.isBefore(endUk)) {
      setFormError(
        "Czas zakończenia musi być późniejszy niż czas rozpoczęcia.",
      );
      return;
    }

    createMutation.mutate(
      {
        chargerId: selectedChargerId,
        start: startUk.toISOString(),
        end: endUk.toISOString(),
      },
      {
        onSuccess: clearDateTimeInputs,
      },
    );
  };

  function formatReservationRange(startIso: string, endIso: string) {
    const startUk = dayjs.utc(startIso).tz(UK_TZ);
    const endUk = dayjs.utc(endIso).tz(UK_TZ);

    if (!startUk.isValid() || !endUk.isValid()) {
      return `${startIso} - ${endIso}`;
    }

    const sameDay = startUk.format("DD.MM.YYYY") === endUk.format("DD.MM.YYYY");
    const startFormatted = startUk.format("DD.MM.YYYY HH:mm");
    const endFormatted = sameDay
      ? endUk.format("HH:mm")
      : endUk.format("DD.MM.YYYY HH:mm");

    return `${startFormatted} - ${endFormatted}`;
  }

  if (!user) {
    return (
      <>
        <h1 className={styles.pageTitle}>Zaloguj aby zarezerwować ładowarkę</h1>
        <button
          type="button"
          className={styles.loginButton}
          onClick={() => navigate("/login")}
        >
          Przejdź do logowania
        </button>
      </>
    );
  }
  if (isPending || isLoadingChargers) return <p>Ładowanie rezerwacji…</p>;
  if (isError) return <p>Błąd: {error.message}</p>;

  return (
    <div className={styles.container}>
      <h1 className={styles.pageTitle}>Rezerwacja ładowarki</h1>

      <section className={styles.card}>
        <h2 className={styles.cardTitle}>1. Wybierz ładowarkę</h2>
        <select
          className={styles.select}
          value={selectedChargerId}
          onChange={(e) => {
            setSelectedChargerId(e.target.value);
            resetForm();
          }}
          disabled={isChargersError}
        >
          <option value="">— Wybierz ładowarkę —</option>
          {chargers.map((charger) => (
            <option key={charger.id} value={charger.id}>
              {charger.name} ({charger.location})
            </option>
          ))}
        </select>

        {isChargersError && (
          <p className={styles.error}>Nie udało się pobrać listy ładowarek.</p>
        )}

        {selectedChargerId &&
          (isChargerError ? (
            <p className={styles.error}>Nie udało się pobrać kalendarza.</p>
          ) : isChargerReady ? (
            <ChargerCalendar key={selectedChargerId} reservations={busySlots} />
          ) : (
            <p className={styles.hint}>Ładowanie kalendarza…</p>
          ))}
      </section>

      {selectedChargerId && (
        <section className={styles.card}>
          <h2 className={styles.cardTitle}>2. Wybierz termin</h2>
          <p className={styles.note}>
            Wszystkie godziny w czasie Londynu (UK). Rezerwacja do 7 dni do
            przodu.
          </p>

          <div className={styles.summary}>
            <fieldset className={styles.field}>
              <legend className={styles.legend}>Od</legend>
              <div className={styles.fieldRow}>
                <input
                  type="date"
                  className={styles.dateInput}
                  value={startDate}
                  min={minDateStr}
                  max={maxDateStr}
                  onChange={(e) => {
                    const nextStartDate = e.target.value;
                    setFormError(null);
                    setStartDate(nextStartDate);
                    if (
                      !endDate ||
                      (nextStartDate && endDate < nextStartDate)
                    ) {
                      setEndDate(nextStartDate);
                    }
                  }}
                />
                <select
                  className={styles.timeSelect}
                  value={startTime}
                  onChange={(e) => {
                    setFormError(null);
                    setStartTime(e.target.value);
                  }}
                >
                  <option value="" disabled>
                    Godzina…
                  </option>
                  {startOptions.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </fieldset>

            <fieldset className={styles.field}>
              <legend className={styles.legend}>Do</legend>
              <div className={styles.fieldRow}>
                <input
                  type="date"
                  className={styles.dateInput}
                  value={endDate}
                  min={startDate || minDateStr}
                  max={maxDateStr}
                  onChange={(e) => {
                    setFormError(null);
                    setEndDate(e.target.value);
                  }}
                />
                <select
                  className={styles.timeSelect}
                  value={endTime}
                  onChange={(e) => {
                    setFormError(null);
                    setEndTime(e.target.value);
                  }}
                >
                  <option value="" disabled>
                    Godzina…
                  </option>
                  {endOptions.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </fieldset>
          </div>

          {formError && <p className={styles.error}>{formError}</p>}
          {createMutation.isError && (
            <p className={styles.error}>{createMutation.error.message}</p>
          )}

          <div className={styles.actions}>
            <button
              type="button"
              className={styles.addButton}
              onClick={handleAddReservation}
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? "Rezerwuję…" : "Dodaj rezerwację"}
            </button>
          </div>
        </section>
      )}

      <section className={styles.card}>
        <h2 className={styles.cardTitle}>Moje rezerwacje</h2>
        {reservations.length > 0 ? (
          <ul className={styles.list}>
            {reservations.map((res) => (
              <li key={res.id} className={styles.listItem}>
                <div className={styles.listInfo}>
                  <span className={styles.listCharger}>
                    {res.charger?.name}
                  </span>
                  <span className={styles.listCharger}>
                    {res.charger?.location}
                  </span>
                  <span className={styles.listRange}>
                    {formatReservationRange(res.start, res.end)}
                  </span>
                </div>
                <button
                  type="button"
                  className={styles.cancelButton}
                  onClick={() => deleteMutation.mutate(res.id)}
                  disabled={
                    deleteMutation.isPending &&
                    deleteMutation.variables === res.id
                  }
                >
                  Anuluj
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.hint}>Brak rezerwacji.</p>
        )}
      </section>
    </div>
  );
}
