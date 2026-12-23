import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createEntry, type CreateEntryResult } from "@/features/entries/actions";
import { EntryPage } from "@/features/entries/EntryPage";
import type { CreateEntryBody, Product, Supplier } from "@/lib/api";
import { todayIso } from "@/lib/dates";
import { ENTRY_REFUSALS } from "@/server/modules/entries/entries.schemas";
import { renderWithProviders } from "@/tests/render";
import { aPackaging, aProduct, aSupplier, anEntry } from "@/tests/samples";

vi.mock("@/features/entries/actions", () => ({ createEntry: vi.fn() }));

const createEntryMock = vi.mocked(createEntry);

const FLOUR = aProduct({ sku: "018f0000-0000-7000-8000-000000000020", description: "Farinha de trigo" });
const MILL = aSupplier({ id: "018f0000-0000-7000-8000-000000000050", name: "Moinho Santa Clara" });

function renderPage(products: Product[] = [FLOUR], suppliers: Supplier[] = [MILL]) {
  return renderWithProviders(<EntryPage products={products} suppliers={suppliers} />);
}

/** Captures what the screen sends and answers every attempt with `respond`. */
function recordingEntries(respond: (body: CreateEntryBody) => CreateEntryResult): CreateEntryBody[] {
  const received: CreateEntryBody[] = [];

  createEntryMock.mockImplementation(async (body) => {
    received.push(body);
    return respond(body);
  });

  return received;
}

const created = (): CreateEntryResult => ({ ok: true, data: anEntry() });

/** Finds a product by typing and takes the option of that name. */
async function choose(option: string, typed = option.split(" · ")[0]!) {
  const field = await screen.findByLabelText("Produto");
  await userEvent.clear(field);
  await userEvent.type(field, typed);
  await userEvent.click(await screen.findByRole("option", { name: option }));
}

async function fillEntry({ quantity = "10", unitCost = "4", expiresAt = "" as string | null } = {}) {
  await choose("Farinha de trigo · Sem embalagem (kg)");
  await userEvent.type(screen.getByLabelText("Quantidade"), quantity);
  await userEvent.type(screen.getByLabelText("Custo unitário"), unitCost);

  if (expiresAt === null) await userEvent.click(screen.getByRole("checkbox", { name: "Sem data de validade" }));
  else if (expiresAt !== "") await userEvent.type(screen.getByLabelText("Validade"), expiresAt);
}

const history = () => within(screen.getByRole("region", { name: "Entradas lançadas" }));

const recordedItem = async () => within((await history().findAllByRole("listitem"))[0]!);

const submit = () => userEvent.click(screen.getByRole("button", { name: "Lançar entrada" }));

beforeEach(() => {
  createEntryMock.mockReset();
});

describe("EntryPage", () => {
  it("offers only the active products, each with its unit", async () => {
    renderPage([
      FLOUR,
      aProduct({ sku: "018f0000-0000-7000-8000-000000000021", description: "Fermento", isActive: false }),
    ]);

    await userEvent.click(await screen.findByLabelText("Produto"));

    expect(await screen.findByRole("option", { name: "Farinha de trigo · Sem embalagem (kg)" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /Fermento/ })).not.toBeInTheDocument();
  });

  it("says there is nothing to receive when no merchandise is active", async () => {
    renderPage([aProduct({ description: "Pão francês", kind: "MANUFACTURED" })]);

    expect(await screen.findByText("Nenhuma mercadoria ativa cadastrada.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Lançar entrada" })).not.toBeInTheDocument();
  });

  it("says what each field misses once an empty entry is sent, and not before", async () => {
    renderPage();

    await screen.findByLabelText("Produto");
    expect(screen.queryByText("Escolha o produto.")).not.toBeInTheDocument();
    await submit();

    expect(await screen.findByText("Escolha o produto.")).toBeInTheDocument();
    expect(screen.getByText("Informe a quantidade, com até 6 casas decimais.")).toBeInTheDocument();
    expect(screen.getByText("Informe o custo unitário, com até 6 casas decimais.")).toBeInTheDocument();
    expect(screen.getByText('Informe a validade ou marque "Sem data de validade".')).toBeInTheDocument();
    expect(createEntryMock).not.toHaveBeenCalled();
  });

  it("lets go of what a field missed once it is given", async () => {
    renderPage();
    await submit();
    await screen.findByText("Escolha o produto.");

    await choose("Farinha de trigo · Sem embalagem (kg)");

    await waitFor(() => expect(screen.queryByText("Escolha o produto.")).not.toBeInTheDocument());
  });

  it("refuses a zero quantity", async () => {
    renderPage();
    await fillEntry({ quantity: "0", expiresAt: null });
    await submit();

    expect(await screen.findByText("A quantidade deve ser maior que zero.")).toBeInTheDocument();
    expect(createEntryMock).not.toHaveBeenCalled();
  });

  it("shows every field from the start, those that wait for the product disabled and saying so", async () => {
    renderPage();

    for (const name of ["Quantidade", "Custo unitário"]) {
      expect(await screen.findByLabelText(name)).toBeDisabled();
    }
    expect(screen.getByLabelText("Quantidade")).toHaveAttribute("placeholder", "Escolha o produto primeiro");
    expect(screen.getByText("Entra no estoque")).toBeInTheDocument();
  });

  it("marks only what an entry cannot go without", async () => {
    renderPage();

    for (const name of ["Produto", "Quantidade", "Custo unitário", "Validade"]) {
      expect(await screen.findByLabelText(name)).toBeRequired();
    }
    expect(screen.getByLabelText("Fornecedor")).not.toBeRequired();
  });

  it("shows the cost as money and the quantity in the product's unit, and sends plain decimals", async () => {
    const received = recordingEntries(created);

    renderPage();
    await fillEntry({ quantity: "1250,5", unitCost: "1234,5", expiresAt: null });

    const quantity = screen.getByLabelText("Quantidade");
    const unitCost = screen.getByLabelText("Custo unitário");
    expect(quantity).toHaveValue("1.250,5");
    expect(within(quantity.parentElement!).getByText("kg")).toBeInTheDocument();
    expect(unitCost).toHaveValue("1.234,50");
    expect(within(unitCost.parentElement!).getByText("R$")).toBeInTheDocument();

    await submit();

    await waitFor(() => expect(received[0]).toMatchObject({ quantity: "1250.5", unitCost: "1234.50" }));
  });

  it("refuses a lot that has already expired", async () => {
    renderPage();
    await fillEntry({ expiresAt: "2020-01-01" });
    await submit();

    expect(await screen.findByText("A validade não pode ser anterior a hoje.")).toBeInTheDocument();
  });

  it("accepts a lot that expires today", async () => {
    const received = recordingEntries(created);

    renderPage();
    await fillEntry({ expiresAt: todayIso() });
    await submit();

    await waitFor(() => expect(received[0]).toMatchObject({ expiresAt: todayIso() }));
  });

  it("sends the entry with decimal points, the expiry and the supplier", async () => {
    const received = recordingEntries(created);

    renderPage();
    await fillEntry({ quantity: "10,5", unitCost: "4,25", expiresAt: "2099-12-31" });
    await userEvent.selectOptions(screen.getByLabelText("Fornecedor"), "Moinho Santa Clara");
    await submit();

    await waitFor(() =>
      expect(received).toEqual([
        { productSku: FLOUR.sku, quantity: "10.5", unitCost: "4.25", expiresAt: "2099-12-31", supplierId: MILL.id },
      ]),
    );
  });

  it("sends a lot that never expires and has no supplier as such", async () => {
    const received = recordingEntries(created);

    renderPage();
    await fillEntry({ expiresAt: null });
    await submit();

    await waitFor(() =>
      expect(received).toEqual([{ productSku: FLOUR.sku, quantity: "10", unitCost: "4.00", expiresAt: null }]),
    );
  });

  it("stops asking for the date once the lot is said not to expire", async () => {
    renderPage();
    await fillEntry({ expiresAt: "2099-12-31" });
    await userEvent.click(screen.getByRole("checkbox", { name: "Sem data de validade" }));

    expect(screen.getByLabelText("Validade")).toBeDisabled();
    expect(screen.getByLabelText("Validade")).toHaveValue("");
  });

  it("shows the lot that was opened and where the stock landed", async () => {
    recordingEntries(() => ({
      ok: true,
      data: anEntry({
        quantity: "10.5",
        product: { sku: FLOUR.sku, description: "Farinha de trigo", unit: "KILOGRAM" },
        lot: { id: "lot-1", expiresAt: "2099-12-31", supplier: MILL, quantity: "10.5", packaging: null },
        stock: { quantity: "40.5", lastEntryCost: "4.25", averageCost: "5.5" },
      }),
    }));

    renderPage();
    await fillEntry({ expiresAt: "2099-12-31" });
    await submit();

    const result = await recordedItem();
    expect(result.getByText("Farinha de trigo")).toBeInTheDocument();
    // Received, and what the lot holds.
    expect(result.getAllByText("10,5 kg")).toHaveLength(2);
    expect(result.getByText("31/12/2099")).toBeInTheDocument();
    expect(result.getByText("Moinho Santa Clara")).toBeInTheDocument();
    expect(result.getByText("40,5 kg")).toBeInTheDocument();
    expect(result.getByText("R$ 4,25/kg")).toBeInTheDocument();
    expect(result.getByText("R$ 5,50/kg")).toBeInTheDocument();
  });

  it("says the lot has no expiry and no supplier when it has none", async () => {
    recordingEntries(created);

    renderPage();
    await fillEntry({ expiresAt: null });
    await submit();

    const result = await recordedItem();
    expect(result.getByText("Sem validade")).toBeInTheDocument();
    expect(result.getByText("—")).toBeInTheDocument();
  });

  it("keeps what was recorded since the screen opened, the newest first", async () => {
    const names = ["Farinha de trigo", "Fermento"];
    recordingEntries(() => {
      const description = names.shift()!;
      return { ok: true, data: anEntry({ id: description, product: { ...anEntry().product, description } }) };
    });

    renderPage();
    expect(history().getByText("O que você lançar aparece aqui.")).toBeInTheDocument();
    await fillEntry({ expiresAt: null });
    await submit();
    await recordedItem();
    await fillEntry({ expiresAt: null });
    await submit();

    await waitFor(() => expect(history().getAllByRole("listitem")).toHaveLength(2));
    const [first, second] = history().getAllByRole("listitem");
    expect(first).toHaveTextContent("Fermento");
    expect(second).toHaveTextContent("Farinha de trigo");
  });

  it("keeps the supplier for the next item off the same invoice", async () => {
    recordingEntries(created);

    renderPage();
    await fillEntry({ expiresAt: null });
    await userEvent.selectOptions(screen.getByLabelText("Fornecedor"), "Moinho Santa Clara");
    await submit();

    await recordedItem();
    expect(screen.getByLabelText("Fornecedor")).toHaveValue(MILL.id);
    expect(screen.getByLabelText("Produto")).toHaveValue("");
  });

  it("clears the form after an entry, ready for the next one", async () => {
    recordingEntries(created);

    renderPage();
    await fillEntry({ expiresAt: null });
    await submit();

    await recordedItem();
    expect(screen.getByLabelText("Produto")).toHaveValue("");
    expect(screen.getByLabelText("Quantidade")).toHaveValue("");
    expect(screen.getByLabelText("Custo unitário")).toHaveValue("");
    expect(screen.getByRole("checkbox", { name: "Sem data de validade" })).not.toBeChecked();
  });

  it("says the product is inactive, in Portuguese, and keeps what was typed", async () => {
    recordingEntries(() => ({ ok: false, status: 409, message: "Product is inactive." }));

    renderPage();
    await fillEntry({ expiresAt: null });
    await submit();

    expect(await screen.findByRole("alert")).toHaveTextContent("Esse produto está inativo e não recebe entradas.");
    expect(screen.getByLabelText("Quantidade")).toHaveValue("10");
  });

  it("explains an action that threw differently from a refusal", async () => {
    createEntryMock.mockRejectedValue(new Error("fetch failed"));

    renderPage();
    await fillEntry({ expiresAt: null });
    await submit();

    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível concluir a operação. Tente de novo.");
  });

  describe("on a product whose balance is negative", () => {
    const owing = () =>
      recordingEntries((body) =>
        body.deficit === undefined
          ? { ok: false, status: 409, message: "The product has a negative balance to settle.", deficit: "3.5" }
          : created(),
      );

    it("shows what is owed and asks how to settle it before recording anything", async () => {
      owing();

      renderPage();
      await fillEntry({ expiresAt: null });
      await submit();

      const dialog = within(await screen.findByRole("alertdialog"));
      expect(dialog.getByText(/Farinha de trigo está com o estoque negativo em 3,5 kg/)).toBeInTheDocument();
      expect(screen.getByText("O que você lançar aparece aqui.")).toBeInTheDocument();
    });

    it("records the entry over a zeroed balance when asked to", async () => {
      const received = owing();

      renderPage();
      await fillEntry({ expiresAt: null });
      await submit();
      await userEvent.click(await screen.findByRole("button", { name: "Zerar o saldo antes" }));

      await recordedItem();
      expect(received[1]).toEqual({
        productSku: FLOUR.sku,
        quantity: "10",
        unitCost: "4.00",
        expiresAt: null,
        deficit: "ZERO",
      });
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    });

    it("records the entry paying what is owed when asked to", async () => {
      const received = owing();

      renderPage();
      await fillEntry({ expiresAt: null });
      await submit();
      await userEvent.click(await screen.findByRole("button", { name: "Descontar da entrada" }));

      await recordedItem();
      expect(received[1]).toMatchObject({ deficit: "DISCOUNT" });
    });

    it("records nothing and keeps what was typed when the operator backs out", async () => {
      const received = owing();

      renderPage();
      await fillEntry({ expiresAt: null });
      await submit();
      await userEvent.click(await screen.findByRole("button", { name: "Cancelar" }));

      await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
      expect(received).toHaveLength(1);
      expect(screen.getByLabelText("Quantidade")).toHaveValue("10");
    });
  });
});

describe("EntryPage sizing", () => {
  it("keeps the no-expiry row as tall as a control", async () => {
    renderPage();
    const label = await screen.findByText("Sem data de validade");

    expect(label).toHaveClass("py-1.5");
    expect(label.parentElement).toHaveClass("min-h-8");
  });
});

describe("EntryPage, by packaging", () => {
  const BAG = aPackaging({ id: "018f0000-0000-7000-8000-000000000101", content: "0.38", gtin: "7891000100103" });
  const SACK = aPackaging({ id: "018f0000-0000-7000-8000-000000000102", brand: "ITALAC", content: "1", gtin: null });
  const RETIRED = aPackaging({ id: "018f0000-0000-7000-8000-000000000103", content: "5", isActive: false });
  const SUGAR = aProduct({
    sku: "018f0000-0000-7000-8000-000000000021",
    description: "AÇÚCAR",
    packagings: [BAG, SACK, RETIRED],
  });
  const BOTTLE = aPackaging({ id: "018f0000-0000-7000-8000-000000000104", content: "0.9", gtin: "78910003" });
  const OIL = aProduct({
    sku: "018f0000-0000-7000-8000-000000000022",
    description: "ÓLEO",
    unit: "LITER",
    packagings: [BOTTLE],
  });

  const renderStock = () => renderPage([FLOUR, SUGAR, OIL]);

  const scan = async (gtin: string) => {
    await userEvent.type(await screen.findByLabelText("Produto"), `${gtin}{Enter}`);
  };

  const fillPackaged = async ({ count = "10", price = "4,50" } = {}) => {
    await userEvent.type(screen.getByLabelText("Quantidade"), count);
    await userEvent.type(screen.getByLabelText("Preço por embalagem"), price);
    await userEvent.click(screen.getByRole("checkbox", { name: "Sem data de validade" }));
  };

  const packagedEntry = (): CreateEntryResult => ({
    ok: true,
    data: anEntry({
      quantity: "3.8",
      product: { sku: SUGAR.sku, description: "AÇÚCAR", unit: "KILOGRAM" },
      lot: {
        id: "018f0000-0000-7000-8000-000000000060",
        expiresAt: null,
        supplier: null,
        quantity: "3.8",
        packaging: { id: BAG.id, brand: "MOÇA", content: "0.38", count: 10, price: "4.5" },
      },
    }),
  });

  it("fills the product and the packaging from a read barcode, ready for the count", async () => {
    renderStock();

    await scan("7891000100103");

    expect(screen.getByLabelText("Produto")).toHaveValue("AÇÚCAR · MOÇA 380 g");
    expect(screen.getByLabelText("Quantidade")).toHaveFocus();
    expect(createEntryMock).not.toHaveBeenCalled();
  });

  it("says when a barcode is on no active packaging, and lets the next reading replace it", async () => {
    renderStock();

    await scan("0000000000000");

    expect(await screen.findByText("Código não cadastrado em nenhuma embalagem ativa.")).toBeInTheDocument();
    expect(createEntryMock).not.toHaveBeenCalled();
    expect(screen.queryByText("Escolha o produto.")).not.toBeInTheDocument();

    // A scanner types over whatever is selected.
    await userEvent.keyboard("7891000100103{Enter}");

    expect(screen.getByLabelText("Produto")).toHaveValue("AÇÚCAR · MOÇA 380 g");
  });

  it("takes the first match with Enter or Tab, going on to the quantity", async () => {
    for (const key of ["{Enter}", "{Tab}"]) {
      const { unmount } = renderStock();
      const field = await screen.findByLabelText("Produto");
      await userEvent.type(field, "acucar");
      await screen.findByRole("option", { name: "AÇÚCAR · MOÇA 380 g" });
      await userEvent.keyboard(key);

      expect(field).toHaveValue("AÇÚCAR · MOÇA 380 g");
      expect(screen.getByLabelText("Quantidade")).toHaveFocus();
      unmount();
    }
  });

  it("takes the first match when the operator clicks elsewhere after typing", async () => {
    renderStock();
    const field = await screen.findByLabelText("Produto");
    await userEvent.type(field, "óleo");
    await screen.findByRole("option", { name: "ÓLEO · MOÇA 900 mL" });

    await userEvent.click(screen.getByText("Entradas lançadas"));

    await waitFor(() => expect(field).toHaveValue("ÓLEO · MOÇA 900 mL"));
  });

  it("puts the chosen product back when what was typed after it finds nothing", async () => {
    renderStock();
    await scan("7891000100103");
    const field = screen.getByLabelText("Produto");
    await userEvent.type(field, "xyz", { initialSelectionStart: 0, initialSelectionEnd: 99 });
    expect(await screen.findByText("Nenhum produto encontrado.")).toBeInTheDocument();

    await userEvent.click(screen.getByText("Entradas lançadas"));

    await waitFor(() => expect(field).toHaveValue("AÇÚCAR · MOÇA 380 g"));
  });

  it.each([
    [404, ENTRY_REFUSALS.packagingNotFound, "Essa embalagem não existe mais. Atualize a página."],
    [409, ENTRY_REFUSALS.packagingInactive, "Essa embalagem foi inativada e não recebe entradas. Atualize a página."],
    [400, ENTRY_REFUSALS.quantityTooLarge, "Essa quantidade de embalagens passa do que o estoque guarda."],
    [
      400,
      ENTRY_REFUSALS.costTooLarge,
      "Esse preço por embalagem dá um custo por unidade maior do que o estoque guarda.",
    ],
  ] as const)("says what the refusal %i %j of a packaged entry is, in Portuguese", async (status, message, shown) => {
    createEntryMock.mockResolvedValue({ ok: false, status, message });
    renderStock();

    await scan(BAG.gtin!);
    await fillPackaged();
    await userEvent.click(screen.getByRole("button", { name: "Lançar entrada" }));

    expect(await screen.findByText(shown)).toBeInTheDocument();
  });

  it("offers the active packagings and the product's own unit, each with its barcode", async () => {
    renderStock();

    await userEvent.type(await screen.findByLabelText("Produto"), "açúcar");

    const options = await screen.findAllByRole("option");
    expect(options.map((option) => option.getAttribute("aria-label"))).toEqual([
      "AÇÚCAR · MOÇA 380 g",
      "AÇÚCAR · ITALAC 1 kg",
      "AÇÚCAR · Sem embalagem (kg)",
    ]);
    // One line: a column for each.
    for (const cell of ["7891000100103", "AÇÚCAR", "MOÇA", "380", "g"]) {
      expect(within(options[0]!).getByText(cell)).toBeInTheDocument();
    }
    for (const header of ["Código de barras", "Marca", "Peso", "Unidade"]) {
      expect(screen.getByText(header)).toBeInTheDocument();
    }
  });

  it("shows what the packagings amount to in the product's unit, as they are typed", async () => {
    renderStock();
    await scan("7891000100103");

    await fillPackaged();

    expect(screen.getByText("3,8 kg a R$ 11,84/kg")).toBeInTheDocument();
  });

  it("sends the packagings, their count and the price of one", async () => {
    const received = recordingEntries(packagedEntry);
    renderStock();
    await scan("7891000100103");
    await fillPackaged();

    await submit();

    await waitFor(() =>
      expect(received).toEqual([
        { productSku: SUGAR.sku, packagingId: BAG.id, packageCount: 10, packagePrice: "4.50", expiresAt: null },
      ]),
    );
  });

  it("sends a loose entry when the product's own unit is chosen", async () => {
    const received = recordingEntries(created);
    renderStock();
    await choose("AÇÚCAR · Sem embalagem (kg)");
    await userEvent.type(screen.getByLabelText("Quantidade"), "2,5");
    await userEvent.type(screen.getByLabelText("Custo unitário"), "4");
    await userEvent.click(screen.getByRole("checkbox", { name: "Sem data de validade" }));

    await submit();

    await waitFor(() =>
      expect(received).toEqual([{ productSku: SUGAR.sku, quantity: "2.5", unitCost: "4.00", expiresAt: null }]),
    );
  });

  it("refuses a price with fractions of a cent and a count of zero", async () => {
    renderStock();
    await scan("7891000100103");
    await fillPackaged({ count: "0", price: "4,505" });

    await submit();

    expect(await screen.findByText("Informe o preço com até 2 casas decimais.")).toBeInTheDocument();
    expect(screen.getByText("Informe um número inteiro de embalagens, de 1 a 99.999.")).toBeInTheDocument();
    expect(createEntryMock).not.toHaveBeenCalled();
  });

  it("refuses a barcode read into the count instead of recording millions of packagings", async () => {
    renderStock();
    await scan("7891000100103");
    await fillPackaged({ count: "78910003" });

    await submit();

    expect(await screen.findByText("Informe um número inteiro de embalagens, de 1 a 99.999.")).toBeInTheDocument();
    expect(createEntryMock).not.toHaveBeenCalled();
  });

  it("shows the packagings in the summary and goes back to the product", async () => {
    recordingEntries(packagedEntry);
    renderStock();
    await scan("7891000100103");
    await fillPackaged();

    await submit();

    expect((await recordedItem()).getByText("10 × MOÇA 380 g (3,8 kg)")).toBeInTheDocument();
    expect(screen.getByLabelText("Produto")).toHaveFocus();
  });

  it("keeps the packaged entry when it settles a negative balance", async () => {
    const received = recordingEntries((body) =>
      body.deficit === undefined
        ? { ok: false, status: 409, message: "The product has a negative balance to settle.", deficit: "1" }
        : packagedEntry(),
    );
    renderStock();
    await scan("7891000100103");
    await fillPackaged();
    await submit();

    await userEvent.click(await screen.findByRole("button", { name: "Zerar o saldo antes" }));

    await recordedItem();
    expect(received[1]).toEqual({
      productSku: SUGAR.sku,
      packagingId: BAG.id,
      packageCount: 10,
      packagePrice: "4.50",
      expiresAt: null,
      deficit: "ZERO",
    });
  });

  it("sends the new product's packaging when the product changes after a barcode", async () => {
    const received = recordingEntries(packagedEntry);
    renderStock();
    await scan("7891000100103");
    await choose("ÓLEO · MOÇA 900 mL");
    await fillPackaged({ count: "2", price: "9" });

    await submit();

    await waitFor(() => expect(received[0]).toMatchObject({ productSku: OIL.sku, packagingId: BOTTLE.id }));
  });
});
