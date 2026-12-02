import express from "express";
import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "./config/swagger.js";
import config from "./config/index.js";
import productRoutes from "./routes/product.routes.js";
import userRoutes from "./routes/user.routes.js";
import orderRoutes from "./routes/order.routes.js";
import mockRoutes from "./routes/mock.routes.js";
import logRoutes from "./routes/log.routes.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import { AppError, NotFoundError } from "./errors/AppError.js";
import { ERROR_CODES } from "./errors/errorDictionary.js";
import { HTTP_STATUS } from "./utils/constants.js";
import logger from "./config/logger.js";

const app = express();

app.disable("x-powered-by");
app.use(express.json({ limit: "1mb" }));

app.use((req, res, next) => {
  logger.http(`${req.method} ${req.originalUrl}`);
  next();
});

const blockInProduction = (endpointName) => (_req, _res, next) => {
  if (config.env === "production") {
    logger.warning(`Intento de acceso a endpoint interno '${endpointName}' en producción`);
    return next(
      new AppError(
        ERROR_CODES.VALIDATION_ERROR,
        `El endpoint '${endpointName}' está deshabilitado en producción`
      )
    );
  }
  return next();
};

if (config.env !== "production") {
  app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
}

app.get("/health", (_req, res) => {
  res.status(HTTP_STATUS.OK).json({
    status: "ok",
    service: "shipnow-api",
    environment: config.env,
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/products", productRoutes);
app.use("/api/users", userRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/mocks", blockInProduction("/api/mocks"), mockRoutes);
app.use("/api/logs", blockInProduction("/api/logs"), logRoutes);

app.use((req, res, next) => {
  next(
    new NotFoundError(
      ERROR_CODES.NOT_FOUND,
      `No se encontró la ruta ${req.method} ${req.originalUrl}`
    )
  );
});

app.use(errorHandler);

export default app;