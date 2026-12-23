"use client"

import { Suspense } from "react"
import { useSearchParams } from "next/navigation"
import VisitBookingWidget from "../../components/VisitBookingWidget"

function VisitPageContent() {
  const searchParams = useSearchParams()
  const productFromQuery = searchParams.get("product") || ""
  const handleFromQuery = searchParams.get("handle") || ""

  return (
    <div className="container" style={{ padding: "28px 20px 64px" }}>
      <div className="visit-header" style={{ marginBottom: 22 }}>
        <div>
          <span className="eyebrow">
            COLOMBO 05 SHOWROOM · APPOINTMENT &amp; CAR PASS
          </span>
          <h1 style={{ margin: "6px 0 8px", fontSize: 32 }}>
            Showroom Visit &amp; Car Parking Pass
          </h1>
          <p className="muted" style={{ margin: 0, maxWidth: 640 }}>
            Book a time to feel paper stocks, approve colour proofs, or collect orders at Havelock Road—and reserve a dedicated customer car parking pass before you arrive.
          </p>
        </div>
      </div>

      <VisitBookingWidget
        productTitle={productFromQuery}
        productHandle={handleFromQuery}
      />
    </div>
  )
}

export default function VisitPage() {
  return (
    <Suspense
      fallback={
        <div className="container" style={{ padding: 40 }}>
          Loading showroom booking...
        </div>
      }
    >
      <VisitPageContent />
    </Suspense>
  )
}
