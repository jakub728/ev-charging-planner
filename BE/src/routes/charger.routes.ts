import { Router } from "express";
import { prisma } from "../db/prisma.js";

const chargerRouter = Router();

// https://ev.sulisz.pl/api/charger/
//? WSZYSTKIE ŁADOWARKI
chargerRouter.get("/", async (_req, res) => {
  const chargers = await prisma.charger.findMany();

  res.json(chargers);
});

// /api/charger/:chargerId
//? ŁADOWARKA PO ID
chargerRouter.get("/:chargerId", async (_req, res) => {
  const { chargerId } = _req.params;

  const charger = await prisma.charger.findFirst({
    where: {
      id: chargerId,
    },
    include: {
      reservations: true,
    },
  });

  if (!charger) {
    return res.status(404).json({
      message: "Nie znaleziono ładowarki o podanym ID",
    });
  }

  res.json(charger);
});

// https://ev.sulisz.pl/api/charger/seed
//? SEED ŁADOWAREK
// chargerRouter.post("/seed", async (_req, res, next) => {
//   try {
//     const chargers = await prisma.charger.createManyAndReturn({
//       data: [
//         {
//           name: "Charger 1",
//           location: "Londyn, Północ",
//         },
//         {
//           name: "Charger 2",
//           location: "Londyn, Południe",
//         },
//         {
//           name: "Charger 3",
//           location: "Kraków, Wschód",
//         },
//       ],
//     });

//     res.status(201).json(chargers);
//   } catch (error) {
//     next(error);
//   }
// });

export default chargerRouter;
