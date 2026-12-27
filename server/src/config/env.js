import "dotenv/config";

const isTest = process.env.NODE_ENV === "test";
const isProd = process.env.NODE_ENV === "production";

/** MONGODB_URI wins; otherwise it is built from the Atlas user, password and cluster host. Empty means "no address set". */
function mongoUri() {
  if (process.env.MONGODB_URI) return process.env.MONGODB_URI;
  const { MONGODB_USER: user, MONGODB_PASSWORD: pass, MONGODB_HOST: host, MONGODB_DB: db = "sandhu_farm" } = process.env;
  if (!user || !pass || !host) return "";
  const options = process.env.MONGODB_OPTIONS ?? "retryWrites=true&w=majority";
  return `mongodb+srv://${encodeURIComponent(user)}:${encodeURIComponent(pass)}@${host}/${db}?${options}`;
}

function jwtSecret() {
  if (isTest) return "test-secret-test-secret-test-secret";
  const v = process.env.JWT_SECRET;
  if (!v) throw new Error("Missing JWT_SECRET. Copy server/.env.example to server/.env and fill it in.");
  return v;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  isProd,
  isTest,
  port: Number(process.env.PORT ?? 5050),
  clientOrigins: (process.env.CLIENT_ORIGIN ?? "http://localhost:5174").split(",").map((s) => s.trim()),
  jwtSecret: jwtSecret(),
  jwtExpires: process.env.JWT_EXPIRES ?? "10h",
  get mongoUri() {
    return mongoUri();
  },
};
