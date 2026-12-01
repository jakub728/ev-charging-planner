import dayjs from "dayjs";
import utc from "dayjs/plugin/utc.js";
import timezone from "dayjs/plugin/timezone.js";

dayjs.extend(utc);
dayjs.extend(timezone);

export type GenerationPeriod = {
  from: string;
  to: string;
  generationmix: {
    fuel: string;
    perc: number;
  }[];
};

export type GenerationResponse = {
  data: GenerationPeriod[];
};

export type EnergyMixItem = {
  name: string;
  y: number;
};

export type DayEnergyMix = {
  label: string;
  from: string;
  to: string;
  energyMix: EnergyMixItem[];
  cleanEnergyMix: EnergyMixItem[];
};

export type DayEnergyMixResult = {
  energyMix: EnergyMixItem[];
  cleanEnergyMix: EnergyMixItem[];
};

export type CleanEnergyPeriod = {
  from: string;
  to: string;
  cleanPerc: number;
};

export type BestChargingWindow = {
  startTime: string;
  endTime: string;
  cleanEnergyPerc: number;
};

const CLEAN_FUELS = ["biomass", "nuclear", "hydro", "wind", "solar"];
const API_URL = "https://api.carbonintensity.org.uk";

export const getDayInEngland = (offsetDays: number) => {
  const day = dayjs().tz("Europe/London").startOf("day").add(offsetDays, "day");

  return {
    from: day.toISOString(),
    to: day.add(1, "day").toISOString(),
  };
};

export const get48Hours = () => {
  const now = dayjs().tz("Europe/London");

  const endOfTomorrow = dayjs().tz("Europe/London").add(1, "day").endOf("day");

  return {
    from: now.utc().format("YYYY-MM-DDTHH:mm[Z]"),
    to: endOfTomorrow.utc().format("YYYY-MM-DDTHH:mm[Z]"),
  };
};

export const calculateDayEnergyMix = (
  response: GenerationResponse,
): DayEnergyMixResult => {
  const fuelTotals: Record<string, number> = {};
  let periodCount = 0;

  for (const period of response.data) {
    periodCount += 1;

    for (const item of period.generationmix) {
      fuelTotals[item.fuel] = (fuelTotals[item.fuel] ?? 0) + item.perc;
    }
  }

  const energyMix: EnergyMixItem[] = Object.entries(fuelTotals)
    .map(([fuel, total]) => ({
      name: fuel,
      y: Number((total / periodCount).toFixed(2)),
    }))
    .sort((a, b) => b.y - a.y);

  const cleanTotal = CLEAN_FUELS.reduce(
    (sum, fuel) => sum + (fuelTotals[fuel] ?? 0),
    0,
  );

  const cleanPercentage = Number((cleanTotal / periodCount).toFixed(2));

  const restPercentage = Number((100 - cleanPercentage).toFixed(2));

  const cleanEnergyMix: EnergyMixItem[] = [
    {
      name: "clean",
      y: cleanPercentage,
    },
    {
      name: "rest",
      y: restPercentage,
    },
  ];

  return {
    energyMix,
    cleanEnergyMix,
  };
};

export const findBestChargingWindow = async (
  hours: number,
): Promise<BestChargingWindow> => {
  const range = get48Hours();

  const response = await fetch(
    `${API_URL}/generation/${range.from}/${range.to}`,
  );

  if (!response.ok) {
    throw new Error(`Carbon Intensity API error: ${response.status}`);
  }

  const data: GenerationResponse = await response.json();

  const periods: CleanEnergyPeriod[] = data.data.map((period) => {
    const cleanTotal = period.generationmix.reduce(
      (sum, item) => (CLEAN_FUELS.includes(item.fuel) ? sum + item.perc : sum),
      0,
    );

    return {
      from: period.from,
      to: period.to,
      cleanPerc: cleanTotal,
    };
  });

  const requiredPeriods = hours * 2;

  if (periods.length < requiredPeriods) {
    throw new Error("Za mało danych prognozy, aby znaleźć okno ładowania");
  }

  let bestStartIndex = 0;
  let bestCleanTotal = -1;

  for (let i = 0; i <= periods.length - requiredPeriods; i += 1) {
    const windowPeriods = periods.slice(i, i + requiredPeriods);

    const cleanTotal = windowPeriods.reduce(
      (sum, period) => sum + period.cleanPerc,
      0,
    );

    if (cleanTotal > bestCleanTotal) {
      bestCleanTotal = cleanTotal;
      bestStartIndex = i;
    }
  }

  const bestPeriods: CleanEnergyPeriod[] = periods.slice(
    bestStartIndex,
    bestStartIndex + requiredPeriods,
  );

  const averageClean = bestCleanTotal / requiredPeriods;

  return {
    startTime: bestPeriods[0].from,
    endTime: bestPeriods[bestPeriods.length - 1].to,
    cleanEnergyPerc: Number(averageClean.toFixed(2)),
  };
};
