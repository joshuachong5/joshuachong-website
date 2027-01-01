import type { Metadata, Viewport } from "next";
import { Barlow_Semi_Condensed } from "next/font/google";
import { Circuit } from "@/components/circuit/circuit";
import { profile } from "@/data/site";

const circuitHeading = Barlow_Semi_Condensed({
  variable: "--font-circuit-heading",
  subsets: ["latin"],
  weight: "700",
  display: "swap",
});

export const metadata: Metadata = {
  title: `${profile.name} | Interactive Portfolio`,
  description: `Explore ${profile.name}’s work in robotics and autonomous systems on a Formula SAE-inspired circuit.`,
};

export const viewport: Viewport = {
  themeColor: "#111a24",
};

export default function HomePage() {
  return <Circuit headingFontClassName={circuitHeading.variable} />;
}
