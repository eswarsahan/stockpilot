// backend/internal/service/product.go

package service

import (
	"context"
	"fmt"
	"strings"

	"stockpilot/backend/internal/model"
	"stockpilot/backend/internal/repository"
)

type ProductService struct {
	repository *repository.ProductRepository
}

func NewProductService(repository *repository.ProductRepository) *ProductService {
	return &ProductService{
		repository: repository,
	}
}

func (s *ProductService) CreateProduct(
	ctx context.Context,
	product *model.Product,
) error {
	product.Name = strings.TrimSpace(product.Name)

	if product.Name == "" {
		return fmt.Errorf("%w: product name is required", ErrInvalidInput)
	}

	if product.Price < 0 {
		return fmt.Errorf("%w: product price cannot be negative", ErrInvalidInput)
	}

	if product.Stock < 0 {
		return fmt.Errorf("%w: product stock cannot be negative", ErrInvalidInput)
	}

	if product.LowStockThreshold < 0 {
		return fmt.Errorf(
			"%w: low stock threshold cannot be negative",
			ErrInvalidInput,
		)
	}

	if err := s.repository.Create(ctx, product); err != nil {
		return fmt.Errorf("creating product: %w", err)
	}

	return nil
}

func (s *ProductService) GetProduct(
	ctx context.Context,
	id int64,
) (*model.Product, error) {
	if id <= 0 {
		return nil, fmt.Errorf("%w: invalid product id", ErrInvalidInput)
	}

	product, err := s.repository.GetByID(ctx, id)
	if err != nil {
		return nil, fmt.Errorf("getting product: %w", err)
	}

	if product == nil {
		return nil, fmt.Errorf("%w: product not found", ErrNotFound)
	}

	return product, nil
}

func (s *ProductService) GetProducts(
	ctx context.Context,
) ([]model.Product, error) {
	products, err := s.repository.GetAll(ctx)
	if err != nil {
		return nil, fmt.Errorf("getting products: %w", err)
	}

	return products, nil
}

func (s *ProductService) UpdateProduct(
	ctx context.Context,
	product *model.Product,
) error {
	if product.ID <= 0 {
		return fmt.Errorf("%w: invalid product id", ErrInvalidInput)
	}

	product.Name = strings.TrimSpace(product.Name)

	if product.Name == "" {
		return fmt.Errorf("%w: product name is required", ErrInvalidInput)
	}

	if product.Price < 0 {
		return fmt.Errorf("%w: product price cannot be negative", ErrInvalidInput)
	}

	if product.Stock < 0 {
		return fmt.Errorf("%w: product stock cannot be negative", ErrInvalidInput)
	}

	if product.LowStockThreshold < 0 {
		return fmt.Errorf("%w: low stock threshold cannot be negative", ErrInvalidInput)
	}

	existing, err := s.repository.GetByID(ctx, product.ID)
	if err != nil {
		return fmt.Errorf("checking product: %w", err)
	}

	if existing == nil {
		return fmt.Errorf("%w: product not found", ErrNotFound)
	}

	if err := s.repository.Update(ctx, product); err != nil {
		return fmt.Errorf("updating product: %w", err)
	}

	return nil
}

func (s *ProductService) DeleteProduct(
	ctx context.Context,
	id int64,
) error {
	if id <= 0 {
		return fmt.Errorf("%w: invalid product id", ErrInvalidInput)
	}

	existing, err := s.repository.GetByID(ctx, id)
	if err != nil {
		return fmt.Errorf("checking product: %w", err)
	}

	if existing == nil {
		return fmt.Errorf("%w: product not found", ErrNotFound)
	}

	if err := s.repository.Delete(ctx, id); err != nil {
		return fmt.Errorf("deleting product: %w", err)
	}

	return nil
}
