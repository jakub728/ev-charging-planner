import { api } from "./api";

export type Charger = {
  id: string;
  name: string;
  location: string;
};

export type Reservation = {
  id: string;
  userId: string;
  chargerId: string;
  start: string;
  end: string;
  createdAt: string;
  charger: Charger;
};

export type CreateReservationPayload = {
  chargerId: string;
  start: string;
  end: string;
};

export type DeleteReservationResponse = {
  message: string;
};

export async function getMyReservations(): Promise<Reservation[]> {
  const { data } = await api.get<Reservation[]>("/reservation/my");
  return data;
}

export async function createReservation(
  payload: CreateReservationPayload,
): Promise<Reservation> {
  const { data } = await api.post<Reservation>("/reservation/add", payload);
  return data;
}

export async function deleteReservation(
  reservationId: string,
): Promise<DeleteReservationResponse> {
  const { data } = await api.delete<DeleteReservationResponse>(
    `/reservation/delete/${encodeURIComponent(reservationId)}`,
  );
  return data;
}
