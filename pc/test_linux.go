// Local QA harness for the very same embedded archive and HTTP handler.
package main

import "fmt"

func main() {
	if err := run(func(url string) error { fmt.Println(url); return nil }); err != nil {
		panic(err)
	}
}
