/* Fills an empty farm with three months of example entries, workers and udhaar:
   npm run seed:demo -- owner@example.com */
import { connectDb, disconnectDb } from "../src/db.js";
import { Category } from "../src/models/Category.js";
import { Expense } from "../src/models/Expense.js";
import { User } from "../src/models/User.js";
import { Worker } from "../src/models/Worker.js";
import { DEFAULT_CATEGORIES } from "../src/utils/defaults.js";
import { shiftMonth, today } from "../src/utils/dates.js";
import { inTenant } from "../src/utils/tenant.js";

const [email] = process.argv.slice(2);
if (!email) {
  console.error("Usage: npm run seed:demo -- owner@example.com");
  process.exit(1);
}

await connectDb();
try {
  const owner = await User.findOne({ email: email.trim().toLowerCase(), role: "owner" });
  if (!owner) throw new Error(`No farm owner found for ${email}`);

  await inTenant(owner.farmId, async () => {
    if (await Expense.exists({})) {
      console.log("There are entries already; demo data is only added to an empty farm.");
      return;
    }
    if ((await Category.countDocuments()) === 0) await Category.insertMany(DEFAULT_CATEGORIES.map((c, order) => ({ ...c, order })));
    const by = owner.name ?? "Demo";
    const cat = Object.fromEntries((await Category.find().lean()).map((c) => [c.name, c]));

    const workers = await Worker.insertMany([
      { name: "Muhammad Aslam", role: "Munshi", salary: 35000, phone: "0300-1234567", joined: "2024-02-01" },
      { name: "Ghulam Rasool", role: "Tractor driver", salary: 30000, phone: "0301-7654321", joined: "2024-06-15" },
      { name: "Bashir Ahmad", role: "Chowkidar", salary: 25000, joined: "2025-01-10" },
      { name: "Allah Ditta", role: "Labour", salary: 22000, joined: "2025-03-01" },
    ]);

    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const pick = (a) => a[Math.floor(rand() * a.length)];
    const now = today();
    const entries = [];
    const add = (name, date, e) => entries.push({ category: cat[name]._id, unit: cat[name].unit || undefined, date, by, paid: e.method === "credit" ? 0 : e.amount, ...e });

    for (let back = 2; back >= 0; back--) {
      const month = shiftMonth(now.slice(0, 7), -back);
      const lastDay = back === 0 ? Number(now.slice(8, 10)) : 28;
      const day = (d) => `${month}-${String(Math.min(d, lastDay)).padStart(2, "0")}`;
      // khal every 6 to 8 days, sometimes on udhaar
      for (let d = 2; d <= lastDay; d += 6 + Math.floor(rand() * 3)) {
        const qty = 8 + Math.floor(rand() * 8);
        const rate = 4200 + Math.floor(rand() * 4) * 50;
        add("Khal & Wanda", day(d), { item: pick(["Khal binola", "Wanda", "Khal sarson"]), qty, rate, amount: qty * rate, party: pick(["Rana Feed Store", "Chaudhry Traders"]), method: rand() < 0.4 ? "credit" : "cash" });
      }
      for (let d = 3; d <= lastDay; d += 4 + Math.floor(rand() * 3)) {
        const qty = 30 + Math.floor(rand() * 30);
        add("Diesel", day(d), { item: "Diesel", qty, rate: 275, amount: qty * 275, party: "PSO Pump Adda", method: "cash" });
      }
      for (let d = 5; d <= lastDay; d += 9) {
        const qty = 400 + Math.floor(rand() * 300);
        add("Chara", day(d), { item: pick(["Toori", "Silage", "Barseem"]), qty, rate: 22, amount: qty * 22, party: "Haji Nawaz", method: "cash" });
      }
      if (lastDay >= 10) add("Khaad", day(10), { item: pick(["Urea", "DAP"]), qty: 10, rate: 4600, amount: 46000, party: "Kissan Markaz", method: "credit" });
      if (lastDay >= 15) add("Bijli Bill", day(15), { item: "Tubewell connection", amount: 18000 + Math.floor(rand() * 9000), method: "bank" });
      if (lastDay >= 12) add("Dawai & Vet", day(12), { item: "Vet visit + vaccine", amount: 6500, party: "Dr. Imran (Vet)", method: "jazzcash" });
      if (lastDay >= 20) add("Repair & Maintenance", day(20), { item: "Tractor service", amount: 12000, party: "Ustad Rafiq Workshop", method: "cash" });
      add("Mutafarrik", day(7), { item: "Chai pani, mehmaan", amount: 3500, method: "cash" });
      // salaries for the months that are over; an advance in the current one
      if (back > 0) {
        for (const w of workers) add("Salaries", day(28), { item: `Salary · ${month}`, amount: w.salary, party: w.name, method: "cash", worker: w._id, salaryMonth: month, salaryType: "salary" });
      } else {
        add("Salaries", day(5), { item: `Advance · ${month}`, amount: 10000, party: workers[1].name, method: "cash", worker: workers[1]._id, salaryMonth: month, salaryType: "advance" });
      }
    }

    await Expense.insertMany(entries);
    console.log(`Added ${entries.length} entries and ${workers.length} workers to ${owner.email}'s farm.`);
  });
} finally {
  await disconnectDb();
}
