// backend/internal/handler/errors.go

package handler

import (
	"errors"
	"net/http"

	"stockpilot/backend/internal/service"

	"github.com/gin-gonic/gin"
)

func writeServiceError(c *gin.Context, err error) {
	status := http.StatusInternalServerError

	switch {
	case errors.Is(err, service.ErrInvalidInput):
		status = http.StatusBadRequest

	case errors.Is(err, service.ErrUnauthorized):
		status = http.StatusUnauthorized

	case errors.Is(err, service.ErrForbidden):
		status = http.StatusForbidden

	case errors.Is(err, service.ErrNotFound):
		status = http.StatusNotFound

	case errors.Is(err, service.ErrConflict):
		status = http.StatusConflict

	case errors.Is(err, service.ErrInsufficientStock):
		status = http.StatusConflict

	}

	c.JSON(status, gin.H{
		"error": err.Error(),
	})
}
