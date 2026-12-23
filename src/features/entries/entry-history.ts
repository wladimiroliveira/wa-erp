import { LOOSE } from "@/features/entries/receiving-options";
import type { Column } from "@/features/table-layouts/ArrangeableTable";
import { NOTHING, packagingParts, quantityOf, unitCostOf } from "@/features/stock/stock-format";
import type { Entry } from "@/lib/api";
import { formatDate, formatTimeOf } from "@/lib/dates";
import { unitLabel } from "@/lib/units";

/** What one packaging of the entry holds, or that it came in loose. */
const contentOf = ({ product, lot }: Entry) =>
  lot.packaging === null
    ? { weight: LOOSE.weight, unit: unitLabel(product.unit) }
    : packagingParts(lot.packaging.content, product.unit);

/** A recorded entry as the history shows it, up to where it left the lot and the stock. */
export const ENTRY_COLUMNS: Column<Entry>[] = [
  { key: "time", header: "Hora", cell: ({ createdAt }) => formatTimeOf(createdAt) },
  { key: "product", header: "Produto", cell: ({ product }) => product.description },
  { key: "brand", header: "Marca", cell: ({ lot }) => lot.packaging?.brand ?? LOOSE.brand },
  { key: "weight", header: "Peso", cell: (entry) => contentOf(entry).weight },
  { key: "unit", header: "Unidade", cell: (entry) => contentOf(entry).unit },
  { key: "package-count", header: "Embalagens", cell: ({ lot }) => lot.packaging?.count ?? NOTHING },
  { key: "quantity", header: "Entrou", cell: ({ quantity, product }) => quantityOf(quantity, product.unit) },
  { key: "unit-cost", header: "Custo", cell: ({ unitCost, product }) => unitCostOf(unitCost, product.unit) },
  {
    key: "expiry",
    header: "Validade",
    cell: ({ lot }) => (lot.expiresAt === null ? "Sem validade" : formatDate(lot.expiresAt)),
  },
  { key: "supplier", header: "Fornecedor", cell: ({ lot }) => lot.supplier?.name ?? NOTHING },
  { key: "lot-balance", header: "Saldo do lote", cell: ({ lot, product }) => quantityOf(lot.quantity, product.unit) },
  {
    key: "stock",
    header: "Estoque atual",
    cell: ({ stock, product }) => quantityOf(stock.quantity, product.unit),
  },
  {
    key: "average-cost",
    header: "Custo médio",
    cell: ({ stock, product }) => unitCostOf(stock.averageCost, product.unit),
  },
];
