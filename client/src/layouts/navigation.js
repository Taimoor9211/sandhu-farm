import { BookOpenText, HandCoins, LayoutGrid, NotebookPen, Settings, Users } from "lucide-react";

/* Every screen of the app, in the order the side bar lists them. */
export const SECTIONS = [
  { items: [{ title: "Dashboard", icon: LayoutGrid, href: "/" }] },
  {
    label: "Accounting",
    items: [
      { title: "Categories", hint: "Expense categories", icon: BookOpenText, href: "/categories" },
      { title: "Expenses", hint: "All entries", icon: NotebookPen, href: "/expenses" },
      { title: "Payables", hint: "Suppliers & balances", icon: HandCoins, href: "/parties" },
    ],
  },
  {
    label: "Farm",
    items: [
      { title: "Workers & salary", icon: Users, href: "/workers" },
      { title: "Settings", icon: Settings, href: "/settings" },
    ],
  },
];

export const NAV_ITEMS = SECTIONS.flatMap((s) => s.items);

/** The sidebar section and screen name for a given path. */
export function crumbsFor(path) {
  const href = `/${path.split("/")[1]}`;
  for (const section of SECTIONS) {
    const item = section.items.find((i) => i.href === href);
    if (item) return [section.label ?? "Home", item.title];
  }
  return ["Home"];
}
