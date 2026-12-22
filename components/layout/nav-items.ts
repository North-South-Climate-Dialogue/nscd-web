import units from "@/data/units.json";

/**
 * Shared navigation data for the desktop Navbar (server component) and the
 * mobile drawer (client component), so both stay in sync from one source.
 */

export interface NavChild {
  href: string;
  label: string;
}

export interface NavItem {
  href: string;
  label: string;
  children?: NavChild[];
}

/** Follows data/units.json, so it stays right if the levels are reordered. */
export const FIRST_LEVEL: NavChild = {
  href: `/learning/levels/${units[0].id}`,
  label: "Start with Level 1",
};

export const NAV: NavItem[] = [
  {
    href: "/learning/levels",
    label: "Learn",
    children: [
      FIRST_LEVEL,
      { href: "/learning/levels", label: "All levels" },
      { href: "/learning/glossary", label: "Glossary" },
      { href: "/learning/pinyin-guide", label: "Simple Pinyin Guide" },
    ],
  },
  { href: "/quiz", label: "Quiz" },
  {
    href: "/blog",
    label: "Our Work",
    children: [
      { href: "/blog", label: "Blog" },
      { href: "/events", label: "Events" },
      { href: "/media", label: "Media" },
    ],
  },
  {
    href: "/about",
    label: "About",
    children: [
      { href: "/about", label: "Who we are" },
      { href: "/contact", label: "Contact / Join" },
    ],
  },
];

export const ACCOUNT_LINKS: NavChild[] = [
  { href: "/account", label: "Dashboard" },
  { href: "/account/profile", label: "Profile" },
  { href: "/account/progress", label: "Progress" },
  { href: "/account/goals", label: "Goals" },
  { href: "/account/matching", label: "Matching" },
];
