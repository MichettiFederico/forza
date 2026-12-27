// Sur 40 serves only the embedded resources, on a random loopback port.
package main

import (
	"archive/zip"
	"bytes"
	"crypto/rand"
	_ "embed"
	"fmt"
	"io"
	"net"
	"net/http"
	"path"
	"strings"
	"time"
)

//go:embed game.zip
var game []byte

func run(launch func(string) error) error {
	z, err := zip.NewReader(bytes.NewReader(game), int64(len(game)))
	if err != nil {
		return err
	}
	listener, err := net.Listen("tcp4", "127.0.0.1:0")
	if err != nil {
		return err
	}
	defer listener.Close()
	host := listener.Addr().String()
	prefix := "/" + rand.Text() + "/"
	url := "http://" + host + prefix
	pulse := make(chan time.Duration, 8)
	handler := func(w http.ResponseWriter, r *http.Request) {
		if r.Host != host || !strings.HasPrefix(r.URL.Path, prefix) {
			http.NotFound(w, r)
			return
		}
		name := strings.TrimPrefix(r.URL.Path, prefix)
		if name == "" {
			name = "index.html"
		}
		if name == "alive" || name == "closed" {
			duration := 3 * time.Minute
			if name == "closed" {
				duration = 8 * time.Second
			}
			select {
			case pulse <- duration:
			default:
			}
			w.WriteHeader(http.StatusNoContent)
			return
		}
		if r.Method != "GET" && r.Method != "HEAD" {
			w.WriteHeader(http.StatusMethodNotAllowed)
			return
		}
		file, err := z.Open(name)
		if err != nil {
			http.NotFound(w, r)
			return
		}
		defer file.Close()
		types := map[string]string{".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".webp": "image/webp", ".png": "image/png"}
		mime := types[path.Ext(name)]
		if mime == "" {
			mime = "text/plain; charset=utf-8"
		}
		w.Header().Set("Content-Type", mime)
		w.Header().Set("Referrer-Policy", "no-referrer")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		io.Copy(w, file)
	}
	server := http.Server{Handler: http.HandlerFunc(handler), ReadHeaderTimeout: 10 * time.Second}
	defer server.Close()
	done := make(chan error, 1)
	go func() { done <- server.Serve(listener) }()
	if err := launch(url); err != nil {
		return fmt.Errorf("inicio: %w", err)
	}
	timer := time.NewTimer(3 * time.Minute)
	defer timer.Stop()
	for {
		select {
		case d := <-pulse:
			timer.Reset(d)
		case <-timer.C:
			return nil
		case err := <-done:
			return err
		}
	}
}
