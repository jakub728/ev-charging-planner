import { useQuery } from "@tanstack/react-query";
import {
  getChargerById,
  getChargers,
  type Charger,
  type ChargerWithReservations,
} from "../api/chargers";

export function useChargers() {
  return useQuery<Charger[]>({
    queryKey: ["chargers"],
    queryFn: getChargers,
    staleTime: 5 * 60 * 1000,
  });
}

export function useCharger(chargerId: string | null | undefined) {
  return useQuery<ChargerWithReservations>({
    queryKey: ["charger", chargerId],
    queryFn: () => getChargerById(chargerId as string),
    enabled: Boolean(chargerId),
    staleTime: 30 * 1000,
  });
}
