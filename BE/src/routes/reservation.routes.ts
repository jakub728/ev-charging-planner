import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { requireAuth } from "../middlewares/auth.js";

const reservationRouter = Router();

// https://ev.sulisz.pl/api/reservation/my
//? REZERWACJE ZALOGOWANEGO UŻYTKOWNIKA
reservationRouter.get("/my", requireAuth, async (_req, res, next) => {
  try {
    const reservations = await prisma.reservation.findMany({
      where: {
        userId: _req.userId,
      },
      include: {
        charger: true,
      },
    });
    res.json(reservations);
  } catch (error) {
    next(error);
  }
});

// https://ev.sulisz.pl/api/reservation/add
//? UTWORZENIE REZERWACJI
reservationRouter.post("/add", requireAuth, async (_req, res, next) => {
  try {
    const { chargerId, start, end } = _req.body;

    const startTime = new Date(start);
    const endTime = new Date(end);

    if (
      !_req.userId ||
      !chargerId ||
      Number.isNaN(startTime.getTime()) ||
      Number.isNaN(endTime.getTime())
    ) {
      return res.status(400).json({
        message: "Wszystkie pola są wymagane",
      });
    }

    if (startTime >= endTime) {
      return res.status(400).json({
        message: "Czas rozpoczęcia musi być inny niż czas zakończenia",
      });
    }

    const charger = await prisma.charger.findUnique({
      where: {
        id: chargerId,
      },
    });

    if (!charger) {
      return res.status(404).json({
        message: "Nie znaleziono ładowarki",
      });
    }

    const conflictingReservation = await prisma.reservation.findFirst({
      where: {
        chargerId,
        start: {
          lt: endTime,
        },
        end: {
          gt: startTime,
        },
      },
    });

    if (conflictingReservation) {
      return res.status(409).json({
        message: "Ładowarka jest już zarezerwowana w wybranym terminie",
      });
    }

    const reservation = await prisma.reservation.create({
      data: {
        userId: _req.userId,
        chargerId,
        start,
        end,
      },
    });

    res.status(201).json(reservation);
  } catch (error) {
    next(error);
  }
});

// https://ev.sulisz.pl/api/reservation/delete/:reservationId
//? ANULOWANIE REZERWACJI
reservationRouter.delete(
  "/delete/:reservationId",
  requireAuth,
  async (req, res, next) => {
    try {
      const reservationId = String(req.params.reservationId);

      if (!reservationId) {
        return res.status(400).json({
          message: "ID rezerwacji jest wymagane",
        });
      }

      const reservation = await prisma.reservation.findUnique({
        where: {
          id: reservationId,
        },
      });

      if (!reservation) {
        return res.status(404).json({
          message: "Nie znaleziono rezerwacji",
        });
      }

      if (reservation.userId !== req.userId) {
        return res.status(403).json({
          message: "Nie masz uprawnień do anulowania tej rezerwacji",
        });
      }

      await prisma.reservation.delete({
        where: {
          id: reservationId,
        },
      });

      res.json({
        message: "Rezerwacja została anulowana",
      });
    } catch (error) {
      next(error);
    }
  },
);

export default reservationRouter;
