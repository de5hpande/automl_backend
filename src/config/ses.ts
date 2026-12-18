import { SESClient } from "@aws-sdk/client-ses";
import { env } from "./env";

// One client for the whole app (created once, reused for every email).
// The AWS SDK reads AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY from process.env by itself.
export const sesClient = new SESClient({ region: env.AWS_REGION });
