import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { errorHandler } from "./middlewares/errorHandler";
import energyRouter from "./routes/energy.routes";
import chargerRouter from "./routes/charger.routes";
import reservationRouter from "./routes/reservation.routes";
import authRouter from "./routes/auth.routes";

const app = express();
app.use(
  cors({
    origin: ["http://localhost:5173"],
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
