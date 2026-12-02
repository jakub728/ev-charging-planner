import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createReservation,
  deleteReservation,
  getMyReservations,
  type CreateReservationPayload,
  type DeleteReservationResponse,
  type Reservation,
} from "../api/reservation";

export function useMyReservations() {
  return useQuery<Reservation[]>({
    queryKey: ["my_reservations"],
    queryFn: getMyReservations,
    staleTime: 60 * 1000,
  });
}

export function useCreateReservation() {
  const queryClient = useQueryClient();

  return useMutation<Reservation, Error, CreateReservationPayload>({
    mutationFn: createReservation,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["my_reservations"] }),
        queryClient.invalidateQueries({ queryKey: ["reservations"] }),
        queryClient.invalidateQueries({ queryKey: ["chargers"] }),
        queryClient.invalidateQueries({ queryKey: ["charger"] }),
      ]);
    },
  });
}

export function useDeleteReservation() {
  const queryClient = useQueryClient();

  return useMutation<DeleteReservationResponse, Error, string>({
    mutationFn: deleteReservation,
    onSuccess: async (_data, reservationId) => {
      queryClient.setQueryData(
        ["reservations", "my"],
        (prev: Reservation[] | undefined) =>
          prev ? prev.filter((item) => item.id !== reservationId) : prev,
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["my_reservations"] }),
        queryClient.invalidateQueries({ queryKey: ["reservations"] }),
        queryClient.invalidateQueries({ queryKey: ["chargers"] }),
        queryClient.invalidateQueries({ queryKey: ["charger"] }),
      ]);
    },
  });
}
