import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Sans les globales de Vitest, le nettoyage du DOM entre deux tests doit être déclaré.
afterEach(() => cleanup());
