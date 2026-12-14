import serverless from "serverless-http";
import { createApp } from "./app";

/** HTTP API Lambda entry. */
export const handler = serverless(createApp());
