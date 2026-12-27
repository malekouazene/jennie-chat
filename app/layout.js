import { Inter } from "next/font/google";
import "./globals.css";

const font = Inter({ subsets: ["latin"] });

export const metadata = { title: "Jennie Birthday Chat" };
export default function Layout({ children }) {
  return (<html lang="en"><body className={`${font.className} bg-[#fdfaf6] text-center text-[#17141a]`}>{children}</body></html>);
}