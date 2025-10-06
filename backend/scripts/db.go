package main

import (
	"database/sql"
	"fmt"
	"os"

	_ "github.com/go-sql-driver/mysql" // MySQL driver
	"github.com/pressly/goose/v3"
)

// main is the entry point for Goose when executing migrations.
func main() {
	// Goose will call this function to get a DB connection
	// We read connection details from environment variables for security
	dbHost := os.Getenv("DB_HOST")
	dbPort := os.Getenv("DB_PORT")
	dbUser := os.Getenv("DB_USER")
	dbPass := os.Getenv("DB_PASS")
	dbName := os.Getenv("DB_NAME")

	dsn := fmt.Sprintf("%s:%s@tcp(%s:%s)/%s?parseTime=true", dbUser, dbPass, dbHost, dbPort, dbName)

	db, err := sql.Open("mysql", dsn)
	if err != nil {
		panic(err)
	}
	defer db.Close()

	// This is the function Goose expects
	goose.SetDialect("mysql")
	if err := goose.Up(db, "migrations"); err != nil {
		panic(err)
	}
}

// NOTE: Although Goose has a command-line interface, providing this Go file
// allows you to define the connection logic more securely using environment variables.
