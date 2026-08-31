// backend/internal/model/dashboard.go

package model

type DashboardStats struct {
	TotalProducts      int `json:"total_products"`
	TotalStock         int `json:"total_stock"`
	LowStockProducts   int `json:"low_stock_products"`
	OutOfStockProducts int `json:"out_of_stock_products"`
}
