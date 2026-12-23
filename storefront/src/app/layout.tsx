import "../styles/globals.css"
import type { Metadata, Viewport } from "next"
import { CartProvider } from "../lib/cart-context"
import { UserModeProvider } from "../lib/user-mode-context"
import Header from "../components/Header"
import WelcomeModal from "../components/WelcomeModal"
import UserModeModal from "../components/UserModeModal"
import PwaInstallBanner from "../components/PwaInstallBanner"
import SeasonalSnow from "../components/SeasonalSnow"

export const viewport: Viewport = {
  themeColor: "#0d3472",
  width: "device-width",
  initialScale: 1,
}

export const metadata: Metadata = {
  title: "Softwave Printing & Packaging — Online Shop",
  description:
    "Official online shop for Softwave Printing & Packaging (Pvt) Ltd, Colombo 05. Configure business cards, brochures, books, packaging, signage & gifts in LKR and complete checkout on WhatsApp.",
  applicationName: "Softwave Shop",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Softwave Shop",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>
        <UserModeProvider>
          <CartProvider>
            <Header />
            <SeasonalSnow />
            <WelcomeModal />
            <UserModeModal />
            <main>{children}</main>
            <PwaInstallBanner />
            <footer className="site-footer">
              <div
                className="container"
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  gap: 16,
                }}
              >
                <div>
                  <strong style={{ color: "var(--text)" }}>
                    Softwave Printing &amp; Packaging (Pvt) Ltd
                  </strong>
                  <div>107D, Havelock Road, Colombo 05, Sri Lanka</div>
                  <div>Quickprint Division: 184, Havelock Road, Colombo 05</div>
                  <div style={{ marginTop: 6 }}>
                    <a
                      href="/visit"
                      style={{ color: "var(--brand)", fontWeight: 600, textDecoration: "underline" }}
                    >
                      Book Showroom Visit &amp; Car Parking Pass &rarr;
                    </a>
                  </div>
                </div>
                <div>
                  <div>WhatsApp / Tel: +94 777 389 522 | +94 11 250 2295</div>
                  <div>Email: info@softwave.lk</div>
                  <div>Hours: Mon–Fri 8:30 AM – 5:00 PM • Sat 8:30 AM – 1:00 PM</div>
                </div>
              </div>
            </footer>
          </CartProvider>
        </UserModeProvider>
      </body>
    </html>
  )
}
