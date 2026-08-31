// backend/internal/service/inventory.go

package service

import (
	"context"
	"database/sql"
	"fmt"
	"strings"

	"stockpilot/backend/internal/model"
	"stockpilot/backend/internal/repository"
)

type InventoryService struct {
	db         *sql.DB
	repository *repository.InventoryRepository
}

func NewInventoryService(db *sql.DB, repository *repository.InventoryRepository) *InventoryService {
	return &InventoryService{
		db:         db,
		repository: repository,
	}
}

func (s *InventoryService) StockIn(
	ctx context.Context,
	productID int64,
	quantity int,
	reason string,
) (*model.InventoryTransaction, error) {

	if productID <= 0 {
		return nil, fmt.Errorf("%w: invalid product id", ErrInvalidInput)
	}

	if quantity <= 0 {
		return nil, fmt.Errorf("%w: quantity must be greater than zero", ErrInvalidInput)
	}

	reason = strings.TrimSpace(reason)

	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, fmt.Errorf("starting stock in transaction: %w", err)
	}
	defer tx.Rollback()

	// Lock the product row while updating stock.
	var currentStock int

	err = tx.QueryRowContext(
		ctx,
		`
		SELECT stock
		FROM products
		WHERE id = $1
		FOR UPDATE
		`,
		productID,
	).Scan(&currentStock)

	if err != nil {
		if err == sql.ErrNoRows {
			return nil, fmt.Errorf("%w: product not found", ErrNotFound)
		}

		return nil, fmt.Errorf("getting product stock: %w", err)
	}

	newStock := currentStock + quantity

	_, err = tx.ExecContext(
		ctx,
		`
		UPDATE products
		SET stock = $1,
		    updated_at = NOW()
		WHERE id = $2
		`,
		newStock,
		productID,
	)

	if err != nil {
		return nil, fmt.Errorf("updating product stock: %w", err)
	}

	transaction := &model.InventoryTransaction{
		ProductID: productID,
		Type:      "IN",
		Quantity:  quantity,
		Reason:    reason,
	}

	err = tx.QueryRowContext(
		ctx,
		`
		INSERT INTO inventory_transactions (
			product_id,
			type,
			quantity,
			reason
		)
		VALUES ($1, $2, $3, $4)
		RETURNING id, created_at
		`,
		transaction.ProductID,
		transaction.Type,
		transaction.Quantity,
		transaction.Reason,
	).Scan(
		&transaction.ID,
		&transaction.CreatedAt,
	)

	if err != nil {
		return nil, fmt.Errorf("creating inventory transaction: %w", err)
	}

	if err := tx.Commit(); err != nil {
		return nil, fmt.Errorf("committing stock in transaction: %w", err)
	}

	return transaction, nil
}

func (s *InventoryService) StockOut(
	ctx context.Context,
	productID int64,
	quantity int,
	reason string,
) (*model.InventoryTransaction, error) {

	if productID <= 0 {
		return nil, fmt.Errorf("%w: invalid product id", ErrInvalidInput)
	}

	if quantity <= 0 {
		return nil, fmt.Errorf("%w: quantity must be greater than zero", ErrInvalidInput)
	}

	reason = strings.TrimSpace(reason)

	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, fmt.Errorf("starting stock out transaction: %w", err)
	}
	defer tx.Rollback()

	// Lock the product row while checking and updating stock.
	var currentStock int

	err = tx.QueryRowContext(
		ctx,
		`
		SELECT stock
		FROM products
		WHERE id = $1
		FOR UPDATE
		`,
		productID,
	).Scan(&currentStock)

	if err != nil {
		if err == sql.ErrNoRows {
			return nil, fmt.Errorf("%w: product not found", ErrNotFound)
		}

		return nil, fmt.Errorf("getting product stock: %w", err)
	}

	if currentStock < quantity {
		return nil, fmt.Errorf(
			"%w: available stock is %d, requested %d",
			ErrInsufficientStock,
			currentStock,
			quantity,
		)
	}

	newStock := currentStock - quantity

	_, err = tx.ExecContext(
		ctx,
		`
		UPDATE products
		SET stock = $1,
		    updated_at = NOW()
		WHERE id = $2
		`,
		newStock,
		productID,
	)

	if err != nil {
		return nil, fmt.Errorf("updating product stock: %w", err)
	}

	transaction := &model.InventoryTransaction{
		ProductID: productID,
		Type:      "OUT",
		Quantity:  quantity,
		Reason:    reason,
	}

	err = tx.QueryRowContext(
		ctx,
		`
		INSERT INTO inventory_transactions (
			product_id,
			type,
			quantity,
			reason
		)
		VALUES ($1, $2, $3, $4)
		RETURNING id, created_at
		`,
		transaction.ProductID,
		transaction.Type,
		transaction.Quantity,
		transaction.Reason,
	).Scan(
		&transaction.ID,
		&transaction.CreatedAt,
	)

	if err != nil {
		return nil, fmt.Errorf("creating inventory transaction: %w", err)
	}

	if err := tx.Commit(); err != nil {
		return nil, fmt.Errorf("committing stock out transaction: %w", err)
	}

	return transaction, nil
}

func (s *InventoryService) GetTransactions(
	ctx context.Context,
	productID int64,
) ([]model.InventoryTransaction, error) {

	if productID <= 0 {
		return nil, fmt.Errorf("%w: invalid product id", ErrInvalidInput)
	}

	transactions, err := s.repository.GetByProductID(ctx, productID)
	if err != nil {
		return nil, fmt.Errorf("getting inventory transactions: %w", err)
	}

	return transactions, nil
}
