import { Router } from "express";
import { prisma } from "../db/prisma.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { requireAuth } from "../middlewares/auth.js";

const authRouter = Router();

// https://ev.sulisz.pl/api/auth/me
//? DANE O UŻYTKOWNIKU
authRouter.get("/me", requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.userId },
    select: {
      id: true,
      username: true,
      createdAt: true,
    },
  });

  if (!user) {
    return res.status(404).json({ error: "Użytkownik nie istnieje." });
  }

  res.json({ user });
});

// https://ev.sulisz.pl/api/auth/register
//? REJESTRACJA UŻYTKOWNIKA
authRouter.post("/register", async (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        message: "Username i hasło są wymagane",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await prisma.user.create({
      data: {
        username,
        password: hashedPassword,
      },
    });

    res.status(201).json({
      message: "Użytkownik został zarejestrowany",
    });
  } catch (error) {
    next(error);
  }
});

// https://ev.sulisz.pl/api/auth/login
//? LOGOWANIE UŻYTKOWNIKA
authRouter.post("/login", async (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        message: "Nazwa użytkownika i hasło są wymagane",
      });
    }

    const user = await prisma.user.findUnique({
      where: {
        username,
      },
    });

    if (!user) {
      return res.status(401).json({
        message: "Nieprawidłowa nazwa użytkownika lub hasło",
      });
    }

    const isPasswordCorrect = await bcrypt.compare(password, user.password);

    if (!isPasswordCorrect) {
      return res.status(401).json({
        message: "Nieprawidłowa nazwa użytkownika lub hasło",
      });
    }

    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      throw new Error("Brak Tokena w zmiennej środowiskowej");
    }

    const token = jwt.sign(
      {
        userId: user.id,
      },
      jwtSecret,
      {
        expiresIn: "1h",
      },
    );

    res.cookie("token", token, {
      httpOnly: true,
      secure: true,
      sameSite: "none",
      path: "/",
      maxAge: 60 * 60 * 1000,
    });

    res.json({
      message: "Zalogowano pomyślnie",
    });
  } catch (error) {
    next(error);
  }
});

// https://ev.sulisz.pl/api/auth/logout
//? WYLOGOWANIE UŻYTKOWNIKA
authRouter.post("/logout", (_req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    path: "/",
  });
  res.json({ message: "Wylogowano" });
});

export default authRouter;
