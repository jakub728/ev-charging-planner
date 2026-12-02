import request from "supertest";
import app from "../src/app.js";
import { prisma } from "../src/db/prisma.js";

export const PASSWORD = "haslo123";

export async function registerUser(username: string, password = PASSWORD) {
  await request(app)
    .post("/api/auth/register")
    .send({ username, password })
    .expect(201);

  return prisma.user.findUniqueOrThrow({ where: { username } });
}

export async function loginAs(username = "jan", password = PASSWORD) {
  const user = await registerUser(username, password);

  const res = await request(app)
    .post("/api/auth/login")
    .send({ username, password })
    .expect(200);

  const cookie = res.headers["set-cookie"] as unknown as string[];
  return { user, cookie };
}

export function createCharger(name = "Charger 1", location = "Londyn, Północ") {
  return prisma.charger.create({ data: { name, location } });
}

export function createReservation(data: {
  userId: string;
  chargerId: string;
  start: string;
  end: string;
}) {
  return prisma.reservation.create({ data });
}
