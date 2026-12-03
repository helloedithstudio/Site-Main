import type { Metadata } from "next";
import Waitlist from "@/components/waitlist/Waitlist";
import "@/styles/docs.css";
import "@/styles/legion.css";
import "@/styles/join.css";

export const metadata: Metadata = {
  title: "Waitlist | edith",
  description: "Leave your email and hear from edith when your spot opens.",
};

export default function WaitlistPage() {
  return <Waitlist />;
}
