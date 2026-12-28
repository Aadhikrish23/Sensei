import { S3Client } from "@aws-sdk/client-s3";
import { setting } from "./settings.js";

const storage = new S3Client({
  region: "auto",
  endpoint: setting("R2_ENDPOINT"),
  credentials: {
    accessKeyId: setting("R2_ACCESS_KEY")!,
    secretAccessKey: setting("R2_SECRET_KEY")!,
  },
});

export default storage;