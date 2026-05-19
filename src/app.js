import express from "express";
import cors from "cors";
import dotenv from "dotenv"
import guidanceRoutes from "./routes/guidance.routes.js";

const app = express();
dotenv.config();

const APP_PORT = Number(process.env.APP_PORT) || 5000;

app.use(cors());
app.use(express.json());

app.use("/api/guidance", guidanceRoutes);

app.listen(APP_PORT, () => {
    console.log(`Server running on port ${APP_PORT}`);
});