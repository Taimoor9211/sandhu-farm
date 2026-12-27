import { Router } from "express";
import * as auth from "../controllers/auth.controller.js";
import * as cats from "../controllers/category.controller.js";
import * as exp from "../controllers/expense.controller.js";
import * as report from "../controllers/report.controller.js";
import * as settings from "../controllers/settings.controller.js";
import * as users from "../controllers/user.controller.js";
import * as workers from "../controllers/worker.controller.js";
import { authenticate, canWrite, ownerOnly } from "../middleware/auth.middleware.js";
import { loginLimiter } from "../middleware/rateLimit.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { idempotency } from "../middleware/idempotency.middleware.js";

const api = Router();
const body = (schema) => validate({ body: schema });
const query = (schema) => validate({ query: schema });

api.get("/health", (_req, res) => res.json({ ok: true, time: new Date().toISOString() }));

// sign-in
api.get("/auth/status", auth.status);
api.post("/auth/login", loginLimiter, body(auth.schemas.login), auth.login);
api.post("/auth/setup", loginLimiter, body(auth.schemas.setup), auth.setup);
api.post("/auth/pin-setup", loginLimiter, body(auth.schemas.pinSetup), auth.pinSetup);
api.get("/auth/me", authenticate, auth.me);
api.patch("/auth/profile", authenticate, body(auth.schemas.profile), auth.updateProfile);
api.post("/auth/set-pin", authenticate, loginLimiter, body(auth.schemas.setPin), auth.setPin);
api.post("/auth/unlock", authenticate, loginLimiter, body(auth.schemas.unlock), auth.unlock);

// everything below needs a signed-in person
api.use(authenticate);
// An offline change sent again after a lost answer is only applied once per farm.
api.use(idempotency);

api.get("/settings", settings.get);
api.put("/settings", ownerOnly, body(settings.schema), settings.put);
api.get("/settings/backup", ownerOnly, query(settings.schemas.backupQuery), settings.backup);
api.post("/settings/reset", ownerOnly, body(settings.schemas.reset), settings.reset);
api.post("/settings/restore", ownerOnly, body(settings.schemas.restore), settings.restore);

api.get("/users", ownerOnly, users.list);
api.post("/users", ownerOnly, body(users.schemas.create), users.create);
api.patch("/users/:id", ownerOnly, body(users.schemas.update), users.update);
api.delete("/users/:id", ownerOnly, users.remove);

api.get("/categories", cats.list);
api.get("/categories/:id", cats.get);
api.get("/categories/:id/summary", query(cats.schemas.summary), cats.summary);
api.post("/categories", canWrite, body(cats.schemas.create), cats.create);
api.patch("/categories/:id", canWrite, body(cats.schemas.update), cats.update);
api.delete("/categories/:id", canWrite, cats.remove);

api.get("/expenses", query(exp.schemas.list), exp.list);
api.get("/expenses/suggestions", exp.suggestions);
api.get("/expenses/:id", exp.get);
api.post("/expenses", canWrite, body(exp.schemas.create), exp.create);
api.patch("/expenses/:id", canWrite, body(exp.schemas.update), exp.update);
api.delete("/expenses/:id", canWrite, exp.remove);
api.post("/expenses/:id/pay", canWrite, body(exp.schemas.pay), exp.pay);

api.get("/parties", exp.parties);
api.post("/parties/:party/settle", canWrite, body(exp.schemas.pay), exp.settleParty);

api.get("/workers", workers.list);
api.get("/workers/payroll", query(workers.schemas.payroll), workers.payroll);
api.get("/workers/:id/history", workers.history);
api.post("/workers", canWrite, body(workers.schemas.create), workers.create);
api.patch("/workers/:id", canWrite, body(workers.schemas.update), workers.update);
api.delete("/workers/:id", canWrite, workers.remove);
api.post("/workers/:id/pay", canWrite, body(workers.schemas.pay), workers.pay);

api.get("/reports/dashboard", report.dashboard);
api.get("/reports/chart", query(report.schemas.chart), report.chart);
api.get("/reports/month", query(report.schemas.month), report.month);
api.get("/month-closes", report.listCloses);
api.post("/month-closes", canWrite, body(report.schemas.close), report.close);
api.delete("/month-closes/:month", ownerOnly, report.reopen);

export default api;
