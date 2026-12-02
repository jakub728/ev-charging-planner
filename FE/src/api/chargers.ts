import { api } from "./api";

export type Charger = {
  id: string;
  name: string;
  location: string;
  createdAt: string;
};

export type ChargerReservation = {
  id: string;
  userId?: string;
  chargerId: string;
  start: string;
  end: string;
  createdAt?: string;
};

export type ChargerWithReservations = Charger & {
  reservations: ChargerReservation[];
};


export async function getChargers(): Promise<Charger[]> {
  const { data } = await api.get<Charger[]>("/charger/");
  return data;
}

export async function getChargerById(
  chargerId: string,
): Promise<ChargerWithReservations> {
  const { data } = await api.get<ChargerWithReservations>(
    `/charger/${encodeURIComponent(chargerId)}`,
  );
  return data;
}