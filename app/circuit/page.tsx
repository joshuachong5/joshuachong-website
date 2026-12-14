import type { Metadata } from "next";
import { Circuit } from "@/components/circuit/circuit";

export const metadata: Metadata = {
  title: "Pit Straight | Joshua Chong",
  description: "Drive through Joshua Chong’s Carnegie Mellon Racing projects on a short Formula SAE circuit.",
};

export default function CircuitPage() {
  return <Circuit />;
}
