"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const http_1 = require("@medusajs/framework/http");
const trustCloudFrontHttps = (req, _res, next) => {
    const expectedOriginSecret = process.env.CLOUDFRONT_ORIGIN_SECRET;
    if (expectedOriginSecret &&
        req.get("x-softwave-origin-verify") === expectedOriginSecret) {
        // CloudFront terminates HTTPS and connects to this origin over HTTP.
        // Mark only CloudFront-authenticated requests as HTTPS so Medusa can issue
        // its production Secure session cookie.
        Object.defineProperty(req, "protocol", {
            configurable: true,
            get: () => "https",
        });
        req.headers["x-forwarded-proto"] = "https";
    }
    next();
};
exports.default = (0, http_1.defineMiddlewares)({
    routes: [
        { matcher: "/auth/*", middlewares: [trustCloudFrontHttps] },
        { matcher: "/admin/*", middlewares: [trustCloudFrontHttps] },
    ],
});
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoibWlkZGxld2FyZXMuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi9zcmMvYXBpL21pZGRsZXdhcmVzLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7O0FBQUEsbURBS2lDO0FBRWpDLE1BQU0sb0JBQW9CLEdBQUcsQ0FDM0IsR0FBa0IsRUFDbEIsSUFBb0IsRUFDcEIsSUFBd0IsRUFDeEIsRUFBRTtJQUNGLE1BQU0sb0JBQW9CLEdBQUcsT0FBTyxDQUFDLEdBQUcsQ0FBQyx3QkFBd0IsQ0FBQTtJQUVqRSxJQUNFLG9CQUFvQjtRQUNwQixHQUFHLENBQUMsR0FBRyxDQUFDLDBCQUEwQixDQUFDLEtBQUssb0JBQW9CLEVBQzVELENBQUM7UUFDRCxxRUFBcUU7UUFDckUsMkVBQTJFO1FBQzNFLHdDQUF3QztRQUN4QyxNQUFNLENBQUMsY0FBYyxDQUFDLEdBQUcsRUFBRSxVQUFVLEVBQUU7WUFDckMsWUFBWSxFQUFFLElBQUk7WUFDbEIsR0FBRyxFQUFFLEdBQUcsRUFBRSxDQUFDLE9BQU87U0FDbkIsQ0FBQyxDQUFBO1FBQ0YsR0FBRyxDQUFDLE9BQU8sQ0FBQyxtQkFBbUIsQ0FBQyxHQUFHLE9BQU8sQ0FBQTtJQUM1QyxDQUFDO0lBRUQsSUFBSSxFQUFFLENBQUE7QUFDUixDQUFDLENBQUE7QUFFRCxrQkFBZSxJQUFBLHdCQUFpQixFQUFDO0lBQy9CLE1BQU0sRUFBRTtRQUNOLEVBQUUsT0FBTyxFQUFFLFNBQVMsRUFBRSxXQUFXLEVBQUUsQ0FBQyxvQkFBb0IsQ0FBQyxFQUFFO1FBQzNELEVBQUUsT0FBTyxFQUFFLFVBQVUsRUFBRSxXQUFXLEVBQUUsQ0FBQyxvQkFBb0IsQ0FBQyxFQUFFO0tBQzdEO0NBQ0YsQ0FBQyxDQUFBIn0=