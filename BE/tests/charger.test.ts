import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import { createCharger, createReservation, registerUser } from "./helpers.js";

describe("GET /api/charger", () => {
  it("zwraca wszystkie ładowarki", async () => {
    await createCharger("Charger 1");
    await createCharger("Charger 2");

    const res = await request(app).get("/api/charger");

    expect(res.status).toBe(200);
    expect(res.body.map((c: { name: string }) => c.name).sort()).toEqual([
      "Charger 1",
      "Charger 2",
    ]);
  });

  it("zwraca pustą listę, gdy nie ma ładowarek", async () => {
    const res = await request(app).get("/api/charger");

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});

describe("GET /api/charger/:chargerId", () => {
  it("zwraca ładowarkę razem z rezerwacjami", async () => {
    const charger = await createCharger();
    const user = await registerUser("jan");
    await createReservation({
      userId: user.id,
      chargerId: charger.id,
      start: "2030-01-10T10:00:00.000Z",
      end: "2030-01-10T12:00:00.000Z",
    });

    const res = await request(app).get(`/api/charger/${charger.id}`);

    expect(res.status).toBe(200);
    expect(res.body.id).toBe(charger.id);
    expect(res.body.reservations).toHaveLength(1);
  });

  it("zwraca 404 dla nieistniejącej ładowarki", async () => {
    const res = await request(app).get("/api/charger/nie-ma-takiej");
    expect(res.status).toBe(404);
  });
});
