import type { SearchOption } from "@/components/common/SearchCombobox";
import { amountOf, NOTHING, packagingLabel } from "@/features/stock/stock-format";
import type { Product } from "@/lib/api";
import { unitLabel } from "@/lib/units";
import { readableQuantity } from "@/shared/units";

/** A product in one of the ways it is received: in a packaging of its own, or loose. */
export interface ReceivingOption extends SearchOption {
  sku: string;
  /** The packaging's id; empty for a product received loose. */
  packaging: string;
  product: string;
  brand: string;
  /** What one packaging holds, in the unit that shows it best; nothing for a product received loose. */
  weight: string;
  unit: string;
}

/** Every way each active merchandise is received (a production is what puts a manufactured product in stock): its active packagings in their order, then loose. */
export function receivingOptions(products: Product[]): ReceivingOption[] {
  return products
    .filter(({ isActive, kind }) => isActive && kind === "GOODS")
    .flatMap(({ sku, description, unit, packagings }) => {
      const received = { sku, product: description };
      const loose: ReceivingOption = {
        ...received,
        value: `${sku}:`,
        label: `${description} · Sem embalagem (${unitLabel(unit)})`,
        code: "",
        packaging: "",
        brand: "Sem embalagem",
        weight: NOTHING,
        unit: unitLabel(unit),
      };

      return [
        ...packagings
          .filter(({ isActive }) => isActive)
          .map(({ id, brand, content, gtin }) => {
            const readable = readableQuantity(content, unit);

            return {
              ...received,
              value: `${sku}:${id}`,
              label: `${description} · ${packagingLabel(brand, content, unit)}`,
              code: gtin ?? "",
              packaging: id,
              brand,
              weight: amountOf(readable.quantity),
              unit: unitLabel(readable.unit),
            };
          }),
        loose,
      ];
    });
}

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/** Whether what was typed is the start of the option's barcode, or words of its description, brand and content. */
export function matchesTyped({ code, label }: Pick<SearchOption, "code" | "label">, typed: string): boolean {
  const query = plain(typed).trim();

  if (query === "") return true;
  if (code !== "" && code.startsWith(query)) return true;

  const text = plain(label);

  return query.split(/\s+/).every((word) => text.includes(word));
}
