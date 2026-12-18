import {
  defineMiddlewares,
  type MedusaNextFunction,
  type MedusaRequest,
  type MedusaResponse,
} from "@medusajs/framework/http"

const trustCloudFrontHttps = (
  req: MedusaRequest,
  _res: MedusaResponse,
  next: MedusaNextFunction
) => {
  const expectedOriginSecret = process.env.CLOUDFRONT_ORIGIN_SECRET

  if (
    expectedOriginSecret &&
    req.get("x-softwave-origin-verify") === expectedOriginSecret
  ) {
    // CloudFront terminates HTTPS and connects to this origin over HTTP.
    // Mark only CloudFront-authenticated requests as HTTPS so Medusa can issue
    // its production Secure session cookie.
    Object.defineProperty(req, "protocol", {
      configurable: true,
      get: () => "https",
    })
    req.headers["x-forwarded-proto"] = "https"
  }

  next()
}

export default defineMiddlewares({
  routes: [
    { matcher: "/auth/*", middlewares: [trustCloudFrontHttps] },
    { matcher: "/admin/*", middlewares: [trustCloudFrontHttps] },
  ],
})
