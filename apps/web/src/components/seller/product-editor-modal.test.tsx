import { PRODUCTS } from "@skinsense/domain";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ProductEditorModal } from "./product-editor-modal";

describe("ProductEditorModal", () => {
  it("seeds the description and caution from the product and saves the edited values", async () => {
    const onSave = vi.fn();
    const product = { ...PRODUCTS[0], description: "Old description", caution: "Old caution" };
    render(<ProductEditorModal open onOpenChange={() => {}} initialProduct={product} onSave={onSave} />);

    const description = screen.getByLabelText("Mô Tả Chi Tiết");
    const caution = screen.getByLabelText("Lưu Ý Khi Sử Dụng");
    expect(description).toHaveValue("Old description");
    expect(caution).toHaveValue("Old caution");

    fireEvent.change(description, { target: { value: "New description" } });
    fireEvent.change(caution, { target: { value: "New caution" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu sản phẩm" }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0]).toMatchObject({ description: "New description", caution: "New caution" });
  });

  it("does not save a product without a name and brand", () => {
    const onSave = vi.fn();
    render(<ProductEditorModal open onOpenChange={() => {}} onSave={onSave} />);
    fireEvent.click(screen.getByRole("button", { name: "Lưu sản phẩm" }));
    expect(screen.getByText("Vui lòng nhập tên thương hiệu sản phẩm.")).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });
});
