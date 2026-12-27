package main

import (
	"os"
	"os/exec"
	"path/filepath"
	"syscall"
	"unsafe"
)

func launch(url string) error {
	for _, app := range []string{"Microsoft/Edge/Application/msedge.exe", "Google/Chrome/Application/chrome.exe"} {
		for _, env := range []string{"ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"} {
			dir := os.Getenv(env)
			if !filepath.IsAbs(dir) {
				continue
			}
			exe := filepath.Join(dir, app)
			if err := exec.Command(exe, "--app="+url, "--start-maximized").Start(); err == nil {
				return nil
			}
		}
	}
	return exec.Command("rundll32.exe", "url.dll,FileProtocolHandler", url).Start()
}

func main() {
	if err := run(launch); err != nil {
		msg, _ := syscall.UTF16PtrFromString("No se pudo abrir Sur 40. Verificá que tengas Edge o Chrome instalado.\n" + err.Error())
		title, _ := syscall.UTF16PtrFromString("Sur 40 · Tandil")
		syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW").Call(0, uintptr(unsafe.Pointer(msg)), uintptr(unsafe.Pointer(title)), 16)
	}
}
