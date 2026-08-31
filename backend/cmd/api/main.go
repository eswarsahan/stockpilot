// backend/cmd/api/main.go

package main

import (
	"context"
	"log"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"

	"stockpilot/backend/internal/config"
	"stockpilot/backend/internal/database"
	"stockpilot/backend/internal/handler"
	"stockpilot/backend/internal/middleware"
	"stockpilot/backend/internal/repository"
	"stockpilot/backend/internal/service"
)

func main() {
	cfg := config.Load()

	db, err := database.Connect(
		context.Background(),
		cfg.DatabaseURL,
	)
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()

	// Repositories
	userRepository := repository.NewUserRepository(db)
	productRepository := repository.NewProductRepository(db)
	inventoryRepository := repository.NewInventoryRepository(db)
	dashboardRepository := repository.NewDashboardRepository(db)

	// Services
	userService := service.NewUserService(userRepository)
	authService := service.NewAuthService(
		userRepository,
		cfg.JWTSecret,
	)
	productService := service.NewProductService(productRepository)
	inventoryService := service.NewInventoryService(db, inventoryRepository)
	dashboardService := service.NewDashboardService(dashboardRepository)

	// Handlers
	userHandler := handler.NewUserHandler(
		userService,
		authService,
	)
	productHandler := handler.NewProductHandler(productService)
	inventoryHandler := handler.NewInventoryHandler(inventoryService)
	dashboardHandler := handler.NewDashboardHandler(dashboardService)

	// Gin router
	router := gin.Default()

	router.Use(cors.New(cors.Config{
		AllowOrigins:     []string{"http://localhost:3000"},
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Accept", "Authorization"},
		AllowCredentials: true,
	}))

	// Health check
	router.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{
			"status": "ok",
		})
	})

	// Protected API routes
	api := router.Group("/api")
	api.Use(middleware.AuthMiddleware(cfg.JWTSecret))

	// Authentication
	router.POST("/api/auth/register", userHandler.Register)
	router.POST("/api/auth/login", userHandler.Login)

	// Products
	api.POST("/products", productHandler.Create)
	api.GET("/products", productHandler.GetAll)
	api.GET("/products/:id", productHandler.GetByID)
	api.PUT("/products/:id", productHandler.UpdateProduct)
	api.DELETE("/products/:id", productHandler.DeleteProduct)

	// Inventory
	api.POST("/products/:id/stock-in", inventoryHandler.StockIn)
	api.POST("/products/:id/stock-out", inventoryHandler.StockOut)

	// Transactions
	api.GET("/products/:id/transactions", inventoryHandler.GetTransactions)

	// Dashboard
	api.GET("/dashboard/stats", dashboardHandler.GetStats)

	log.Fatal(router.Run(":" + cfg.Port))
}
