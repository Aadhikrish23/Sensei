import pino from "pino";

const isProduction = process.env.NODE_ENV === "production";

const isTest = process.env.NODE_ENV === "test";

const create = () => {
  const transport = isProduction || isTest
  ? undefined
  : pino.transport({
      targets: [
        // 👇 Console (same as before)
        {
          target: "pino-pretty",
          level: "debug",
          options: {
            colorize: true,
            translateTime: "HH:MM:ss",
            ignore: "pid,hostname",
          },
        },

        // 👇 Daily rotating backend logs
        {
          target: "pino-roll",
          level: "debug",
          options: {
            file: "./logs/backend.log",
            frequency: "daily",
            // A fresh copy has no logs folder yet.
            mkdir: true,  
             dateFormat: "yyyy-MM-dd",
            size: "10m",          
            limit: {
              count: 14,          
            },
          },
        },

        // 👇 Daily rotating error logs
        {
          target: "pino-roll",
          level: "error",
          options: {
            file: "./logs/error.log",
            frequency: "daily",
            // A fresh copy has no logs folder yet.
            mkdir: true,
             dateFormat: "yyyy-MM-dd",
            size: "10m",
            limit: {
              count: 14,
            },
          },
        },
      ],
    });

return pino(
  {
    level: isTest ? "silent" : isProduction ? "info" : "debug",
  },
  transport
);
};

let current: pino.Logger | undefined;

// A mounted module logs through Hina instead, and writes no files of its own.
export const useLogger = (next: pino.Logger) => {
  current = next;
};

const logger = new Proxy({} as pino.Logger, {
  get(_target, property) {
    current ??= create();
    const value = Reflect.get(current, property);
    return typeof value === "function" ? value.bind(current) : value;
  },
});

export default logger;
