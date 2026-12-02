import { describe, it, expect } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import app from "../src/app.js";
import { prisma } from "../src/db/prisma.js";
import { loginAs, registerUser, PASSWORD } from "./helpers.js";

describe("POST /api/auth/register", () => {
  it("tworzy użytkownika i zapisuje zahashowane hasło", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ username: "jan", password: PASSWORD });

    expect(res.status).toBe(201);

    const user = await prisma.user.findUnique({ where: { username: "jan" } });
    expect(user).not.toBeNull();
    expect(user!.password).not.toBe(PASSWORD);
  });

  it.each([
    ["brak hasła", { username: "jan" }],
    ["brak nazwy", { password: PASSWORD }],
    ["puste body", {}],
  ])("zwraca 400: %s", async (_label, body) => {
    const res = await request(app).post("/api/auth/register").send(body);
    expect(res.status).toBe(400);
  });

  it("nie pozwala zarejestrować dwa razy tej samej nazwy", async () => {
    await registerUser("jan");

    const res = await request(app)
      .post("/api/auth/register")
      .send({ username: "jan", password: "inne" });

    // Obecnie trafia to do errorHandlera (błąd unikalności Prismy).
    // Jeśli dodasz obsługę i zwrócisz 409, zmień na toBe(409).
    expect(res.status).not.toBe(201);
    expect(await prisma.user.count()).toBe(1);
  });
});

describe("POST /api/auth/login", () => {
  it("loguje i ustawia httpOnly cookie z tokenem", async () => {
    await registerUser("jan");

    const res = await request(app)
      .post("/api/auth/login")
      .send({ username: "jan", password: PASSWORD });

    expect(res.status).toBe(200);
    const cookies = res.headers["set-cookie"] as unknown as string[];
    const tokenCookie = cookies.find((c) => c.startsWith("token="));
    expect(tokenCookie).toBeDefined();
    expect(tokenCookie).toMatch(/HttpOnly/i);
  });

  it("zwraca 401 przy złym haśle i nie ustawia cookie", async () => {
    await registerUser("jan");

    const res = await request(app)
      .post("/api/auth/login")
      .send({ username: "jan", password: "zle-haslo" });

    expect(res.status).toBe(401);
    expect(res.headers["set-cookie"]).toBeUndefined();
  });

  it("zwraca 401 dla nieistniejącego użytkownika", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ username: "nikt", password: PASSWORD });

    expect(res.status).toBe(401);
  });

  it("zwraca 400 przy brakujących polach", async () => {
    const res = await request(app).post("/api/auth/login").send({});
    expect(res.status).toBe(400);
  });
});

describe("GET /api/auth/me", () => {
  it("zwraca dane zalogowanego użytkownika bez hasła", async () => {
    const { cookie, user } = await loginAs("jan");

    const res = await request(app).get("/api/auth/me").set("Cookie", cookie);

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ id: user.id, username: "jan" });
    expect(res.body.user.password).toBeUndefined();
  });

  it("zwraca 401 bez cookie", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.status).toBe(401);
  });

  it("zwraca 401 przy nieprawidłowym tokenie", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Cookie", ["token=to-nie-jest-jwt"]);

    expect(res.status).toBe(401);
  });

  it("zwraca 404, gdy token jest poprawny, ale użytkownika już nie ma", async () => {
    const token = jwt.sign(
      { userId: "nieistniejacy" },
      process.env.JWT_SECRET!,
    );

    const res = await request(app)
      .get("/api/auth/me")
      .set("Cookie", [`token=${token}`]);

    expect(res.status).toBe(404);
  });
});

describe("POST /api/auth/logout", () => {
  it("czyści cookie z tokenem", async () => {
    const { cookie } = await loginAs("jan");

    const res = await request(app)
      .post("/api/auth/logout")
      .set("Cookie", cookie);

    expect(res.status).toBe(200);
    const cookies = res.headers["set-cookie"] as unknown as string[];
    expect(cookies.some((c) => /^token=;/.test(c))).toBe(true);
  });
});
