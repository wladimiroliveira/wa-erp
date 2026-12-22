import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { SessionHistory } from "@/components/common/SessionHistory";

const FLOUR = {
  id: "1",
  title: "Farinha",
  time: "09:00",
  summary: "10 kg",
  details: [["Estoque atual", "40 kg"]],
} as const;
const SUGAR = {
  id: "2",
  title: "Açúcar",
  time: "09:05",
  summary: "5 kg",
  details: [["Estoque atual", "5 kg"]],
} as const;

describe("SessionHistory", () => {
  it("is there before anything is recorded, saying what it is for", () => {
    render(<SessionHistory title="Entradas lançadas" empty="Nada ainda." items={[]} />);

    expect(within(screen.getByRole("region", { name: "Entradas lançadas" })).getByText("Nada ainda.")).toBeVisible();
  });

  it("lists what it is given, in order, each with its summary", () => {
    render(<SessionHistory title="Entradas lançadas" empty="Nada ainda." items={[SUGAR, FLOUR]} />);

    const [first, second] = screen.getAllByRole("listitem");
    expect(first).toHaveTextContent(/Açúcar.*09:05.*5 kg/);
    expect(second).toHaveTextContent(/Farinha.*09:00.*10 kg/);
    expect(screen.queryByText("Nada ainda.")).not.toBeInTheDocument();
  });

  it("opens an item to its details", async () => {
    render(<SessionHistory title="Entradas lançadas" empty="Nada ainda." items={[FLOUR]} />);
    expect(screen.getByText("40 kg")).not.toBeVisible();

    await userEvent.click(screen.getByText("Farinha"));

    expect(screen.getByText("40 kg")).toBeVisible();
  });
});
