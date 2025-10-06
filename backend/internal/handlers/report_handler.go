// backend/internal/handlers/report_handler.go

package handlers

import (
	"net/http"
	"whistleblowing/internal/service"

	"github.com/gin-gonic/gin"
)

type ReportHandler struct {
	ReportService *service.ReportService
}

func NewReportHandler(s *service.ReportService) *ReportHandler {
	return &ReportHandler{ReportService: s}
}

func (h *ReportHandler) SubmitReport(c *gin.Context) {
	var req struct { // Simple request struct for submission
		Category  string `json:"category" binding:"required"`
		Narrative string `json:"narrative" binding:"required"`
		// ... other fields
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid input format"})
		return
	}

	// Call service layer for core business logic (encryption, db storage)
	caseID, token, err := h.ReportService.ProcessNewReport(req.Category, req.Narrative)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to submit report"})
		return
	}

	// Success response for the reporter
	c.JSON(http.StatusOK, gin.H{
		"message":    "Report submitted successfully",
		"case_id":    caseID,
		"auth_token": token, // Secure token for check-back portal
	})
}
