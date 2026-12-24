import type { Metadata } from "next";
import { Circuit } from "@/components/circuit/circuit";
import { profile } from "@/data/site";

export const metadata: Metadata = {
  title: `${profile.name} | Interactive Portfolio`,
  description: `Explore ${profile.name}’s work in robotics and autonomous systems on a Formula SAE-inspired circuit.`,
};

export default function CircuitPage() {
  return <Circuit />;
}
