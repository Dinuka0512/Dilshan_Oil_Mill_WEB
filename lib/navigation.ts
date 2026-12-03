import {
  FileText,
  Gift,
  Landmark,
  LayoutDashboard,
  Package,
  ShoppingCart,
  Truck,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
};

export const navigation: NavItem[] = [
  { href: "/", label: "Dashboard", shortLabel: "Home", icon: LayoutDashboard },
  { href: "/orders", label: "Orders", shortLabel: "Orders", icon: ShoppingCart },
  { href: "/stock", label: "Stock", shortLabel: "Stock", icon: Package },
  {
    href: "/customers",
    label: "Customers",
    shortLabel: "Customers",
    icon: Users,
  },
  { href: "/dues", label: "Dues", shortLabel: "Dues", icon: Wallet },
  { href: "/gifting", label: "Gifting", shortLabel: "Gifting", icon: Gift },
  {
    href: "/quotation",
    label: "Quotation",
    shortLabel: "Quote",
    icon: FileText,
  },
  {
    href: "/suppliers",
    label: "Suppliers",
    shortLabel: "Suppliers",
    icon: Truck,
  },
  {
    href: "/accounts",
    label: "Accounts",
    shortLabel: "Accounts",
    icon: Landmark,
  },
];

export const primaryNavigation = navigation.slice(0, 4);
export const secondaryNavigation = navigation.slice(4);
