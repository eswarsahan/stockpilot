// backend/internal/handler/inventory.go

package handler

import (
	"net/http"
	"strconv"

	"stockpilot/backend/internal/service"

	"github.com/gin-gonic/gin"
)

type InventoryHandler struct {
	service *service.InventoryService
}

func NewInventoryHandler(service *service.InventoryService) *InventoryHandler {
	return &InventoryHandler{
		service: service,
	}
}

type stockRequest struct {
	Quantity int    `json:"quantity"`
	Reason   string `json:"reason"`
}

func (h *InventoryHandler) StockIn(c *gin.Context) {
	productID, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "invalid product id",
		})
		return
	}

	var req stockRequest

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "invalid request body",
		})
		return
	}

	transaction, err := h.service.StockIn(
		c.Request.Context(),
		productID,
		req.Quantity,
		req.Reason,
	)

	if err != nil {
		writeServiceError(c, err)
		return
	}

	c.JSON(http.StatusOK, transaction)
}

func (h *InventoryHandler) StockOut(c *gin.Context) {
	productID, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "invalid product id",
		})
		return
	}

	var req stockRequest

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "invalid request body",
		})
		return
	}

	transaction, err := h.service.StockOut(
		c.Request.Context(),
		productID,
		req.Quantity,
		req.Reason,
	)

	if err != nil {
		writeServiceError(c, err)
		return
	}

	c.JSON(http.StatusOK, transaction)
}

func (h *InventoryHandler) GetTransactions(c *gin.Context) {
	productID, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"error": "invalid product id",
		})
		return
	}

	transactions, err := h.service.GetTransactions(
		c.Request.Context(),
		productID,
	)
	if err != nil {
		writeServiceError(c, err)
		return
	}

	c.JSON(http.StatusOK, transactions)
}
