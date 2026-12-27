import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { shiftMonth, today } from "../src/utils/dates.js";
import { MonthClose } from "../src/models/MonthClose.js";
import { User } from "../src/models/User.js";
import { api, resetDb, setupLegacyOwner, setupOwner, startDb, stopDb } from "./helpers/testServer.js";

beforeAll(startDb);
afterAll(stopDb);
beforeEach(resetDb);

const month = today().slice(0, 7);

describe("auth", () => {
  it("sets up the owner once with a PIN and no sample khaate", async () => {
    expect((await api().get("/api/auth/status")).body.needsSetup).toBe(true);
    const h = await setupOwner();
    expect((await api().get("/api/auth/status")).body).toMatchObject({ needsSetup: false, needsPinSetup: false });
    const login = await api().post("/api/auth/login").send({ email: "owner@farm.pk", password: "password123" });
    expect(login.status).toBe(200);
    expect(login.body.user.email).toBe("owner@farm.pk");
    expect((await api().post("/api/auth/login").send({ email: "owner@farm.pk", password: "wrong-password" })).status).toBe(401);
    const cats = await api().get("/api/categories").set(h);
    expect(cats.body.items).toEqual([]);
  });

  it("lets an existing owner set their first PIN when another person already has one", async () => {
    const owner = await setupLegacyOwner();
    const manager = new User({ farmId: owner.farmId, name: "Manager", email: "manager@farm.pk", role: "manager" });
    await manager.setPassword("password123");
    await manager.setPin("1937");
    await manager.save();
    expect((await api().get("/api/auth/status")).body).toMatchObject({ needsSetup: false, needsPinSetup: false });
    const setup = await api().post("/api/auth/pin-setup").send({ email: "owner@farm.pk", password: "password123", pin: "4821" });
    expect(setup.status).toBe(200);
    expect(setup.body.user.role).toBe("owner");
    expect((await api().get("/api/auth/status")).body.needsPinSetup).toBe(false);
    expect((await api().post("/api/auth/pin-setup").send({ email: "owner@farm.pk", password: "password123", pin: "4821" })).status).toBe(401);
    const managerLogin = await api().post("/api/auth/login").send({ email: "manager@farm.pk", password: "password123" });
    expect(managerLogin.body.user.role).toBe("manager");
    expect((await api().post("/api/auth/pin-login").send({ pin: "1937" })).status).toBe(401);
  });

  it("requires passwords for new people and lets the owner reset them", async () => {
    const h = await setupOwner();
    const noPassword = await api().post("/api/users").set(h).send({ name: "Manager", email: "manager@farm.pk", role: "manager", pin: "1937" });
    expect(noPassword.status).toBe(400);
    const created = await api().post("/api/users").set(h).send({ name: "Manager", email: "manager@farm.pk", role: "manager", password: "password123", pin: "1937" });
    expect(created.status).toBe(201);
    expect((await api().post("/api/auth/login").send({ email: "manager@farm.pk", password: "password123" })).status).toBe(200);

    const changed = await api().patch(`/api/users/${created.body.id}`).set(h).send({ password: "newpassword123" });
    expect(changed.status).toBe(200);
    expect((await api().post("/api/auth/login").send({ email: "manager@farm.pk", password: "password123" })).status).toBe(401);
    expect((await api().post("/api/auth/login").send({ email: "manager@farm.pk", password: "newpassword123" })).status).toBe(200);
  });

  it("creates independent farm workspaces and keeps their records isolated", async () => {
    const firstHeader = await setupOwner();
    const firstCategory = await api().post("/api/categories").set(firstHeader).send({ name: "Private first farm" });
    expect(firstCategory.status).toBe(201);
    const firstEntry = await api().post("/api/expenses").set(firstHeader).send({ category: firstCategory.body._id, amount: 500, date: `${month}-02` });
    expect(firstEntry.status).toBe(201);

    const secondSetup = await api().post("/api/auth/setup").send({ name: "Other Owner", farmName: "Other Farm", email: "other@farm.pk", password: "password123", pin: "4821" });
    expect(secondSetup.status).toBe(201);
    const secondHeader = { Authorization: `Bearer ${secondSetup.body.token}` };
    const secondCategories = await api().get("/api/categories").set(secondHeader);
    expect(secondCategories.body.items.some((category) => category.name === "Private first farm")).toBe(false);
    expect((await api().get(`/api/categories/${firstCategory.body._id}`).set(secondHeader)).status).toBe(404);
    expect((await api().post("/api/expenses").set(secondHeader).send({ category: firstCategory.body._id, amount: 500, date: `${month}-02` })).status).toBe(400);
    expect((await api().get("/api/expenses").set(secondHeader)).body.total).toBe(0);
    expect((await api().get("/api/reports/month").set(secondHeader).query({ month })).body.total).toBe(0);

    const firstSettings = await api().get("/api/settings").set(firstHeader);
    const secondSettings = await api().get("/api/settings").set(secondHeader);
    expect(firstSettings.body.farmName).toBe("Sandhu Farm");
    expect(secondSettings.body.farmName).toBe("Other Farm");
    expect((await api().get("/api/users").set(secondHeader)).body.items.map((user) => user.email)).toEqual(["other@farm.pk"]);
  });

  it("updates personal details and saves or removes the profile picture", async () => {
    const h = await setupOwner();
    const avatar = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jU5sAAAAASUVORK5CYII=";
    const saved = await api().patch("/api/auth/profile").set(h).send({ avatar });
    expect(saved.status).toBe(200);
    expect(saved.body.avatar).toBe(avatar);
    expect((await api().get("/api/auth/me").set(h)).body.avatar).toBe(avatar);
    expect((await api().post("/api/auth/login").send({ email: "owner@farm.pk", password: "password123" })).body.user.avatar).toBe(avatar);
    const details = await api().patch("/api/auth/profile").set(h).send({ name: "Taimoor Updated", phone: "03001234567" });
    expect(details.body).toMatchObject({ name: "Taimoor Updated", phone: "03001234567", email: "owner@farm.pk" });
    expect((await api().patch("/api/auth/profile").set(h).send({ name: "A" })).status).toBe(400);
    expect((await api().patch("/api/auth/profile").set(h).send({ avatar: "data:image/svg+xml;base64,PHN2Zz4=" })).status).toBe(400);
    const removed = await api().patch("/api/auth/profile").set(h).send({ avatar: null });
    expect(removed.status).toBe(200);
    expect(removed.body.avatar).toBeUndefined();
  });

  it("keeps private routes private and a viewer read-only", async () => {
    expect((await api().get("/api/expenses")).status).toBe(401);
    const h = await setupOwner();
    await api().post("/api/users").set(h).send({ name: "Viewer", email: "v@farm.pk", role: "viewer", password: "password123", pin: "1937" });
    const login = await api().post("/api/auth/login").send({ email: "v@farm.pk", password: "password123" });
    const v = { Authorization: `Bearer ${login.body.token}` };
    expect((await api().get("/api/expenses").set(v)).status).toBe(200);
    expect((await api().post("/api/categories").set(v).send({ name: "X" })).status).toBe(403);
    expect((await api().get("/api/users").set(v)).status).toBe(403);
  });
});

describe("farm backups and reset", () => {
  it("creates full and period backups, then restores a full backup to the same farm", async () => {
    const h = await setupOwner();
    const day = today();
    const currentMonth = day.slice(0, 7);
    const nextMonthDate = `${new Date(Date.UTC(Number(currentMonth.slice(0, 4)), Number(currentMonth.slice(5, 7)), 1)).toISOString().slice(0, 7)}-01`;
    await api().put("/api/settings").set(h).send({ farmName: "Backup Farm", currency: "Rs" });
    const category = await api().post("/api/categories").set(h).send({ name: "Feed" });
    const worker = await api().post("/api/workers").set(h).send({ name: "Demo Worker", salary: 25000 });
    await api().post("/api/expenses").set(h).send({ category: category.body._id, amount: 900, date: day, party: "Demo Supplier" });
    await api().post("/api/expenses").set(h).send({ category: category.body._id, amount: 300, date: nextMonthDate, party: "Demo Supplier" });
    await api().post(`/api/workers/${worker.body._id}/pay`).set(h).send({ month: currentMonth, amount: 5000, date: day });
    const owner = await api().get("/api/auth/me").set(h);
    await MonthClose.create({ farmId: owner.body.farmId, month: shiftMonth(currentMonth, -1), total: 1000, count: 1, salaries: 0, due: 0, byCategory: [{ category: category.body._id, name: "Feed", total: 1000, qty: 0, unit: "" }] });

    const full = await api().get("/api/settings/backup").set(h).query({ period: "full" });
    expect(full.status).toBe(200);
    expect(full.body).toMatchObject({ application: "sandhu-farm", formatVersion: 1, backupType: "full" });
    expect(full.body.data.expenses).toHaveLength(3);
    expect(full.body.data.workers).toHaveLength(1);
    expect(full.body.data.monthCloses).toHaveLength(1);
    expect(full.body.data.settings.farmName).toBe("Backup Farm");
    expect(full.body.data.users).toBeUndefined();

    const daily = await api().get("/api/settings/backup").set(h).query({ period: "day", date: day });
    expect(daily.status).toBe(200);
    expect(daily.body.backupType).toBe("period-export");
    expect(daily.body.data.expenses).toHaveLength(2);

    const period = await api().get("/api/settings/backup").set(h).query({ period: "month", month: currentMonth });
    expect(period.status).toBe(200);
    expect(period.body.backupType).toBe("period-export");
    expect(period.body.data.expenses).toHaveLength(2);

    await api().post("/api/categories").set(h).send({ name: "Added after backup" });
    await api().put("/api/settings").set(h).send({ farmName: "Changed after backup" });
    const restored = await api().post("/api/settings/restore").set(h).send(full.body);
    expect(restored.status).toBe(200);
    expect((await api().get("/api/categories").set(h)).body.items.map((item) => item.name)).toEqual(expect.arrayContaining(["Feed", "Salaries"]));
    expect((await api().get("/api/expenses").set(h).query({ limit: 100 })).body.total).toBe(3);
    expect((await api().get("/api/settings").set(h)).body.farmName).toBe("Backup Farm");
  });

  it("resets business records while preserving the owner's access and farm settings", async () => {
    const h = await setupOwner();
    const category = await api().post("/api/categories").set(h).send({ name: "Feed" });
    await api().post("/api/expenses").set(h).send({ category: category.body._id, amount: 900, date: today() });
    await api().post("/api/workers").set(h).send({ name: "Demo Worker" });
    await api().put("/api/settings").set(h).send({ farmName: "Keep This Farm" });
    const owner = await api().get("/api/auth/me").set(h);
    await MonthClose.create({ farmId: owner.body.farmId, month: shiftMonth(month, -1), total: 900, count: 1, salaries: 0, due: 0, byCategory: [{ category: category.body._id, name: "Feed", total: 900, qty: 0, unit: "" }] });

    expect((await api().post("/api/settings/reset").set(h).send({})).status).toBe(400);
    const reset = await api().post("/api/settings/reset").set(h).send({ confirm: "RESET FARM DATA" });
    expect(reset.status).toBe(200);
    expect(reset.body).toMatchObject({ reset: true, removed: { categories: 1, expenses: 1, workers: 1 } });
    expect((await api().get("/api/categories").set(h)).body.items).toEqual([]);
    expect((await api().get("/api/expenses").set(h)).body.total).toBe(0);
    expect((await api().get("/api/workers").set(h)).body.items).toEqual([]);
    expect((await api().get("/api/month-closes").set(h)).body.items).toEqual([]);
    expect((await api().get("/api/settings").set(h)).body.farmName).toBe("Keep This Farm");
    expect((await api().get("/api/auth/me").set(h)).status).toBe(200);
  });

  it("rejects another farm's backup without changing the destination farm", async () => {
    const first = await setupOwner();
    const backup = await api().get("/api/settings/backup").set(first).query({ period: "full" });
    const secondSetup = await api().post("/api/auth/setup").send({ name: "Other Owner", farmName: "Other Farm", email: "other@farm.pk", password: "password123", pin: "4821" });
    const second = { Authorization: `Bearer ${secondSetup.body.token}` };
    const response = await api().post("/api/settings/restore").set(second).send(backup.body);
    expect(response.status).toBe(400);
    expect((await api().get("/api/settings").set(second)).body.farmName).toBe("Other Farm");
  });
});

describe("khaate and entries", () => {
  it("returns tenant-scoped daily, monthly, and yearly chart buckets", async () => {
    const h = await setupOwner();
    const first = await api().post("/api/categories").set(h).send({ name: "Chart Feed" });
    const second = await api().post("/api/categories").set(h).send({ name: "Chart Fuel" });
    const day = today();
    const oldDay = `${Number(day.slice(0, 4)) - 3}-03-15`;
    await api().post("/api/expenses").set(h).send({ category: first.body._id, amount: 100, date: day });
    await api().post("/api/expenses").set(h).send({ category: second.body._id, amount: 200, date: day });
    await api().post("/api/expenses").set(h).send({ category: first.body._id, amount: 50, date: oldDay });

    const daily = await api().get("/api/reports/chart").set(h).query({ mode: "day", date: day, category: first.body._id });
    expect(daily.status).toBe(200);
    expect(daily.body.items.find((item) => item.key === day).value).toBe(100);
    expect(daily.body.items.reduce((sum, item) => sum + item.value, 0)).toBe(100);

    const monthly = await api().get("/api/reports/chart").set(h).query({ mode: "month", date: day, category: first.body._id });
    expect(monthly.body.items).toHaveLength(12);
    expect(monthly.body.items.reduce((sum, item) => sum + item.value, 0)).toBe(100);

    const yearly = await api().get("/api/reports/chart").set(h).query({ mode: "year", date: day, category: first.body._id });
    expect(yearly.body.items).toHaveLength(6);
    expect(yearly.body.items.reduce((sum, item) => sum + item.value, 0)).toBe(150);
    expect((await api().get("/api/reports/chart").set(h).query({ mode: "day", date: day, category: "0123456789abcdef01234567" })).status).toBe(404);
  });

  it("adds a custom khaata and shows its whole history and totals", async () => {
    const h = await setupOwner();
    const cat = await api().post("/api/categories").set(h).send({ name: "Bhoosa", unit: "bori", color: "wheat", icon: "wheat" });
    expect(cat.status).toBe(201);
    expect((await api().post("/api/categories").set(h).send({ name: "bhoosa" })).status).toBe(409);
    const id = cat.body._id;
    const a = await api().post("/api/expenses").set(h).send({ category: id, qty: 10, rate: 1500, amount: 15000, date: `${month}-01`, party: "Rana" });
    expect(a.status).toBe(201);
    expect(a.body.unit).toBe("bori");
    expect(a.body.paid).toBe(15000);
    await api().post("/api/expenses").set(h).send({ category: id, qty: 5, rate: 1600, amount: 8000, date: `${month}-08`, party: "Rana", method: "credit" });
    const s = await api().get(`/api/categories/${id}/summary`).set(h);
    expect(s.body.totals).toMatchObject({ total: 23000, qty: 15, count: 2, due: 8000, avgGap: 7 });
    expect(s.body.series).toHaveLength(12);
    const list = await api().get("/api/expenses").set(h).query({ category: id });
    expect(list.body.sum).toMatchObject({ total: 23000, qty: 15, due: 8000 });
  });

  it("tracks udhaar by party and settles it oldest first", async () => {
    const h = await setupOwner();
    const cat = await api().post("/api/categories").set(h).send({ name: "Khaad" });
    expect(cat.status).toBe(201);
    expect((await api().post("/api/expenses").set(h).send({ category: cat.body._id, amount: 1000, date: `${month}-01`, method: "credit" })).status).toBe(400);
    await api().post("/api/expenses").set(h).send({ category: cat.body._id, amount: 1000, date: `${month}-01`, method: "credit", party: "Kissan Markaz" });
    const second = await api().post("/api/expenses").set(h).send({ category: cat.body._id, amount: 2000, date: `${month}-02`, method: "credit", party: "Kissan Markaz", paid: 500 });
    expect(second.body.paid).toBe(500);
    let parties = (await api().get("/api/parties").set(h)).body.items;
    expect(parties[0]).toMatchObject({ name: "Kissan Markaz", total: 3000, due: 2500 });
    expect((await api().post("/api/parties/Kissan%20Markaz/settle").set(h).send({ amount: 9999 })).status).toBe(400);
    await api().post("/api/parties/Kissan%20Markaz/settle").set(h).send({ amount: 1500 });
    parties = (await api().get("/api/parties").set(h)).body.items;
    expect(parties[0].due).toBe(1000);
  });
});

describe("salaries and month close", () => {
  it("runs payroll with advances and locks a closed month", async () => {
    const h = await setupOwner();
    const cat = await api().post("/api/categories").set(h).send({ name: "Farm expense" });
    const w = await api().post("/api/workers").set(h).send({ name: "Muhammad Aslam", role: "Munshi", salary: 30000 });
    await api().post(`/api/workers/${w.body._id}/pay`).set(h).send({ month, type: "advance", amount: 10000, date: `${month}-05` });
    let p = await api().get("/api/workers/payroll").set(h).query({ month });
    expect(p.body.rows[0]).toMatchObject({ advance: 10000, left: 20000, status: "partial" });
    await api().post(`/api/workers/${w.body._id}/pay`).set(h).send({ month, type: "salary", amount: 20000, date: `${month}-06` });
    p = await api().get("/api/workers/payroll").set(h).query({ month });
    expect(p.body.rows[0]).toMatchObject({ left: 0, status: "paid" });

    const r = await api().get("/api/reports/month").set(h).query({ month });
    expect(r.body).toMatchObject({ total: 30000, salaries: 30000 });
    const closed = await api().post("/api/month-closes").set(h).send({ month });
    expect(closed.status).toBe(201);
    expect((await api().post("/api/expenses").set(h).send({ category: cat.body._id, amount: 50, date: `${month}-07` })).status).toBe(409);
    expect((await api().delete(`/api/month-closes/${month}`).set(h)).status).toBe(204);
    expect((await api().post("/api/expenses").set(h).send({ category: cat.body._id, amount: 50, date: `${month}-07` })).status).toBe(201);
  });
});

describe("session, PIN and offline sync", () => {
  it("requires a password to sign in and keeps PINs for locking the active session", async () => {
    const ownerHeader = await setupOwner();
    expect((await api().post("/api/auth/pin-login").send({ pin: "7391" })).status).toBe(401);
    expect((await api().post("/api/auth/set-pin").set(ownerHeader).send({ pin: "7391" })).status).toBe(200);
    const login = await api().post("/api/auth/login").send({ email: "owner@farm.pk", password: "password123" });
    const hours = (login.body.expiresAt - Date.now()) / 3_600_000;
    expect(hours).toBeGreaterThan(9.9);
    expect(hours).toBeLessThanOrEqual(10);
    const h = { Authorization: `Bearer ${login.body.token}` };
    expect((await api().post("/api/auth/set-pin").set(h).send({ pin: "12a4" })).status).toBe(400);
    await api().post("/api/users").set(h).send({ name: "Viewer", email: "v@farm.pk", role: "viewer", password: "viewerpass123", pin: "1937" });
    expect((await api().post("/api/auth/set-pin").set(h).send({ pin: "1937" })).status).toBe(409);
    expect((await api().post("/api/auth/set-pin").set(h).send({ pin: "5930" })).body.hasPin).toBe(true);
    expect((await api().post("/api/auth/login").send({ email: "owner@farm.pk", password: "wrong" })).status).toBe(401);
    expect((await api().post("/api/auth/unlock").set(h).send({ pin: "5930" })).body.ok).toBe(true);
    for (let i = 0; i < 4; i++) expect((await api().post("/api/auth/unlock").set(h).send({ pin: "0000" })).status).toBe(400);
    expect((await api().post("/api/auth/unlock").set(h).send({ pin: "0000" })).status).toBe(401);
  });

  it("takes ids chosen offline and does a resent change only once", async () => {
    const h = await setupOwner();
    const catId = "6b2b4f7f11dc61a050fa0001";
    const entryId = "6b2b4f7f11dc61a050fa0002";
    const cat = await api().post("/api/categories").set(h).set("Idempotency-Key", "k-cat").send({ _id: catId, name: "Bhoosa", unit: "trolley" });
    expect(cat.body._id).toBe(catId);
    const body = { _id: entryId, category: catId, qty: 2, rate: 9000, amount: 18000, date: `${month}-03` };
    const first = await api().post("/api/expenses").set(h).set("Idempotency-Key", "k-1").send(body);
    expect(first.status).toBe(201);
    const again = await api().post("/api/expenses").set(h).set("Idempotency-Key", "k-1").send(body);
    expect(again.status).toBe(201);
    expect(again.headers["idempotent-replay"]).toBe("true");
    // the same entry under a new key is refused as a duplicate, not written twice
    const dup = await api().post("/api/expenses").set(h).set("Idempotency-Key", "k-2").send(body);
    expect(dup.status).toBe(409);
    expect(dup.body.details[0].message).toBe("duplicate");
    expect((await api().get("/api/expenses").set(h).query({ category: catId })).body.total).toBe(1);
  });
});
