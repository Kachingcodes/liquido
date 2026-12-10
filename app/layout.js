import { Lato } from "next/font/google";
import "./globals.css";
import { Analytics } from "@vercel/analytics/react"; 
import { StoreProvider } from "./context/StoreContext";
import { ThemeProvider } from "./context/ThemeContext";
import LiquidScrollbarEffects from "./components/LiquidScrollbarEffects";
import { Suspense } from "react";

const lato = Lato({
  subsets: ["latin"],
  weight: ["100", "300", "400", "700", "900"]
});

const THEME_INIT_SCRIPT = `
(function () {
  try {
    var saved = localStorage.getItem("theme");
    if (saved === "dark") {
      document.documentElement.classList.add("dark");
      document.documentElement.style.colorScheme = "dark";
    } else {
      document.documentElement.classList.remove("dark");
      document.documentElement.style.colorScheme = "light";
    }
  } catch (e) {}
})();
`;

export const metadata = {
  title: "LIQUIDO",
  description: "Everything liquid, delivered cleanly.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body
        className={`${lato.className} antialiased`}
      >
        <ThemeProvider>
          <Suspense fallback={null}>
            <StoreProvider>
              {children}
              <LiquidScrollbarEffects />
              <Analytics/>
            </StoreProvider>
          </Suspense>
        </ThemeProvider>
      </body>
    </html>
  );
}

