import { NextResponse } from "next/server"
import { mkdir, writeFile } from "node:fs/promises"
import path from "node:path"

export const runtime = "nodejs"

const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024 // 25 MB
const MAX_FILES_PER_REQUEST = 5
const ALLOWED_EXTENSIONS = new Set([
  ".pdf",
  ".ai",
  ".eps",
  ".psd",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".svg",
  ".zip",
  ".cdr",
])

function sanitizeFileName(raw: string): string {
  const base = path.basename(raw).replace(/[^a-zA-Z0-9._-]/g, "_")
  return base.slice(0, 80) || "artwork"
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData()
    const rawFiles = formData.getAll("files")
    const files = rawFiles.filter((f): f is File => f instanceof File)

    if (!files.length) {
      return NextResponse.json(
        { message: "Please select at least one file to upload." },
        { status: 400 }
      )
    }

    if (files.length > MAX_FILES_PER_REQUEST) {
      return NextResponse.json(
        { message: `You can upload up to ${MAX_FILES_PER_REQUEST} files at a time.` },
        { status: 400 }
      )
    }

    const uploadDir = path.join(process.cwd(), "public", "uploads", "artwork")
    await mkdir(uploadDir, { recursive: true })

    const uploaded: Array<{
      name: string
      url: string
      size: number
      type: string
    }> = []

    for (const file of files) {
      const ext = path.extname(file.name).toLowerCase()
      if (!ALLOWED_EXTENSIONS.has(ext)) {
        return NextResponse.json(
          {
            message: `Unsupported file type "${ext || file.name}". Allowed: PDF, AI, EPS, PSD, PNG, JPG, WEBP, SVG, CDR, ZIP.`,
          },
          { status: 400 }
        )
      }

      if (file.size > MAX_FILE_SIZE_BYTES) {
        return NextResponse.json(
          { message: `"${file.name}" exceeds the 25 MB file size limit.` },
          { status: 400 }
        )
      }

      const safeName = sanitizeFileName(file.name)
      const uniqueName = `${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)}-${safeName}`
      const destPath = path.join(uploadDir, uniqueName)
      const buffer = Buffer.from(await file.arrayBuffer())
      await writeFile(destPath, buffer)

      uploaded.push({
        name: file.name,
        url: `/uploads/artwork/${uniqueName}`,
        size: file.size,
        type: file.type || "application/octet-stream",
      })
    }

    return NextResponse.json({ files: uploaded })
  } catch (err) {
    console.error("Artwork upload failed:", err)
    return NextResponse.json(
      { message: "Failed to upload file(s). Please try again." },
      { status: 500 }
    )
  }
}
