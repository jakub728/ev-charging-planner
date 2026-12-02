import { useQuery } from "@tanstack/react-query";
import { getEnergyMix, getBestChargingWindow } from "../api/energy.js";

export function useEnergyMix() {
  return useQuery({
    queryKey: ["mix"],
    queryFn: getEnergyMix,
    staleTime: 10 * 60 * 1000,
  });
}

export function useBestChargingWindow(hour: number | null) {
  const isValidHour =
    typeof hour === "number" &&
    Number.isInteger(hour) &&
    hour >= 1 &&
    hour <= 6;

  return useQuery({
    queryKey: ["window", hour],
    queryFn: () => getBestChargingWindow(hour as number),
    enabled: isValidHour,
    staleTime: 10 * 60 * 1000,
  });
}
