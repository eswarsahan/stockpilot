// backend/internal/model/product.go

package model

import "time"

type Product struct {
	ID                int64     `json:"id"`
	Name              string    `json:"name"`
	Price             float64   `json:"price"`
	Stock             int       `json:"stock"`
	LowStockThreshold int       `json:"low_stock_threshold"`
	CreatedAt         time.Time `json:"created_at"`
	UpdatedAt         time.Time `json:"updated_at"`
}
