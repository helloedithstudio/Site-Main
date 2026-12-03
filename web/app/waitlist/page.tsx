import type { Metadata } from "next";
import Waitlist from "@/components/waitlist/Waitlist";
import "@/styles/waitlist.css";

export const metadata: Metadata = {
  title: "Waitlist | edith",
  description: "Leave your email and hear from edith when your spot opens.",
};

export default function WaitlistPage() {
  return <Waitlist />;
}
