// app.js must stay first: it loads Prisma, which loads .env for local runs.
import app from "./app.js";
import connectMongo from "./lib/mongo.js";
import logger from "./utils/logger/logger.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectMongo();

    app.listen(PORT, () => {
      logger.info(`🚀 Sensei backend running on port ${PORT}`);
    });
  } catch (error) {
    logger.error("❌ Failed to start server:" + error);
    process.exit(1);
  }
};

startServer();
