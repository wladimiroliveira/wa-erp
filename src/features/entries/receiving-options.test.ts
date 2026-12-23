import { describe, expect, it } from "vitest";
import { matchesTyped, receivingOptions } from "@/features/entries/receiving-options";
import { aPackaging, aProduct } from "@/tests/samples";

const CAN = aPackaging({ id: "can", brand: "MOÇA", content: "0.38", gtin: "7891000100103" });
const SACK = aPackaging({ id: "sack", brand: "ITALAC", content: "1", gtin: null });
const RETIRED = aPackaging({ id: "old", content: "5", gtin: "7891000100110", isActive: false });
const SUGAR = aProduct({ sku: "sugar", description: "AÇÚCAR", packagings: [CAN, SACK, RETIRED] });
const FLOUR = aProduct({ sku: "flour", description: "FARINHA", packagings: [] });

const labels = (typed: string) =>
  receivingOptions([SUGAR, FLOUR])
    .filter((option) => matchesTyped(option, typed))
    .map(({ label }) => label);

describe("receivingOptions", () => {
  it("offers each product in every way it is received: its active packagings first, then loose", () => {
    expect(receivingOptions([SUGAR, FLOUR])).toEqual([
      expect.objectContaining({ sku: "sugar", packaging: "can", label: "AÇÚCAR · MOÇA 380 g", code: "7891000100103" }),
      expect.objectContaining({ sku: "sugar", packaging: "sack", label: "AÇÚCAR · ITALAC 1 kg", code: "" }),
      expect.objectContaining({ sku: "sugar", packaging: "", label: "AÇÚCAR · Sem embalagem (kg)", code: "" }),
      expect.objectContaining({ sku: "flour", packaging: "", label: "FARINHA · Sem embalagem (kg)", code: "" }),
    ]);
  });

  it("keeps the product, the brand, the weight and its unit apart, for a column each", () => {
    const [can, , loose] = receivingOptions([SUGAR]);

    expect(can).toMatchObject({ product: "AÇÚCAR", brand: "MOÇA", weight: "380", unit: "g" });
    expect(loose).toMatchObject({ product: "AÇÚCAR", brand: "Sem embalagem", weight: "A granel", unit: "kg" });
  });

  it("offers no inactive product", () => {
    expect(receivingOptions([{ ...FLOUR, isActive: false }])).toEqual([]);
  });

  it("offers no manufactured product: a production is what puts it in stock", () => {
    const bread = aProduct({ sku: "bread", kind: "MANUFACTURED", packagings: [SACK] });

    expect(receivingOptions([bread])).toEqual([]);
  });

  it("gives each option a value of its own", () => {
    const values = receivingOptions([SUGAR, FLOUR]).map(({ value }) => value);

    expect(new Set(values).size).toBe(values.length);
  });
});

describe("matchesTyped", () => {
  it("finds by the start of the barcode, never by its middle", () => {
    expect(labels("78910")).toEqual(["AÇÚCAR · MOÇA 380 g"]);
    expect(labels("00103")).toEqual([]);
  });

  it("finds by description, brand or content, whatever the case, the accents and the order", () => {
    expect(labels("acucar")).toHaveLength(3);
    expect(labels("moca")).toEqual(["AÇÚCAR · MOÇA 380 g"]);
    expect(labels("italac açú")).toEqual(["AÇÚCAR · ITALAC 1 kg"]);
    expect(labels("380")).toEqual(["AÇÚCAR · MOÇA 380 g"]);
  });

  it("finds everything while nothing is typed", () => {
    expect(labels("  ")).toHaveLength(4);
  });
});
