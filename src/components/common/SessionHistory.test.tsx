import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SessionHistory } from "@/components/common/SessionHistory";
import type { Column } from "@/features/table-layouts/ArrangeableTable";
import { renderWithProviders } from "@/tests/render";

interface Recorded {
  id: string;
  name: string;
  quantity: string;
}

const COLUMNS: Column<Recorded>[] = [
  { key: "product", header: "Produto", cell: ({ name }) => name },
  { key: "quantity", header: "Quantidade", cell: ({ quantity }) => quantity },
];
const FLOUR = { id: "1", name: "Farinha", quantity: "10 kg" };
const SUGAR = { id: "2", name: "Açúcar", quantity: "5 kg" };

const renderHistory = (items: Recorded[]) =>
  renderWithProviders(
    <SessionHistory
      title="Entradas lançadas"
      empty="Nada ainda."
      tableKey="recorded"
      rowNoun={{ one: "entrada", other: "entradas" }}
      columns={COLUMNS}
      items={items}
    />,
    { tableLayouts: [{ tableKey: "recorded", order: ["quantity", "product"], widths: {} }] },
  );

const textsOf = (role: string, within_: HTMLElement) =>
  within(within_)
    .getAllByRole(role)
    .map(({ textContent }) => textContent);

describe("SessionHistory", () => {
  it("is there before anything is recorded, with its columns as the user arranged them and saying what it is for", () => {
    renderHistory([]);

    const history = screen.getByRole("region", { name: "Entradas lançadas" });
    expect(textsOf("columnheader", history)).toEqual(["Quantidade", "Produto"]);
    // Over the table, which takes the height it is given even with nothing to list, and not in a row of it.
    const table = within(history).getByRole("table");
    expect(within(table).getAllByRole("row")).toHaveLength(1);
    expect(within(history).getByText("Nada ainda.")).toHaveClass("absolute", "place-items-center");
    expect(table.parentElement).toHaveAttribute("data-fill", "true");
  });

  it("counts the items and gives each a row, in order, and each information a column", () => {
    renderHistory([SUGAR, FLOUR]);

    const [, first, second] = screen.getAllByRole("row");
    expect(textsOf("cell", first!)).toEqual(["5 kg", "Açúcar"]);
    expect(textsOf("cell", second!)).toEqual(["10 kg", "Farinha"]);
    expect(screen.getByText("2 entradas")).toBeInTheDocument();
    expect(screen.queryByText("Nada ainda.")).not.toBeInTheDocument();
  });
});
