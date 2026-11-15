import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import "../i18n";
import { appels } from "../test/maplibre";
import { ComparateurAvantApres } from "./ComparateurAvantApres";

const emprise: [number, number, number, number] = [14.6, 10.0, 15.6, 10.4];

describe("ComparateurAvantApres", () => {
  it("affiche les deux images et déplace le séparateur", async () => {
    const { container } = render(
      <ComparateurAvantApres
        couches={[]}
        avant={{ id: "avant-1", url: "/static/avant.png", emprise, date: "2024-09-21" }}
        apres={{ id: "apres-1", url: "/static/apres.png", emprise, date: "2024-10-18" }}
      />,
    );
    await waitFor(() => expect(appels.sources.map((s) => s.id)).toEqual(expect.arrayContaining(["avant-1", "apres-1"])));
    fireEvent.change(screen.getByRole("slider"), { target: { value: "30" } });
    const haut = container.querySelectorAll(".couche")[1] as HTMLElement;
    expect(haut.style.clipPath).toBe("inset(0 0 0 30%)");
    expect(screen.getByText("30 %")).toBeInTheDocument();
  });
});
