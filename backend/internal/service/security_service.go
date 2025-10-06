// backend/internal/service/security_service.go

func (s *SecurityService) IPStrippingMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		// IMPORTANT: Ensure the reporter's IP is NOT logged or tracked
		// You may want to log the request without the IP or proxy it to remove metadata.

		// Example: Clear the client IP field in the Gin context to prevent logging it later
		c.Request.RemoteAddr = ""

		// Example: Clear or anonymize the X-Forwarded-For header if your proxy adds it
		c.Request.Header.Del("X-Forwarded-For")

		c.Next() // Continue to the next handler/middleware
	}
}