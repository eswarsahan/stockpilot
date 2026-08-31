// backend/internal/handler/dashboard.go

package handler

import (
	"net/http"

	"stockpilot/backend/internal/service"

	"github.com/gin-gonic/gin"
)

type DashboardHandler struct {
	service *service.DashboardService
}

func NewDashboardHandler(
	service *service.DashboardService,
) *DashboardHandler {
	return &DashboardHandler{
		service: service,
	}
}

func (h *DashboardHandler) GetStats(c *gin.Context) {

	stats, err := h.service.GetStats(
		c.Request.Context(),
	)
	if err != nil {
		writeServiceError(c, err)
		return
	}

	c.JSON(http.StatusOK, stats)
}
