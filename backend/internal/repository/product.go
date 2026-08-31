// backend/internal/repository/product.go

package repository

import (
	"context"
	"database/sql"
	"fmt"

	"stockpilot/backend/internal/model"
)

type ProductRepository struct {
	db *sql.DB
}

func NewProductRepository(db *sql.DB) *ProductRepository {
	return &ProductRepository{
		db: db,
	}
}

func (r *ProductRepository) Create(
	ctx context.Context,
	product *model.Product,
) error {
	query := `
		INSERT INTO products (
			name,
			price,
			stock,
			low_stock_threshold
		)
		VALUES ($1, $2, $3, $4)
		RETURNING id, created_at, updated_at
	`

	err := r.db.QueryRowContext(
		ctx,
		query,
		product.Name,
		product.Price,
		product.Stock,
		product.LowStockThreshold,
	).Scan(
		&product.ID,
		&product.CreatedAt,
		&product.UpdatedAt,
	)

	if err != nil {
		return fmt.Errorf("creating product: %w", err)
	}

	return nil
}

func (r *ProductRepository) GetByID(
	ctx context.Context,
	id int64,
) (*model.Product, error) {
	query := `
		SELECT
			id,
			name,
			price,
			stock,
			low_stock_threshold,
			created_at,
			updated_at
		FROM products
		WHERE id = $1
	`

	product := &model.Product{}

	err := r.db.QueryRowContext(
		ctx,
		query,
		id,
	).Scan(
		&product.ID,
		&product.Name,
		&product.Price,
		&product.Stock,
		&product.LowStockThreshold,
		&product.CreatedAt,
		&product.UpdatedAt,
	)

	if err != nil {
		if err == sql.ErrNoRows {
			return nil, nil
		}

		return nil, fmt.Errorf("getting product: %w", err)
	}

	return product, nil
}

func (r *ProductRepository) GetAll(
	ctx context.Context,
) ([]model.Product, error) {
	query := `
		SELECT
			id,
			name,
			price,
			stock,
			low_stock_threshold,
			created_at,
			updated_at
		FROM products
		ORDER BY id
	`

	rows, err := r.db.QueryContext(ctx, query)
	if err != nil {
		return nil, fmt.Errorf("getting products: %w", err)
	}
	defer rows.Close()

	products := make([]model.Product, 0)

	for rows.Next() {
		var product model.Product

		if err := rows.Scan(
			&product.ID,
			&product.Name,
			&product.Price,
			&product.Stock,
			&product.LowStockThreshold,
			&product.CreatedAt,
			&product.UpdatedAt,
		); err != nil {
			return nil, fmt.Errorf("scanning product: %w", err)
		}

		products = append(products, product)
	}

	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("reading products: %w", err)
	}

	return products, nil
}

func (r *ProductRepository) Update(
	ctx context.Context,
	product *model.Product,
) error {
	query := `
		UPDATE products
		SET
			name = $1,
			price = $2,
			stock = $3,
			low_stock_threshold = $4,
			updated_at = NOW()
		WHERE id = $5
		RETURNING updated_at
	`

	err := r.db.QueryRowContext(
		ctx,
		query,
		product.Name,
		product.Price,
		product.Stock,
		product.LowStockThreshold,
		product.ID,
	).Scan(
		&product.UpdatedAt,
	)

	if err != nil {
		if err == sql.ErrNoRows {
			return nil
		}

		return fmt.Errorf("updating product: %w", err)
	}

	return nil
}

func (r *ProductRepository) Delete(
	ctx context.Context,
	id int64,
) error {
	query := `
		DELETE FROM products
		WHERE id = $1
	`

	result, err := r.db.ExecContext(ctx, query, id)
	if err != nil {
		return fmt.Errorf("deleting product: %w", err)
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return fmt.Errorf("checking deleted product: %w", err)
	}

	if rowsAffected == 0 {
		return sql.ErrNoRows
	}

	return nil
}
