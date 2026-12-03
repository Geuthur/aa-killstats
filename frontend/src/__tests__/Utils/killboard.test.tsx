// Third Party
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

// AA Killstats
import { renderCharacterPortrait, renderLink, renderShipImage } from "@/Utils/killboard";

describe("killboard utils", () => {
  it("renderLink opens external links in a new tab", () => {
    render(renderLink({ url: "https://example.com/", text: "Example", external: true }));
    const link = screen.getByRole("link", { name: "Example" });
    expect(link).toHaveAttribute("href", "https://example.com/");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("renderLink keeps internal links in the same tab", () => {
    render(renderLink({ url: "/killstats/", text: "Internal" }));
    expect(screen.getByRole("link", { name: "Internal" })).not.toHaveAttribute("target");
  });

  it("renderShipImage falls back to the item icon", () => {
    render(renderShipImage(587, "Rifter"));
    const img = screen.getByRole("img", { name: "Rifter" }) as HTMLImageElement;
    expect(img.src).toContain("587");
    img.dispatchEvent(new Event("error"));
    expect(img.src).toContain("587");
  });

  it("renderCharacterPortrait renders the portrait", () => {
    const { container } = render(<>{renderCharacterPortrait(90000001, 64)}</>);
    expect(container.querySelector("img")?.getAttribute("src")).toContain("90000001");
  });
});
