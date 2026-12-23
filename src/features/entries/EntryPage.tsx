"use client";

import { useEffect, useMemo, useState } from "react";
import { useController, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { z } from "zod";
import { FieldError, FieldPair, FormField, FormSection } from "@/components/common/FormField";
import { RecordingLayout } from "@/components/common/RecordingLayout";
import { SearchCombobox, type SearchColumn } from "@/components/common/SearchCombobox";
import { SessionHistory, type HistoryItem } from "@/components/common/SessionHistory";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { NumericInput } from "@/components/ui/numeric-input";
import { DeficitDialog } from "@/features/entries/DeficitDialog";
import { createEntry, type CreateEntryResult } from "@/features/entries/actions";
import { matchesTyped, receivingOptions, type ReceivingOption } from "@/features/entries/receiving-options";
import { ENTRY_REFUSALS, MAX_PACKAGE_COUNT } from "@/server/modules/entries/entries.schemas";
import { packagingLabel, quantityOf, unitCostOf } from "@/features/stock/stock-format";
import type { CreateEntryBody, Entry, Product, Supplier } from "@/lib/api";
import { formatDate, formatTimeOf, todayIso } from "@/lib/dates";
import { formatDecimal, isDecimalInput, toApiDecimal } from "@/lib/decimal";
import { messageForFailure } from "@/lib/form-errors";
import { unitLabel } from "@/lib/units";
import { PageTitle } from "@/components/layout/PageTitle";
import { packagedQuantity, packageUnitCost } from "@/shared/packaging-entry";

const isCount = (typed: string) => /^\d+$/.test(typed) && Number(typed) >= 1 && Number(typed) <= MAX_PACKAGE_COUNT;

const isPrice = (typed: string) => isDecimalInput(typed) && /^\d+(\.\d{1,2})?$/.test(toApiDecimal(typed));

const entryFormSchema = z
  .object({
    productSku: z.string().min(1, "Escolha o produto."),
    // A packaging id, or empty for an entry in the product's own unit.
    packaging: z.string(),
    quantity: z.string(),
    unitCost: z.string(),
    packageCount: z.string(),
    packagePrice: z.string(),
    expiresAt: z.string(),
    noExpiry: z.boolean(),
    supplierId: z.string(),
  })
  // Only the fields of the chosen way of receiving are asked for.
  .superRefine((entry, context) => {
    const issue = (path: string, message: string) => context.addIssue({ code: "custom", path: [path], message });

    if (entry.packaging !== "") {
      if (!isCount(entry.packageCount))
        issue("packageCount", "Informe um número inteiro de embalagens, de 1 a 99.999.");
      if (!isPrice(entry.packagePrice)) issue("packagePrice", "Informe o preço com até 2 casas decimais.");
      return;
    }

    if (!isDecimalInput(entry.quantity)) issue("quantity", "Informe a quantidade, com até 6 casas decimais.");
    else if (Number(toApiDecimal(entry.quantity)) <= 0) issue("quantity", "A quantidade deve ser maior que zero.");

    if (!isDecimalInput(entry.unitCost)) issue("unitCost", "Informe o custo unitário, com até 6 casas decimais.");
  })
  // A lot with no expiry is something the operator says, never something a blank field implies.
  .refine((entry) => entry.noExpiry || entry.expiresAt !== "", {
    path: ["expiresAt"],
    message: 'Informe a validade ou marque "Sem data de validade".',
  })
  .refine((entry) => entry.noExpiry || entry.expiresAt === "" || entry.expiresAt >= todayIso(), {
    path: ["expiresAt"],
    message: "A validade não pode ser anterior a hoje.",
  });

type EntryForm = z.infer<typeof entryFormSchema>;

const EMPTY_FORM: EntryForm = {
  productSku: "",
  packaging: "",
  quantity: "",
  unitCost: "",
  packageCount: "",
  packagePrice: "",
  expiresAt: "",
  noExpiry: false,
  supplierId: "",
};

const SAVE_MESSAGES = {
  404: "O produto ou o fornecedor já não existe mais. Atualize a página.",
  409: "Esse produto está inativo e não recebe entradas.",
};

// The refusals of an entry by packaging say which part was refused; each gets its own sentence.
const REFUSAL_MESSAGES: Record<string, string> = {
  [ENTRY_REFUSALS.packagingNotFound]: "Essa embalagem não existe mais. Atualize a página.",
  [ENTRY_REFUSALS.packagingInactive]: "Essa embalagem foi inativada e não recebe entradas. Atualize a página.",
  [ENTRY_REFUSALS.quantityTooLarge]: "Essa quantidade de embalagens passa do que o estoque guarda.",
  [ENTRY_REFUSALS.costTooLarge]: "Esse preço por embalagem dá um custo por unidade maior do que o estoque guarda.",
};

function toBody(values: EntryForm): CreateEntryBody {
  const common = {
    productSku: values.productSku,
    expiresAt: values.noExpiry ? null : values.expiresAt,
    ...(values.supplierId === "" ? {} : { supplierId: values.supplierId }),
  };

  if (values.packaging !== "") {
    return {
      ...common,
      packagingId: values.packaging,
      packageCount: Number(values.packageCount),
      packagePrice: toApiDecimal(values.packagePrice),
    };
  }

  return { ...common, quantity: toApiDecimal(values.quantity), unitCost: toApiDecimal(values.unitCost) };
}

/** What the recorded entry amounts to: "10 × 380 g (3,8 kg)" when it came in packagings. */
function receivedOf({ quantity, product, lot }: Entry): string {
  const total = quantityOf(quantity, product.unit);

  if (lot.packaging === null) return total;

  return `${lot.packaging.count} × ${packagingLabel(lot.packaging.brand, lot.packaging.content, product.unit)} (${total})`;
}

/** The recorded entry as the history lists it, opening to where it left the lot and the stock. */
function historyItemOf(entry: Entry): HistoryItem {
  const { product, lot, stock } = entry;

  return {
    id: entry.id,
    title: product.description,
    time: formatTimeOf(entry.createdAt),
    summary: receivedOf(entry),
    note: `Custo ${unitCostOf(entry.unitCost, product.unit)}`,
    details: [
      ["Validade do lote", lot.expiresAt === null ? "Sem validade" : formatDate(lot.expiresAt)],
      ["Fornecedor", lot.supplier?.name ?? "—"],
      ["Saldo do lote", quantityOf(lot.quantity, product.unit)],
      ["Estoque atual", quantityOf(stock.quantity, product.unit)],
      ["Último custo", unitCostOf(stock.lastEntryCost, product.unit)],
      ["Custo médio", unitCostOf(stock.averageCost, product.unit)],
    ],
  };
}

const RECEIVING_COLUMNS: readonly SearchColumn<ReceivingOption>[] = [
  // Left out on a phone, for the product to fit: the barcode still finds it.
  {
    header: "Código de barras",
    cell: ({ code }) => (code === "" ? "—" : code),
    className: "text-muted-foreground tabular-nums max-sm:hidden",
  },
  { header: "Produto", cell: ({ product }) => product },
  { header: "Marca", cell: ({ brand }) => brand },
  { header: "Peso", cell: ({ weight }) => weight, className: "text-right tabular-nums" },
  { header: "Unidade", cell: ({ unit }) => unit },
];

const PRODUCT_FIRST = "Escolha o produto primeiro";

/** The 409 that carries `deficit` is the negative balance waiting to be settled, not a refusal. */
function deficitOf(result: CreateEntryResult): string | null {
  if (result.ok || result.status !== 409 || !("deficit" in result)) return null;

  return typeof result.deficit === "string" ? result.deficit : null;
}

interface EntryPageProps {
  /** The catalog as the server read it. */
  products: Product[];
  suppliers: Supplier[];
}

export function EntryPage({ products, suppliers }: EntryPageProps) {
  const [failure, setFailure] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [recorded, setRecorded] = useState<Entry[]>([]);
  const [unsettled, setUnsettled] = useState<{ body: CreateEntryBody; deficit: string } | null>(null);
  // The field to focus once it can be: the quantity waits for a product, and is another field for a packaging.
  const [focusNext, setFocusNext] = useState<"productSku" | "packageCount" | "quantity" | null>(null);

  const form = useForm<EntryForm>({ resolver: zodResolver(entryFormSchema), defaultValues: EMPTY_FORM });
  const noExpiry = form.watch("noExpiry");
  const chosenSku = form.watch("productSku");
  const packaging = form.watch("packaging");
  const packageCount = form.watch("packageCount");
  const packagePrice = form.watch("packagePrice");
  const quantity = form.watch("quantity");
  const unitCost = form.watch("unitCost");

  async function save(body: CreateEntryBody): Promise<void> {
    setSaving(true);

    try {
      const result = await createEntry(body);

      if (result.ok) {
        setRecorded((earlier) => [result.data, ...earlier]);
        toast.success("Entrada lançada.");
        // The next item most likely comes off the same invoice.
        form.reset({ ...EMPTY_FORM, supplierId: body.supplierId ?? "" });
        // Ready for the next item off the invoice.
        setFocusNext("productSku");
        return;
      }

      const deficit = deficitOf(result);

      if (deficit !== null) setUnsettled({ body, deficit });
      else
        setFailure(
          ("message" in result ? REFUSAL_MESSAGES[result.message] : undefined) ??
            messageForFailure(result, SAVE_MESSAGES),
        );
    } catch (error) {
      setFailure(messageForFailure(error));
    } finally {
      setSaving(false);
    }
  }

  // An inactive product is refused by the server, so it is never offered.
  const active = products.filter((product) => product.isActive);
  const options = useMemo(() => receivingOptions(products), [products]);
  const chosen = active.find(({ sku }) => sku === chosenSku);
  const chosenUnit = chosen === undefined ? undefined : unitLabel(chosen.unit);
  const chosenPackaging = chosen?.packagings.find(({ id }) => id === packaging);

  const waitsForProduct = chosen === undefined ? PRODUCT_FIRST : undefined;

  // What was typed so far amounts to, in the product's unit.
  const amount = amountOf();

  function amountOf(): string {
    if (chosen === undefined) return "—";

    if (chosenPackaging !== undefined) {
      if (!isCount(packageCount) || !isPrice(packagePrice)) return "—";

      const { content } = chosenPackaging;

      return `${quantityOf(packagedQuantity(content, Number(packageCount)), chosen.unit)} a ${unitCostOf(
        packageUnitCost(toApiDecimal(packagePrice), content),
        chosen.unit,
      )}`;
    }

    if (!isDecimalInput(quantity) || !isDecimalInput(unitCost)) return "—";

    return `${quantityOf(toApiDecimal(quantity), chosen.unit)} a ${unitCostOf(toApiDecimal(unitCost), chosen.unit)}`;
  }

  function receive(option: ReceivingOption | null, { onward }: { onward: boolean }): void {
    form.setValue("productSku", option?.sku ?? "", { shouldValidate: form.formState.isSubmitted });
    form.setValue("packaging", option?.packaging ?? "");

    if (option !== null && onward) setFocusNext(option.packaging === "" ? "quantity" : "packageCount");
  }

  useEffect(() => {
    if (focusNext === null) return;

    form.setFocus(focusNext);
    setFocusNext(null);
  }, [focusNext, form]);

  const { field: productField } = useController({ control: form.control, name: "productSku" });
  const owing = active.find((product) => product.sku === unsettled?.body.productSku);

  const { errors } = form.formState;

  return (
    <>
      <PageTitle>Entradas</PageTitle>

      {options.length === 0 ? (
        <p>Nenhuma mercadoria ativa cadastrada.</p>
      ) : (
        <RecordingLayout
          form={
            <form
              onSubmit={form.handleSubmit((values) => {
                setFailure(null);
                return save(toBody(values));
              })}
              className="flex flex-col gap-8"
              noValidate
            >
              <FormField id="entry-product" label="Produto" required error={errors.productSku?.message}>
                {(control) => (
                  <SearchCombobox
                    control={control}
                    inputRef={productField.ref}
                    options={options}
                    value={chosen === undefined ? "" : `${chosenSku}:${packaging}`}
                    onChoose={receive}
                    matches={matchesTyped}
                    emptyMessage={(typed) =>
                      /^\d+$/.test(typed.trim())
                        ? "Código não cadastrado em nenhuma embalagem ativa."
                        : "Nenhum produto encontrado."
                    }
                    columns={RECEIVING_COLUMNS}
                    gridClassName="grid-cols-[minmax(0,1fr)_7.25rem_2.5rem_3.25rem] sm:grid-cols-[7.5rem_minmax(0,1fr)_8rem_3.5rem_3.5rem]"
                    placeholder="Código de barras, descrição ou marca"
                    autoFocus
                  />
                )}
              </FormField>

              <FormSection title="Quantidade e custo">
                {/* Both ways of receiving take the same places; the keys keep what is typed for one out of the other. */}
                {chosenPackaging !== undefined ? (
                  <FieldPair key="packaged">
                    <FormField
                      id="entry-package-count"
                      label="Quantidade"
                      required
                      error={errors.packageCount?.message}
                    >
                      {(control) => (
                        <NumericInput {...control} format="digits" trailing="emb." {...form.register("packageCount")} />
                      )}
                    </FormField>
                    <FormField
                      id="entry-package-price"
                      label="Preço por embalagem"
                      required
                      error={errors.packagePrice?.message}
                    >
                      {(control) => (
                        <NumericInput
                          {...control}
                          leading="R$"
                          minFractionDigits={2}
                          {...form.register("packagePrice")}
                        />
                      )}
                    </FormField>
                  </FieldPair>
                ) : (
                  <FieldPair key="loose">
                    <FormField
                      id="entry-quantity"
                      label="Quantidade"
                      required
                      error={errors.quantity?.message}
                      disabledReason={waitsForProduct}
                    >
                      {(control) => <NumericInput {...control} trailing={chosenUnit} {...form.register("quantity")} />}
                    </FormField>
                    <FormField
                      id="entry-unit-cost"
                      label="Custo unitário"
                      required
                      error={errors.unitCost?.message}
                      disabledReason={waitsForProduct}
                    >
                      {(control) => (
                        <NumericInput
                          {...control}
                          leading={chosen === undefined ? undefined : "R$"}
                          minFractionDigits={2}
                          {...form.register("unitCost")}
                        />
                      )}
                    </FormField>
                  </FieldPair>
                )}

                <dl className="flex flex-wrap justify-between gap-x-4 rounded-md bg-muted/50 px-3 py-2 text-sm">
                  <dt className="text-muted-foreground">Entra no estoque</dt>
                  <dd className="font-medium tabular-nums">{amount}</dd>
                </dl>
              </FormSection>

              <FormSection title="Lote">
                <div className="flex flex-col gap-2">
                  <FormField
                    id="entry-expires-at"
                    label="Validade"
                    required={!noExpiry}
                    error={errors.expiresAt?.message}
                  >
                    {(control) => (
                      <Input
                        {...control}
                        type="date"
                        min={todayIso()}
                        disabled={noExpiry}
                        {...form.register("expiresAt")}
                      />
                    )}
                  </FormField>
                  <div className="flex min-h-8 items-center gap-2">
                    <Checkbox
                      id="entry-no-expiry"
                      checked={noExpiry}
                      onCheckedChange={(checked) => {
                        form.setValue("noExpiry", checked === true);
                        form.setValue("expiresAt", "", { shouldValidate: form.formState.isSubmitted });
                      }}
                    />
                    <Label htmlFor="entry-no-expiry" className="py-1.5">
                      Sem data de validade
                    </Label>
                  </div>
                </div>

                <FormField id="entry-supplier" label="Fornecedor">
                  {(control) => (
                    <NativeSelect {...control} {...form.register("supplierId")}>
                      <option value="">Sem fornecedor</option>
                      {suppliers.map((supplier) => (
                        <option key={supplier.id} value={supplier.id}>
                          {supplier.name}
                        </option>
                      ))}
                    </NativeSelect>
                  )}
                </FormField>
              </FormSection>

              {failure !== null ? (
                <div role="alert">
                  <FieldError>{failure}</FieldError>
                </div>
              ) : null}

              <Button type="submit" disabled={saving} className="self-start">
                Lançar entrada
              </Button>
            </form>
          }
          history={
            <SessionHistory
              title="Entradas lançadas"
              empty="O que você lançar aparece aqui."
              items={recorded.map(historyItemOf)}
            />
          }
        />
      )}

      <DeficitDialog
        owed={
          unsettled !== null && owing !== undefined
            ? `${owing.description} está com o estoque negativo em ${formatDecimal(unsettled.deficit)} ${unitLabel(owing.unit)}`
            : null
        }
        onCancel={() => setUnsettled(null)}
        onSettle={(deficit) => {
          if (unsettled === null) return;

          setUnsettled(null);
          void save({ ...unsettled.body, deficit });
        }}
      />
    </>
  );
}
