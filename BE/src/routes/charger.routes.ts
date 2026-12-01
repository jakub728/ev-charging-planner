import { Router } from "express";
import { prisma } from "../db/prisma";

const chargerRouter = Router();

chargerRouter.get("/", async (_req, res) => {
  const chargers = await prisma.chargers.findMany();

  res.json(chargers);
});

chargerRouter.post("/seed", async (_req, res, next) => {
  try {
    const chargers = await prisma.chargers.createManyAndReturn({
      data: [
        {
          name: "Charger 1",
          location: "Londyn, Północ",
        },
        {
          name: "Charger 2",
          location: "Londyn, Południe",
        },
        {
          name: "Charger 3",
          location: "Kraków, Wschód",
        },
      ],
    });

    res.status(201).json(chargers);
  } catch (error) {
    next(error);
  }
});

export default chargerRouter;
