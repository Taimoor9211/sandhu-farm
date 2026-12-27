/* One Vercel project serves the site and the API: this function is the whole Express server behind /api. */
import { createApp } from "../server/src/app.js";

export default createApp();
