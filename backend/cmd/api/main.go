// backend/cmd/api/main.go

package main

import (
	"fmt"
	"net/http"
	"whistleblowing/internal/handlers"
	"whistleblowing/internal/repository" // Assuming DB connection is here
	"whistleblowing/internal/service"
    // ... other imports

	"github.com/gin-gonic/gin"
    // ...
)

func main() {
    // 1. Initialize Gin in Release Mode for production
    gin.SetMode(gin.ReleaseMode)
	router := gin.Default() 

    // 2. Initialize Dependencies (DB, Services, Handlers)
    db := repository.ConnectToMySQL() 
    
    // Services (Business Logic)
    securityService := service.NewSecurityService(...) 
    reportService := service.NewReportService(db, securityService)
    
    // Handlers (API Endpoints)
    reportHandler := handlers.NewReportHandler(reportService)
    cmsHandler := handlers.NewCMSHandler(...) 

    // 3. Define Middleware for Security
    // Add middleware for CORS, rate limiting, and logging (ensuring IP stripping here!)
    router.Use(securityService.IPStrippingMiddleware(), gin.Logger()) 

    // 4. Define Routes
    v1 := router.Group("/api/v1")
    {
        // Public (Reporter Portal) Routes
        reporterGroup := v1.Group("/report")
        {
            reporterGroup.POST("/submit", reportHandler.SubmitReport)
            reporterGroup.POST("/follow-up", reportHandler.GetReportStatus)
        }

        // Private (CMS) Routes - Requires Authentication Middleware
        cmsGroup := v1.Group("/cms")
        cmsGroup.Use(securityService.AuthRequiredMiddleware()) 
        {
            cmsGroup.GET("/cases", cmsHandler.ListCases)
            cmsGroup.GET("/case/:id", cmsHandler.GetCaseDetails)
            cmsGroup.POST("/case/:id/update", cmsHandler.UpdateCaseStatus)
            // ... and other internal routes
        }
    }

    // 5. Start Server
    router.Run(":8080")
}