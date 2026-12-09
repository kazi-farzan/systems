import type { Metadata } from "next";
import { Builder } from "@/components/builder/Builder";

export const metadata: Metadata = {
  title: "System Map Builder",
  description:
    "Sketch a system on a drag-and-drop canvas: frontend, backend, database, auth, payments and more.",
};

export default function BuilderPage() {
  return (
    <>
      {/* Visually hidden, but gives the page a proper heading for screen readers. */}
      <h1 className="sr-only">System Map Builder</h1>
      <Builder />
    </>
  );
}
