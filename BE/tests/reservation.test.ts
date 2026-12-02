import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import { prisma } from "../src/db/prisma.js";
import { createCharger, createReservation, loginAs } from "./helpers.js";

const START = "2030-01-10T10:00:00.000Z";
const END = "2030-01-10T12:00:00.000Z";
const at = (hhmm: string) => `2030-01-10T${hhmm}:00.000Z`;

describe("POST /api/reservation/add", () => {
  let cookie: string[];
  let userId: string;
  let chargerId: string;

  beforeEach(async () => {
    const login = await loginAs("jan");
    cookie = login.cookie;
    userId = login.user.id;
    chargerId = (await createCharger()).id;
  });

  const add = (body: object) =>
    request(app).post("/api/reservation/add").set("Cookie", cookie).send(body);

  it("tworzy rezerwację dla zalogowanego użytkownika", async () => {
    const res = await add({ chargerId, start: START, end: END });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ chargerId, userId });
    expect(new Date(res.body.start).toISOString()).toBe(START);
    expect(new Date(res.body.end).toISOString()).toBe(END);
    expect(await prisma.reservation.count()).toBe(1);
  });

  it("zwraca 401 bez logowania", async () => {
    const res = await request(app)
      .post("/api/reservation/add")
      .send({ chargerId, start: START, end: END });

    expect(res.status).toBe(401);
    expect(await prisma.reservation.count()).toBe(0);
  });

  it("zwraca 400 bez chargerId", async () => {
    const res = await add({ start: START, end: END });
    expect(res.status).toBe(400);
  });

  it.each([
    ["brak start", { end: END }],
    ["brak end", { start: START }],
    ["nieprawidłowa data", { start: "jutro", end: END }],
  ])("zwraca 400: %s", async (_label, body) => {
    const res = await add({ chargerId, ...body });

    expect(res.status).toBe(400);
    expect(await prisma.reservation.count()).toBe(0);
  });

  it("zwraca 400, gdy koniec nie jest po początku", async () => {
    const same = await add({ chargerId, start: START, end: START });
    const reversed = await add({ chargerId, start: END, end: START });

    expect(same.status).toBe(400);
    expect(reversed.status).toBe(400);
  });

  it("zwraca 404 dla nieistniejącej ładowarki", async () => {
    const res = await add({ chargerId: "nie-ma-takiej", start: START, end: END });
    expect(res.status).toBe(404);
  });

  describe("konflikty terminów (istniejąca rezerwacja 10:00–12:00)", () => {
    beforeEach(async () => {
      await createReservation({ userId, chargerId, start: START, end: END });
    });

    it.each([
      ["ten sam termin", "10:00", "12:00"],
      ["zaczyna się w środku", "11:00", "13:00"],
      ["kończy się w środku", "09:00", "11:00"],
      ["zawiera się w istniejącej", "10:30", "11:30"],
      ["obejmuje istniejącą", "09:00", "13:00"],
    ])("zwraca 409: %s (%s–%s)", async (_label, from, to) => {
      const res = await add({ chargerId, start: at(from), end: at(to) });

      expect(res.status).toBe(409);
      expect(await prisma.reservation.count()).toBe(1);
    });

    it.each([
      ["kończy się dokładnie o 10:00", "08:00", "10:00"],
      ["zaczyna się dokładnie o 12:00", "12:00", "14:00"],
    ])("pozwala na termin przylegający: %s", async (_label, from, to) => {
      const res = await add({ chargerId, start: at(from), end: at(to) });
      expect(res.status).toBe(201);
    });

    it("pozwala na ten sam termin na innej ładowarce", async () => {
      const other = await createCharger("Charger 2");
      const res = await add({ chargerId: other.id, start: START, end: END });

      expect(res.status).toBe(201);
    });

    it("blokuje termin także dla innego użytkownika", async () => {
      const anna = await loginAs("anna");

      const res = await request(app)
        .post("/api/reservation/add")
        .set("Cookie", anna.cookie)
        .send({ chargerId, start: START, end: END });

      expect(res.status).toBe(409);
    });
  });
});

describe("GET /api/reservation/my", () => {
  it("zwraca tylko rezerwacje zalogowanego użytkownika, z ładowarką", async () => {
    const jan = await loginAs("jan");
    const anna = await loginAs("anna");
    const charger = await createCharger();

    await createReservation({
      userId: jan.user.id,
      chargerId: charger.id,
      start: START,
      end: END,
    });
    await createReservation({
      userId: anna.user.id,
      chargerId: charger.id,
      start: "2030-01-11T10:00:00.000Z",
      end: "2030-01-11T12:00:00.000Z",
    });

    const res = await request(app)
      .get("/api/reservation/my")
      .set("Cookie", jan.cookie);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].userId).toBe(jan.user.id);
    expect(res.body[0].charger).toMatchObject({ id: charger.id, name: "Charger 1" });
  });

  it("zwraca 401 bez logowania", async () => {
    const res = await request(app).get("/api/reservation/my");
    expect(res.status).toBe(401);
  });
});

describe("DELETE /api/reservation/delete/:reservationId", () => {
  it("usuwa własną rezerwację", async () => {
    const { cookie, user } = await loginAs("jan");
    const charger = await createCharger();
    const reservation = await createReservation({
      userId: user.id,
      chargerId: charger.id,
      start: START,
      end: END,
    });

    const res = await request(app)
      .delete(`/api/reservation/delete/${reservation.id}`)
      .set("Cookie", cookie);

    expect(res.status).toBe(200);
    expect(await prisma.reservation.count()).toBe(0);
  });

  it("zwraca 403 przy próbie usunięcia cudzej rezerwacji", async () => {
    const jan = await loginAs("jan");
    const anna = await loginAs("anna");
    const charger = await createCharger();
    const reservation = await createReservation({
      userId: jan.user.id,
      chargerId: charger.id,
      start: START,
      end: END,
    });

    const res = await request(app)
      .delete(`/api/reservation/delete/${reservation.id}`)
      .set("Cookie", anna.cookie);

    expect(res.status).toBe(403);
    expect(await prisma.reservation.count()).toBe(1);
  });

  it("zwraca 404 dla nieistniejącej rezerwacji", async () => {
    const { cookie } = await loginAs("jan");

    const res = await request(app)
      .delete("/api/reservation/delete/nie-ma-takiej")
      .set("Cookie", cookie);

    expect(res.status).toBe(404);
  });

  it("zwraca 401 bez logowania", async () => {
    const res = await request(app).delete("/api/reservation/delete/cokolwiek");
    expect(res.status).toBe(401);
  });
});
