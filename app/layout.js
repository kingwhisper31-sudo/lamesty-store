import "./globals.css";
import { Cormorant_Garamond, Montserrat } from "next/font/google";

const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-display",
});
const sans = Montserrat({ subsets: ["latin"], variable: "--font-sans" });

export const metadata = {
  title: "Lamesty Timeless Fashion",
  description: "Premium men's streetwear in Abuja, Nigeria.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${display.variable} ${sans.variable}`}>{children}</body>
    </html>
  );
}
