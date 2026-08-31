// backend/internal/service/dashboard.go

package service

import (
	"context"
	"fmt"

	"stockpilot/backend/internal/model"
	"stockpilot/backend/internal/repository"
)

type DashboardService struct {
	repository *repository.DashboardRepository
}

func NewDashboardService(
	repository *repository.DashboardRepository,
) *DashboardService {
	return &DashboardService{
		repository: repository,
	}
}

func (s *DashboardService) GetStats(
	ctx context.Context,
) (*model.DashboardStats, error) {

	stats, err := s.repository.GetStats(ctx)
	if err != nil {
		return nil, fmt.Errorf("getting dashboard stats: %w", err)
	}

	return stats, nil
}
