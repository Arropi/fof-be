import swaggerJsdoc from "swagger-jsdoc";
import swaggerUi from "swagger-ui-express";
import { swaggerComponents } from "./swagger-components.js";

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Jersey Contingen Backend API",
      version: "1.0.0",
      description:
        "Backend API for Jersey Contingen using Express, TypeScript, Drizzle ORM (Turso), BetterAuth, and Redis",
    },
    ...swaggerComponents,
  },
  apis: ["./src/routes/*.ts"],
};

const specs = swaggerJsdoc(options);

export { swaggerUi, specs };
