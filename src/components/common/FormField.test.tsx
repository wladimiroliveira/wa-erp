import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FormField, FormSection } from "@/components/common/FormField";
import { Input } from "@/components/ui/input";

describe("FormField", () => {
  it("names its control, and marks only a required one", () => {
    render(
      <>
        <FormField id="name" label="Nome" required>
          {(control) => <Input {...control} />}
        </FormField>
        <FormField id="note" label="Observação">
          {(control) => <Input {...control} />}
        </FormField>
      </>,
    );

    expect(screen.getByLabelText("Nome")).toBeRequired();
    expect(screen.getByText("Nome")).toHaveClass("after:content-['*']");
    expect(screen.getByLabelText("Observação")).not.toBeRequired();
    expect(screen.getByText("Observação")).not.toHaveClass("after:content-['*']");
  });

  it("ties the error to the control", () => {
    render(
      <FormField id="name" label="Nome" error="Informe o nome.">
        {(control) => <Input {...control} />}
      </FormField>,
    );

    expect(screen.getByLabelText("Nome")).toBeInvalid();
    expect(screen.getByLabelText("Nome")).toHaveAccessibleDescription("Informe o nome.");
  });

  it("disables a control that waits for something else, its reason kept readable", () => {
    render(
      <FormField id="price" label="Preço" disabledReason="Escolha o produto primeiro">
        {(control) => <Input {...control} />}
      </FormField>,
    );

    expect(screen.getByLabelText("Preço")).toBeDisabled();
    expect(screen.getByLabelText("Preço")).toHaveAttribute("placeholder", "Escolha o produto primeiro");
    expect(screen.getByLabelText("Preço")).toHaveClass("disabled:opacity-100");
  });
});

describe("FormSection", () => {
  it("groups its fields under a title", () => {
    render(<FormSection title="Lote">campos</FormSection>);

    expect(screen.getByRole("group", { name: "Lote" })).toHaveTextContent("campos");
  });
});
