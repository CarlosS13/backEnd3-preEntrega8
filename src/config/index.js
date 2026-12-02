import dotenv from "dotenv";

dotenv.config();

const VALID_ENVS = new Set(["development", "test", "production"]);
const env = (process.env.NODE_ENV || "development").trim();

if (!VALID_ENVS.has(env)) {
  throw new Error(
    `[Config Error] NODE_ENV inválido: "${env}". Valores permitidos: development, test, production.`
  );
}

const resolvedMongoUri =
  env === "test" && process.env.MONGODB_URI_TEST?.trim()
    ? process.env.MONGODB_URI_TEST.trim()
    : process.env.MONGODB_URI?.trim();

if (!resolvedMongoUri) {
  throw new Error(
    "[Config Error] Faltan variables de entorno obligatorias: MONGODB_URI. Revisá tu archivo .env o .env.example."
  );
}

const rawPort = process.env.PORT ?? "3000";
const port = Number(rawPort);
if (!Number.isInteger(port) || port <= 0 || port > 65535) {
  throw new Error(`[Config Error] PORT inválido: "${process.env.PORT}"`);
}

const config = Object.freeze({
  env,
  port,
  mongoUri: resolvedMongoUri,
  logLevel: process.env.LOG_LEVEL?.trim() || (env === "production" ? "info" : "debug"),
  jwtSecret: process.env.JWT_SECRET?.trim() || "",
  externalWebhookUrl: process.env.EXTERNAL_WEBHOOK_URL?.trim() || "",
});

export default config;