import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";

// Tylko walidacja – poprawne zapytania odpytują zewnętrzne API Carbon Intensity.
describe("GET /api/energy/window/:hour", () => {
  it.each(["0", "7", "abc", "1.5", "-2"])(
    "zwraca 400 dla nieprawidłowej liczby godzin: %s",
    async (hour) => {
      const res = await request(app).get(`/api/energy/window/${hour}`);
      expect(res.status).toBe(400);
    },
  );
});
