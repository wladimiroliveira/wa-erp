import {
  ArrowLeftRight,
  BookOpen,
  Calculator,
  Factory,
  KeyRound,
  Package,
  PackageMinus,
  PackagePlus,
  PackageX,
  Scale,
  ShieldCheck,
  Truck,
  Users,
  Warehouse,
  type LucideIcon,
} from "lucide-react";
import type { Permission } from "@/lib/api";

export interface NavItem {
  to: string;
  label: string;
  /** What remains of the destination when the menu is folded down to its icons. */
  icon: LucideIcon;
  permission: Permission;
}

export interface NavGroup {
  label: string;
  items: readonly NavItem[];
}

/**
 * The single source of the menu, by business area: the daily work first, what is seldom set up last.
 * Each slice adds its own destination here when its screen lands; a path listed here must resolve to
 * a real route.
 */
export const NAV_GROUPS: readonly NavGroup[] = [
  {
    label: "Estoque",
    items: [
      { to: "/stock", label: "Análise de estoque", icon: Warehouse, permission: "REPORTS_READ" },
      { to: "/entries", label: "Entradas", icon: PackagePlus, permission: "ENTRIES_CREATE" },
      { to: "/stock-movements", label: "Movimentações", icon: ArrowLeftRight, permission: "ENTRIES_READ" },
    ],
  },
  {
    label: "Produção",
    items: [
      { to: "/pre-weighings", label: "Pré-pesagens", icon: Scale, permission: "PRODUCTION_READ" },
      { to: "/productions", label: "Produções", icon: Factory, permission: "PRODUCTION_READ" },
    ],
  },
  {
    label: "Comercial",
    items: [
      { to: "/stock-outflows", label: "Saídas", icon: PackageMinus, permission: "SALES_READ" },
      { to: "/pricing", label: "Precificação", icon: Calculator, permission: "PRICING_READ" },
    ],
  },
  {
    label: "Cadastros",
    items: [
      { to: "/products", label: "Produtos", icon: Package, permission: "CATALOG_READ" },
      { to: "/suppliers", label: "Fornecedores", icon: Truck, permission: "CATALOG_READ" },
      { to: "/recipes", label: "Receitas", icon: BookOpen, permission: "CATALOG_UPDATE" },
      { to: "/loss-reasons", label: "Modalidades de avaria", icon: PackageX, permission: "LOSSES_UPDATE" },
    ],
  },
  {
    label: "Acesso",
    items: [
      { to: "/users", label: "Usuários", icon: Users, permission: "ACCESS_READ" },
      { to: "/roles", label: "Papéis", icon: ShieldCheck, permission: "ACCESS_READ" },
      { to: "/permissions", label: "Permissões", icon: KeyRound, permission: "ACCESS_READ" },
    ],
  },
];

/** Every destination of the menu, whatever its group. */
export const NAV_ITEMS: readonly NavItem[] = NAV_GROUPS.flatMap((group) => group.items);

/** Whether the address is the destination itself or a screen under it, as `/stock/:sku` is under `/stock`. */
export function isCurrent(pathname: string, destination: string): boolean {
  return pathname === destination || pathname.startsWith(`${destination}/`);
}
