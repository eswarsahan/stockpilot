// backend/internal/repository/dashboard.go

package repository

import (
	"context"
	"database/sql"
	"fmt"

	"stockpilot/backend/internal/model"
)

type DashboardRepository struct {
	db *sql.DB
}

func NewDashboardRepository(db *sql.DB) *DashboardRepository {
	return &DashboardRepository{
		db: db,
	}
}

func (r *DashboardRepository) GetStats(
	ctx context.Context,
) (*model.DashboardStats, error) {

	query := `
		SELECT
			COUNT(*) AS total_products,
			COALESCE(SUM(stock), 0) AS total_stock,
			COUNT(*) FILTER (
				WHERE stock > 0
				AND stock <= low_stock_threshold
			) AS low_stock_products,
			COUNT(*) FILTER (
				WHERE stock = 0
			) AS out_of_stock_products
		FROM products
	`

	stats := &model.DashboardStats{}

	err := r.db.QueryRowContext(ctx, query).Scan(
		&stats.TotalProducts,
		&stats.TotalStock,
		&stats.LowStockProducts,
		&stats.OutOfStockProducts,
	)

	if err != nil {
		return nil, fmt.Errorf("getting dashboard stats: %w", err)
	}

	return stats, nil
}
