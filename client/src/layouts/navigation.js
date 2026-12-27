import { BookOpenText, HandCoins, LayoutGrid, NotebookPen, Settings, Users } from "lucide-react";

/* Every screen of the app, in the order the side bar lists them. */
export const SECTIONS = [
  { items: [{ title: "Dashboard", icon: LayoutGrid, href: "/" }] },
  {
    label: "Hisaab",
    items: [
      { title: "Khaate", hint: "Categories", icon: BookOpenText, href: "/categories" },
      { title: "Rozana kharcha", hint: "All entries", icon: NotebookPen, href: "/expenses" },
      { title: "Udhaar", hint: "Parties & dues", icon: HandCoins, href: "/parties" },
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

/** "Hisaab › Khaate": the side bar section, then the screen. */
export function crumbsFor(path) {
  const href = `/${path.split("/")[1]}`;
  for (const section of SECTIONS) {
    const item = section.items.find((i) => i.href === href);
    if (item) return [section.label ?? "Home", item.title];
  }
  return ["Home"];
}
