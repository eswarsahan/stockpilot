// backend/internal/repository/inventory.go

package repository

import (
	"context"
	"database/sql"
	"fmt"

	"stockpilot/backend/internal/model"
)

type InventoryRepository struct {
	db *sql.DB
}

func NewInventoryRepository(db *sql.DB) *InventoryRepository {
	return &InventoryRepository{
		db: db,
	}
}

func (r *InventoryRepository) CreateTransaction(
	ctx context.Context,
	transaction *model.InventoryTransaction,
) error {
	query := `
		INSERT INTO inventory_transactions (
			product_id,
			type,
			quantity,
			reason
		)
		VALUES ($1, $2, $3, $4)
		RETURNING id, created_at
	`

	err := r.db.QueryRowContext(
		ctx,
		query,
		transaction.ProductID,
		transaction.Type,
		transaction.Quantity,
		transaction.Reason,
	).Scan(
		&transaction.ID,
		&transaction.CreatedAt,
	)

	if err != nil {
		return fmt.Errorf("creating inventory transaction: %w", err)
	}

	return nil
}

func (r *InventoryRepository) GetByProductID(
	ctx context.Context,
	productID int64,
) ([]model.InventoryTransaction, error) {
	query := `
		SELECT
			id,
			product_id,
			type,
			quantity,
			reason,
			created_at
		FROM inventory_transactions
		WHERE product_id = $1
		ORDER BY created_at DESC, id DESC
	`

	rows, err := r.db.QueryContext(ctx, query, productID)
	if err != nil {
		return nil, fmt.Errorf("getting inventory transactions: %w", err)
	}
	defer rows.Close()

	transactions := make([]model.InventoryTransaction, 0)

	for rows.Next() {
		var transaction model.InventoryTransaction

		if err := rows.Scan(
			&transaction.ID,
			&transaction.ProductID,
			&transaction.Type,
			&transaction.Quantity,
			&transaction.Reason,
			&transaction.CreatedAt,
		); err != nil {
			return nil, fmt.Errorf("scanning inventory transaction: %w", err)
		}

		transactions = append(transactions, transaction)
	}

	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("reading inventory transactions: %w", err)
	}

	return transactions, nil
}
