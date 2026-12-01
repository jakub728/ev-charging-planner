import { Router } from "express";
import {
  getDayInEngland,
  calculateDayEnergyMix,
  findBestChargingWindow,
  type DayEnergyMix,
} from "../utils/enegry.helper.js";

const energyRouter = Router();

const API_URL = "https://api.carbonintensity.org.uk";

const DAY_LABELS = ["Dziś", "Jutro", "Pojutrze"];


// https://ev.sulisz.pl/api/energy/mix 
//? POBIERANIE MIESZANKI ENERGII DLA 3 DNI
energyRouter.get("/mix", async (_req, res, next) => {
  try {
    const ranges = [getDayInEngland(0), getDayInEngland(1), getDayInEngland(2)];

    const responses = await Promise.all(
      ranges.map((range) =>
        fetch(`${API_URL}/generation/${range.from}/${range.to}`).then(
          (response) => {
            if (!response.ok) {
              throw new Error(`Carbon Intensity API error: ${response.status}`);
            }

            return response.json();
          },
        ),
      ),
    );
    const days: DayEnergyMix[] = responses.map((response, index) => {
      const result = calculateDayEnergyMix(response);

      return {
        label: DAY_LABELS[index],
        from: ranges[index].from,
        to: ranges[index].to,
        energyMix: result.energyMix,
        cleanEnergyMix: result.cleanEnergyMix,
      };
    });

    res.json({ days });
  } catch (error) {
    next(error);
  }
});

// https://ev.sulisz.pl/api/energy/window/:hour
//? POBIERANIE NAJLEPSZEGO OKNA CZASOWEGO DLA ŁADOWANIA
energyRouter.get("/window/:hour", async (req, res, next) => {
  try {
    const hours = Number(req.params.hour);

    if (!Number.isInteger(hours) || hours < 1 || hours > 6) {
      return res.status(400).json({
        message: "Czas ładowania musi być liczbą całkowitą od 1 do 6",
      });
    }

    const bestWindow = await findBestChargingWindow(hours);

    res.json(bestWindow);
  } catch (error) {
    next(error);
  }
});

export default energyRouter;
