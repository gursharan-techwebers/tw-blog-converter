import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Neuron to WP converter",
  description:
    "Clean NeuronWriter HTML for WordPress. Your content stays in this browser.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="antialiased">
      <body>{children}</body>
    </html>
  );
}
