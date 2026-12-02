import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { errorHandler } from "./middlewares/errorHandler.js";
import energyRouter from "./routes/energy.routes.js";
import chargerRouter from "./routes/charger.routes.js";
import reservationRouter from "./routes/reservation.routes.js";
import authRouter from "./routes/auth.routes.js";

const app = express();
app.use(
  cors({
    origin: [
      "https://ev-charging-planner-one.vercel.app",
      "http://localhost:5173",
    ],
    credentials: true,
  }),
);
app.use(express.json());
app.use(cookieParser());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRouter);
app.use("/api/energy", energyRouter);
app.use("/api/charger", chargerRouter);
app.use("/api/reservation", reservationRouter);

app.use(errorHandler);

export default app;
