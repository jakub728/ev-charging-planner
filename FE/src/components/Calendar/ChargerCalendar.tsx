import { useMemo } from "react";
import FullCalendar from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import themePlugin from "@fullcalendar/react/themes/classic";
import plLocale from "@fullcalendar/react/locales/pl";
import "@fullcalendar/react/skeleton.css";
import "@fullcalendar/react/themes/classic/theme.css";
import "@fullcalendar/react/themes/classic/palette.css";
import styles from "./ChargerCalendar.module.css";
import type { ChargerReservation } from "../../api/chargers";

type Props = {
  reservations: ChargerReservation[];
};

export function ChargerCalendar({ reservations }: Props) {
  const events = useMemo(
    () =>
      reservations.map((res) => ({
        id: res.id,
        title: "Zajęte",
        start: res.start,
        end: res.end,
      })),
    [reservations],
  );

  return (
    <div className={styles.calendarWrapper}>
      <FullCalendar
        className={styles.calendar}
        plugins={[timeGridPlugin, themePlugin]}
        timeZone="Europe/London"
        locale={plLocale}
        initialView="timeGridWeek"
        headerToolbar={{
          start: "title",
          end: "today prev,next timeGridWeek,timeGridDay",
        }}
        buttons={{
          today: { text: "Dzisiaj" },
          timeGridWeek: { text: "Tydzień" },
          timeGridDay: { text: "Dzień" },
        }}
        buttonGroupClass={styles.buttonGroup}
        buttonClass={(data) =>
          `${styles.button} ${data.isSelected ? styles.buttonSelected : ""}`
        }
        firstDay={1}
        allDaySlot={false}
        nowIndicator
        slotDuration="00:30:00"
        slotHeaderFormat={{ hour: "2-digit", minute: "2-digit", hour12: false }}
        eventTimeFormat={{ hour: "2-digit", minute: "2-digit", hour12: false }}
        scrollTime="08:00:00"
        height={620}
        events={events}
        eventColor="#e5484d"
        eventContrastColor="#ffffff"
        eventClass={styles.busyEvent}
        dayHeaderClass={styles.dayHeader}
        slotHeaderClass={styles.slotHeader}
      />
    </div>
  );
}
