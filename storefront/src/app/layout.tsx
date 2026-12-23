import "../styles/globals.css"
import type { Metadata } from "next"
import { CartProvider } from "../lib/cart-context"
import { UserModeProvider } from "../lib/user-mode-context"
import Header from "../components/Header"
import WelcomeModal from "../components/WelcomeModal"
import UserModeModal from "../components/UserModeModal"

export const metadata: Metadata = {
  title: "Softwave Printing & Packaging — Online Shop",
  description:
    "Official online shop for Softwave Printing & Packaging (Pvt) Ltd, Colombo 05. Configure business cards, brochures, books, packaging, signage & gifts in LKR and complete checkout on WhatsApp.",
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
            <WelcomeModal />
            <UserModeModal />
            <main>{children}</main>
            <footer
              style={{
                borderTop: "1px solid var(--line)",
                padding: "28px 20px",
                marginTop: 40,
                color: "var(--muted)",
                fontSize: 13,
              }}
            >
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
