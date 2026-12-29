// .env first: the app reads settings as it is imported.
import "dotenv/config";
import app from "./app.js";
import logger from "./utils/logger/logger.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    app.listen(PORT, () => {
      logger.info(`🚀 Sensei backend running on port ${PORT}`);
    });
  } catch (error) {
    logger.error("❌ Failed to start server:" + error);
    process.exit(1);
  }
};

startServer();
