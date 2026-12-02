import styles from "./EnergyMix.module.css";
import { useEffect, useRef, useState } from "react";
import Highcharts from "highcharts";
import { useEnergyMix } from "../../hooks/energyHooks";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";

dayjs.extend(utc);
dayjs.extend(timezone);

const UK_TZ = "Europe/London";

type ChartBoxProps = {
  options: Highcharts.Options;
};

const FUEL_LABELS: Record<string, string> = {
  wind: "Wiatr",
  gas: "Gaz",
  nuclear: "Atom",
  imports: "Import",
  biomass: "Biomasa",
  solar: "Słońce",
  hydro: "Woda",
  coal: "Węgiel",
  other: "Inne",
  clean: "Czysta energia",
  rest: "Pozostałe",
};

function ChartBox({ options }: ChartBoxProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const chart = Highcharts.chart(containerRef.current, options);

    return () => {
      chart.destroy();
    };
  }, [options]);

  return <div ref={containerRef} />;
}

export default function EnergyMix() {
  const { data, isPending, isError, error } = useEnergyMix();
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);

  if (isPending) {
    return <p className={styles.status}>Ładowanie danych…</p>;
  }

  if (isError) {
    return (
      <p className={`${styles.status} ${styles.error}`}>
        Błąd: {error.message}
      </p>
    );
  }

  const days = data?.days ?? [];
  const currentDay = days[selectedDayIndex] ?? days[0];

  if (!currentDay) {
    return <p className={styles.status}>Brak danych</p>;
  }

  const ukDate = dayjs.utc(currentDay?.from).tz(UK_TZ);
  const pieData = currentDay.energyMix.map((item) => ({
    ...item,
    name: FUEL_LABELS[item.name] ?? item.name,
  }));

  const cleanValue =
    currentDay.cleanEnergyMix.find((item) => item.name === "clean")?.y ?? 0;

  const pieOptions: Highcharts.Options = {
    chart: {
      type: "pie",
      height: 600,
      backgroundColor: "transparent",
    },
    credits: {
      enabled: false,
    },
    title: {
      text: `Miks paliw [${ukDate.format("DD.MM.YYYY")}]`,
      style: { color: "var(--text-h)" },
    },
    tooltip: {
      pointFormat: "{series.name}: <b>{point.y}%</b>",
    },
    legend: {
      itemStyle: {
        color: "var(--text)",
      },
      itemHoverStyle: {
        color: "var(--text-h)",
      },
    },
    plotOptions: {
      pie: {
        showInLegend: true,
        dataLabels: {
          enabled: true,
          color: "var(--text)",
          style: {
            color: "var(--text)",
            textOutline: "none",
          },
        },
      },
    },
    series: [
      {
        name: "Udział",
        type: "pie",
        data: pieData,
      },
    ],
  };

  const cleanBarOptions: Highcharts.Options = {
    chart: {
      type: "bar",
      height: 250,
      backgroundColor: "transparent",
    },
    credits: {
      enabled: false,
    },
    title: {
      text: `Czysta energia [${ukDate.format("DD.MM.YYYY")}]`,
      style: { color: "var(--text-h)" },
    },
    xAxis: {
      categories: [currentDay.label],
      labels: { style: { color: "var(--text)" } },
    },
    yAxis: {
      min: 0,
      max: 100,
      title: {
        text: "Udział (%)",
        style: { color: "var(--text)" },
      },
      labels: { style: { color: "var(--text)" } },
    },
    tooltip: {
      valueSuffix: "%",
    },
    legend: { enabled: false },
    series: [
      {
        name: "Clean",
        type: "bar",
        data: [cleanValue],
      },
    ],
  };

  return (
    <div className={styles.container}>
      <div className={styles.toolbar}>
        <label className={styles.selectLabel}>
          Dzień:
          <select
            className={styles.select}
            value={selectedDayIndex}
            onChange={(e) => setSelectedDayIndex(Number(e.target.value))}
          >
            {days.map((day, index) => (
              <option key={day.label} value={index}>
                {day.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className={styles.chartCard}>
        <ChartBox options={pieOptions} />
      </div>

      <div className={styles.chartCard}>
        <ChartBox options={cleanBarOptions} />
      </div>
    </div>
  );
}
