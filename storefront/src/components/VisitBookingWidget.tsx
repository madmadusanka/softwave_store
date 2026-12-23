"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"

const WHATSAPP_NUMBER = "94777389522"
const PASS_STORAGE_KEY = "softwave_visit_pass_v1"

type BranchId = "main_107d" | "quickprint_184"
type VehicleType = "Car" | "SUV / Van" | "Bike / Three-Wheeler"
type PassStatus = "booked" | "arrived" | "completed"

export interface VisitPass {
  passId: string
  branch: BranchId
  branchLabel: string
  branchAddress: string
  purpose: string
  productTitle?: string
  dateLabel: string
  timeSlot: string
  needsParking: boolean
  parkingBay?: string
  vehicleNumber?: string
  vehicleType?: VehicleType
  customerName: string
  customerPhone: string
  notes?: string
  status: PassStatus
  createdAt: string
  arrivedAt?: string
  parkingMinutes: number
}

const BRANCHES: Record<
  BranchId,
  {
    label: string
    address: string
    bays: Array<{ id: string; name: string; tag: string }>
  }
> = {
  main_107d: {
    label: "Main Showroom",
    address: "107D, Havelock Road, Colombo 05",
    bays: [
      { id: "P1", name: "Bay P1", tag: "Front Gate" },
      { id: "P2", name: "Bay P2", tag: "Showroom Entry" },
      { id: "P3", name: "Bay P3", tag: "Bulk Pickup / Loading" },
      { id: "P4", name: "Bay P4", tag: "VIP / Consultation" },
    ],
  },
  quickprint_184: {
    label: "Quickprint Division",
    address: "184, Havelock Road, Colombo 05",
    bays: [
      { id: "Q1", name: "Bay Q1", tag: "Express Drop-In" },
      { id: "Q2", name: "Bay Q2", tag: "Quick Pickup" },
    ],
  },
}

const VISIT_PURPOSES = [
  "View Paper & Finish Samples",
  "Approve Print Proof",
  "Custom Packaging / Bulk Quote",
  "Collect Ready Order",
]

const WEEKDAY_SLOTS = [
  "09:00 AM",
  "10:00 AM",
  "11:30 AM",
  "01:30 PM",
  "03:00 PM",
  "04:15 PM",
]

const SATURDAY_SLOTS = ["09:00 AM", "10:00 AM", "11:00 AM", "12:00 PM"]
const WEEKDAY_HEADERS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

function toIsoDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

function getInitialWorkingDate(): Date {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  if (d.getDay() === 0) {
    d.setDate(d.getDate() + 1)
  }
  return d
}

function formatDateLabel(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number)
  const date = new Date(y, (m || 1) - 1, d || 1)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const diffDays = Math.round(
    (date.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  )
  const formatted = date.toLocaleDateString("en-LK", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  })
  if (diffDays === 0) return `Today (${formatted})`
  if (diffDays === 1) return `Tomorrow (${formatted})`
  return formatted
}

function generatePassId(): string {
  const rand = Math.floor(1000 + Math.random() * 9000)
  return `SW-PASS-${rand}`
}

interface VisitBookingWidgetProps {
  productTitle?: string
  productHandle?: string
  compact?: boolean
}

export default function VisitBookingWidget({
  productTitle = "",
  productHandle = "",
  compact = false,
}: VisitBookingWidgetProps) {
  const initialDate = useMemo(() => getInitialWorkingDate(), [])
  const todayIso = useMemo(() => {
    const t = new Date()
    t.setHours(0, 0, 0, 0)
    return toIsoDate(t)
  }, [])

  const [activePass, setActivePass] = useState<VisitPass | null>(null)
  const [showBookingForm, setShowBookingForm] = useState(true)

  const [branch, setBranch] = useState<BranchId>("main_107d")
  const [purpose, setPurpose] = useState(
    productTitle ? "View Paper & Finish Samples" : VISIT_PURPOSES[0]
  )
  const [selectedDateIso, setSelectedDateIso] = useState(toIsoDate(initialDate))
  const [calendarMonth, setCalendarMonth] = useState(
    () => new Date(initialDate.getFullYear(), initialDate.getMonth(), 1)
  )
  const [timeSlot, setTimeSlot] = useState(WEEKDAY_SLOTS[0])
  const [needsParking, setNeedsParking] = useState(true)
  const [parkingBay, setParkingBay] = useState("P1")
  const [vehicleNumber, setVehicleNumber] = useState("")
  const [vehicleType, setVehicleType] = useState<VehicleType>("Car")
  const [customerName, setCustomerName] = useState("")
  const [customerPhone, setCustomerPhone] = useState("")
  const [notes, setNotes] = useState("")
  const [formError, setFormError] = useState("")

  const [nowMs, setNowMs] = useState<number>(() => Date.now())

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PASS_STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as VisitPass
        if (parsed && parsed.passId && parsed.status !== "completed") {
          setActivePass(parsed)
          if (!productTitle) {
            setShowBookingForm(false)
          }
        }
      }
    } catch {
      // ignore storage errors
    }
  }, [productTitle])

  useEffect(() => {
    if (activePass?.status !== "arrived") return
    const timer = setInterval(() => setNowMs(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [activePass?.status])

  const isSelectedSaturday = useMemo(() => {
    const [y, m, d] = selectedDateIso.split("-").map(Number)
    return new Date(y, (m || 1) - 1, d || 1).getDay() === 6
  }, [selectedDateIso])

  const selectedDateLabel = useMemo(
    () => formatDateLabel(selectedDateIso),
    [selectedDateIso]
  )

  const availableTimeSlots = isSelectedSaturday ? SATURDAY_SLOTS : WEEKDAY_SLOTS

  useEffect(() => {
    if (!availableTimeSlots.includes(timeSlot)) {
      setTimeSlot(availableTimeSlots[0])
    }
  }, [availableTimeSlots, timeSlot])

  const calendarCells = useMemo(() => {
    const year = calendarMonth.getFullYear()
    const month = calendarMonth.getMonth()
    const firstWeekday = new Date(year, month, 1).getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const todayStart = new Date()
    todayStart.setHours(0, 0, 0, 0)

    const cells: Array<{
      key: string
      dayNum?: number
      iso?: string
      disabled?: boolean
      isSunday?: boolean
      isToday?: boolean
    }> = []

    for (let i = 0; i < firstWeekday; i++) {
      cells.push({ key: `empty-${i}` })
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const cellDate = new Date(year, month, d)
      const iso = toIsoDate(cellDate)
      const isSunday = cellDate.getDay() === 0
      const isPast = cellDate.getTime() < todayStart.getTime()
      cells.push({
        key: iso,
        dayNum: d,
        iso,
        disabled: isPast || isSunday,
        isSunday,
        isToday: iso === todayIso,
      })
    }
    return cells
  }, [calendarMonth, todayIso])

  const canGoPrevMonth = useMemo(() => {
    const now = new Date()
    return (
      calendarMonth.getFullYear() > now.getFullYear() ||
      (calendarMonth.getFullYear() === now.getFullYear() &&
        calendarMonth.getMonth() > now.getMonth())
    )
  }, [calendarMonth])

  const shiftMonth = (delta: number) => {
    setCalendarMonth(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1)
    )
  }

  const branchInfo = BRANCHES[branch]

  const handleBranchChange = (next: BranchId) => {
    setBranch(next)
    setParkingBay(BRANCHES[next].bays[0].id)
  }

  const persistPass = (pass: VisitPass | null) => {
    setActivePass(pass)
    try {
      if (pass) {
        localStorage.setItem(PASS_STORAGE_KEY, JSON.stringify(pass))
      } else {
        localStorage.removeItem(PASS_STORAGE_KEY)
      }
      window.dispatchEvent(new Event("softwave-visit-pass-updated"))
    } catch {
      // ignore
    }
  }

  const openWhatsApp = (message: string) => {
    window.open(
      `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer"
    )
  }

  const handleCreatePass = (e: React.FormEvent) => {
    e.preventDefault()
    setFormError("")

    if (!customerName.trim()) {
      setFormError("Please enter your name to issue the Showroom & Car Pass.")
      return
    }
    if (needsParking && !vehicleNumber.trim()) {
      setFormError(
        "Please enter your vehicle number plate (e.g. WP CAB-4582) to reserve a parking bay."
      )
      return
    }

    const pass: VisitPass = {
      passId: generatePassId(),
      branch,
      branchLabel: branchInfo.label,
      branchAddress: branchInfo.address,
      purpose,
      productTitle: productTitle || undefined,
      dateLabel: selectedDateLabel,
      timeSlot,
      needsParking,
      parkingBay: needsParking ? parkingBay : undefined,
      vehicleNumber: needsParking ? vehicleNumber.trim().toUpperCase() : undefined,
      vehicleType: needsParking ? vehicleType : undefined,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      notes: notes.trim() || undefined,
      status: "booked",
      createdAt: new Date().toISOString(),
      parkingMinutes: 60,
    }

    persistPass(pass)
    setShowBookingForm(false)

    const waMessage = [
      "Hi Softwave! I'd like to book a showroom visit and request a car parking pass:",
      "",
      `Pass ID: ${pass.passId}`,
      `Branch: ${pass.branchLabel} (${pass.branchAddress})`,
      `Date & Time: ${pass.dateLabel} at ${pass.timeSlot}`,
      `Purpose: ${pass.purpose}`,
      pass.productTitle ? `Product of interest: ${pass.productTitle}` : "",
      pass.needsParking
        ? `Car Parking Pass: Requested — Bay ${pass.parkingBay} (${pass.vehicleType}, Plate: ${pass.vehicleNumber})`
        : "Car Parking Pass: Not needed",
      `Name: ${pass.customerName}`,
      pass.customerPhone ? `Phone: ${pass.customerPhone}` : "",
      pass.notes ? `Notes: ${pass.notes}` : "",
      "",
      "Please confirm my appointment & parking slot.",
    ]
      .filter(Boolean)
      .join("\n")

    openWhatsApp(waMessage)
  }

  const handleMarkArrived = () => {
    if (!activePass) return
    const updated: VisitPass = {
      ...activePass,
      status: "arrived",
      arrivedAt: new Date().toISOString(),
    }
    setNowMs(Date.now())
    persistPass(updated)
  }

  const handleNotifyArrivalWhatsApp = () => {
    if (!activePass) return
    const msg = [
      `Hi Softwave! I have arrived at ${activePass.branchLabel} (${activePass.branchAddress}).`,
      `Pass ID: ${activePass.passId}`,
      `Name: ${activePass.customerName}`,
      activePass.needsParking
        ? `Vehicle: ${activePass.vehicleNumber} (${activePass.vehicleType}) — requesting Bay ${activePass.parkingBay}`
        : "",
      activePass.productTitle ? `Visiting about: ${activePass.productTitle}` : "",
      "Please let reception/security know I am here.",
    ]
      .filter(Boolean)
      .join("\n")
    openWhatsApp(msg)
  }

  const handleExtendParking = () => {
    if (!activePass) return
    persistPass({
      ...activePass,
      parkingMinutes: activePass.parkingMinutes + 15,
    })
  }

  const handleReleasePass = () => {
    persistPass(null)
    setShowBookingForm(true)
  }

  const remainingTimeText = useMemo(() => {
    if (!activePass || activePass.status !== "arrived" || !activePass.arrivedAt) {
      return null
    }
    const endMs =
      new Date(activePass.arrivedAt).getTime() +
      activePass.parkingMinutes * 60 * 1000
    const diffSec = Math.max(0, Math.floor((endMs - nowMs) / 1000))
    const mins = Math.floor(diffSec / 60)
    const secs = diffSec % 60
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
  }, [activePass, nowMs])

  return (
    <div>
      {activePass && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
          <button
            type="button"
            className={`pill ${!showBookingForm ? "active" : ""}`}
            onClick={() => setShowBookingForm(false)}
          >
            My Active Pass ({activePass.passId})
          </button>
          <button
            type="button"
            className={`pill ${showBookingForm ? "active" : ""}`}
            onClick={() => setShowBookingForm(true)}
          >
            Book New Visit
          </button>
        </div>
      )}

      {productTitle && showBookingForm && (
        <div
          className="notice"
          style={{
            marginBottom: 18,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div>
            <strong>Visiting about:</strong> {productTitle} — our showroom team will have matching paper &amp; finish samples ready for you.
          </div>
          {!compact && productHandle && (
            <Link href={`/products/${productHandle}`} className="btn btn-sm">
              &larr; Back to Product
            </Link>
          )}
        </div>
      )}

      {activePass && !showBookingForm ? (
        <div className={compact ? "visit-stack-layout" : "visit-pass-layout"}>
          <div
            className={`panel car-pass-card ${
              activePass.status === "arrived" ? "arrived" : ""
            }`}
          >
            <div className="car-pass-top">
              <div>
                <span className="eyebrow" style={{ color: "#bae6fd" }}>
                  SOFTWAVE DIGITAL VISIT &amp; CAR PASS
                </span>
                <div className="car-pass-id">{activePass.passId}</div>
              </div>
              <span
                className={`badge ${
                  activePass.status === "arrived" ? "badge-wa" : "badge-store"
                }`}
              >
                {activePass.status === "arrived"
                  ? "Arrived · Bay Active"
                  : "Booked · Ready for Arrival"}
              </span>
            </div>

            <div className="car-pass-grid">
              <div>
                <span className="car-pass-label">Location</span>
                <strong>{activePass.branchLabel}</strong>
                <div style={{ fontSize: 12, opacity: 0.85 }}>
                  {activePass.branchAddress}
                </div>
              </div>
              <div>
                <span className="car-pass-label">Appointment</span>
                <strong>{activePass.dateLabel}</strong>
                <div style={{ fontSize: 12, opacity: 0.85 }}>
                  {activePass.timeSlot}
                </div>
              </div>
              <div>
                <span className="car-pass-label">Visitor</span>
                <strong>{activePass.customerName}</strong>
                <div style={{ fontSize: 12, opacity: 0.85 }}>
                  {activePass.purpose}
                </div>
              </div>
              {activePass.needsParking && (
                <div>
                  <span className="car-pass-label">Reserved Parking</span>
                  <strong className="car-pass-plate">
                    Bay {activePass.parkingBay} · {activePass.vehicleNumber}
                  </strong>
                  <div style={{ fontSize: 12, opacity: 0.85 }}>
                    {activePass.vehicleType}
                  </div>
                </div>
              )}
            </div>

            {activePass.productTitle && (
              <div className="car-pass-product">
                Product Samples Requested:{" "}
                <strong>{activePass.productTitle}</strong>
              </div>
            )}

            {activePass.status === "arrived" && remainingTimeText && (
              <div className="car-pass-timer">
                <div>
                  <span className="car-pass-label">Customer Parking Timer</span>
                  <div style={{ fontSize: 12, opacity: 0.9 }}>
                    Show this pass to gate security at {activePass.branchAddress}
                  </div>
                </div>
                <div className="car-pass-countdown">{remainingTimeText}</div>
              </div>
            )}
          </div>

          <div
            className="panel"
            style={{ display: "flex", flexDirection: "column", gap: 14 }}
          >
            <h2 style={{ margin: 0, fontSize: 19 }}>
              {activePass.status === "arrived"
                ? "You're Checked In at Softwave"
                : "Arrived at Havelock Road?"}
            </h2>
            <p className="muted" style={{ margin: 0 }}>
              {activePass.status === "arrived"
                ? "Your parking bay is active. Notify reception on WhatsApp so our print team can greet you or bring out your samples."
                : "Tap the button below once you reach our gate to activate your parking bay timer and alert Softwave reception."}
            </p>

            {activePass.status === "booked" ? (
              <button
                type="button"
                className="btn btn-primary btn-block"
                style={{ padding: "13px 18px", fontSize: 15 }}
                onClick={handleMarkArrived}
              >
                I&apos;ve Arrived — Activate Parking Pass
              </button>
            ) : (
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={handleExtendParking}
                >
                  + Extend 15 mins
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ color: "var(--danger)" }}
                  onClick={handleReleasePass}
                >
                  Leave &amp; Release Bay
                </button>
              </div>
            )}

            <button
              type="button"
              className="btn btn-wa btn-block"
              style={{ padding: "12px 18px", fontSize: 14 }}
              onClick={handleNotifyArrivalWhatsApp}
            >
              Notify Reception on WhatsApp (I&apos;m Here)
            </button>

            <button
              type="button"
              className="btn btn-sm"
              onClick={handleReleasePass}
            >
              Cancel / Clear Pass
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleCreatePass}
          className={compact ? "visit-stack-layout" : "visit-form-layout"}
        >
          <div
            className="panel"
            style={{ display: "flex", flexDirection: "column", gap: 18 }}
          >
            <div>
              <span className="option-label">1. Select Softwave Branch</span>
              <div className="visit-branch-grid">
                {(Object.keys(BRANCHES) as BranchId[]).map((id) => {
                  const b = BRANCHES[id]
                  return (
                    <button
                      key={id}
                      type="button"
                      className={`mode-preset-card ${
                        branch === id ? "active" : ""
                      }`}
                      onClick={() => handleBranchChange(id)}
                    >
                      <strong>{b.label}</strong>
                      <span>{b.address}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <span className="option-label">2. Visit Purpose</span>
              <div className="chip-row">
                {VISIT_PURPOSES.map((p) => (
                  <button
                    key={p}
                    type="button"
                    className={`chip ${purpose === p ? "active" : ""}`}
                    onClick={() => setPurpose(p)}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="option-label">
                3. Choose Date &amp; Time (Mon–Fri 8:30 AM–5:00 PM · Sat 8:30 AM–1:00 PM)
              </span>

              <div className="visit-calendar">
                <div className="visit-calendar-header">
                  <button
                    type="button"
                    className="btn btn-sm visit-cal-nav"
                    disabled={!canGoPrevMonth}
                    onClick={() => shiftMonth(-1)}
                    aria-label="Previous month"
                  >
                    &lsaquo;
                  </button>
                  <strong>
                    {calendarMonth.toLocaleDateString("en-LK", {
                      month: "long",
                      year: "numeric",
                    })}
                  </strong>
                  <button
                    type="button"
                    className="btn btn-sm visit-cal-nav"
                    onClick={() => shiftMonth(1)}
                    aria-label="Next month"
                  >
                    &rsaquo;
                  </button>
                </div>

                <div className="visit-calendar-weekdays">
                  {WEEKDAY_HEADERS.map((wd) => (
                    <span key={wd}>{wd}</span>
                  ))}
                </div>

                <div className="visit-calendar-grid">
                  {calendarCells.map((cell) =>
                    !cell.dayNum || !cell.iso ? (
                      <span key={cell.key} className="visit-cal-empty" />
                    ) : (
                      <button
                        key={cell.key}
                        type="button"
                        disabled={cell.disabled}
                        title={
                          cell.isSunday
                            ? "Showroom closed on Sundays"
                            : cell.disabled
                            ? "Past date"
                            : formatDateLabel(cell.iso)
                        }
                        className={`visit-cal-day ${
                          selectedDateIso === cell.iso ? "selected" : ""
                        } ${cell.isToday ? "today" : ""} ${
                          cell.isSunday ? "sunday" : ""
                        }`}
                        onClick={() => setSelectedDateIso(cell.iso!)}
                      >
                        {cell.dayNum}
                      </button>
                    )
                  )}
                </div>

                <div className="visit-calendar-footer">
                  <span>
                    Selected: <strong>{selectedDateLabel}</strong>
                  </span>
                  <span className="muted">Sundays closed</span>
                </div>
              </div>

              <div className="chip-row" style={{ marginTop: 12 }}>
                {availableTimeSlots.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    className={`chip ${timeSlot === slot ? "active" : ""}`}
                    onClick={() => setTimeSlot(slot)}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            <div className="track-mode-box" style={{ margin: 0 }}>
              <label className="track-mode-toggle">
                <input
                  type="checkbox"
                  checked={needsParking}
                  onChange={(e) => setNeedsParking(e.target.checked)}
                />
                <span>
                  <strong>Request Free Customer Car Parking Pass</strong>
                  <small className="muted" style={{ display: "block" }}>
                    Pick a parking bay below and activate it upon arrival at Havelock Road.
                  </small>
                </span>
              </label>

              {needsParking && (
                <div className="track-mode-options">
                  <span className="option-label" style={{ marginBottom: 8 }}>
                    Select Preferred Parking Bay ({branchInfo.label})
                  </span>
                  <div className="parking-bay-grid">
                    {branchInfo.bays.map((bay) => {
                      const selected = parkingBay === bay.id
                      return (
                        <button
                          key={bay.id}
                          type="button"
                          className={`parking-bay-card ${
                            selected ? "selected" : ""
                          }`}
                          onClick={() => setParkingBay(bay.id)}
                        >
                          <div className="parking-bay-code">{bay.id}</div>
                          <strong>{bay.name}</strong>
                          <span>{bay.tag}</span>
                        </button>
                      )
                    })}
                  </div>

                  <div className="visit-vehicle-row">
                    <div className="form-field" style={{ marginBottom: 0 }}>
                      <label>Vehicle Number Plate</label>
                      <input
                        type="text"
                        className="input"
                        placeholder="e.g. WP CAB-4582"
                        value={vehicleNumber}
                        onChange={(e) =>
                          setVehicleNumber(e.target.value.toUpperCase())
                        }
                      />
                    </div>
                    <div className="form-field" style={{ marginBottom: 0 }}>
                      <label>Vehicle Type</label>
                      <select
                        className="input"
                        value={vehicleType}
                        onChange={(e) =>
                          setVehicleType(e.target.value as VehicleType)
                        }
                      >
                        <option value="Car">Car</option>
                        <option value="SUV / Van">SUV / Van</option>
                        <option value="Bike / Three-Wheeler">
                          Bike / Three-Wheeler
                        </option>
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div
            className="panel"
            style={{ display: "flex", flexDirection: "column", gap: 14 }}
          >
            <h2 style={{ margin: 0, fontSize: 18 }}>Your Details</h2>

            <div className="form-field" style={{ marginBottom: 0 }}>
              <label>Your Name *</label>
              <input
                type="text"
                className="input"
                placeholder="e.g. Kasun Silva"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </div>

            <div className="form-field" style={{ marginBottom: 0 }}>
              <label>WhatsApp / Mobile Number (Optional)</label>
              <input
                type="text"
                className="input"
                placeholder="e.g. 94771234567"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
              />
            </div>

            <div className="form-field" style={{ marginBottom: 0 }}>
              <label>Notes / Order Reference (Optional)</label>
              <textarea
                className="input"
                rows={3}
                placeholder="e.g. Want to compare 350gsm Matte vs 400gsm Textured cards, or Order Ref SW-2026-..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            {formError && <div className="promo-error">{formError}</div>}

            <div className="notice" style={{ fontSize: 12, lineHeight: 1.5 }}>
              <strong>How arrival parking works:</strong>
              <br />
              Submitting saves your Digital Car Pass on this device and sends your request to Softwave on WhatsApp. When you arrive at Havelock Road, open <strong>Visit &amp; Park</strong> and tap <strong>I&apos;ve Arrived</strong> to activate your bay.
            </div>

            <button
              type="submit"
              className="btn btn-wa btn-block"
              style={{ padding: "13px 18px", fontSize: 15 }}
            >
              Confirm Visit &amp; Request Car Pass on WhatsApp
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
