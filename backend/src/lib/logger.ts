import pino from "pino";
import { isProd } from "../config/env";
import { redactPii } from "./redact";

export const logger = pino({
  level: process.env.LOG_LEVEL ?? (isProd ? "info" : "debug"),
  base: { service: "traveldesk-api" },
  // Scrub personal data and credentials from every log record before it is
  // written. Pino's redact list below handles the hottest fields cheaply; the
  // formatter covers nested values and free-text error messages.
  formatters: {
    log(object) {
      return redactPii(object) as Record<string, unknown>;
    },
  },
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "res.headers['set-cookie']",
      "*.password",
      "*.passwordHash",
      "*.token",
    ],
    remove: true,
  },
  transport: isProd
    ? undefined
    : {
        target: "pino/file",
        options: { destination: 1 },
      },
});
