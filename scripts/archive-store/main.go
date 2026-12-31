// Read-only historical collection endpoint. The systemd socket is private to nginx.
package main

import (
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"time"
)

var download = regexp.MustCompile("^/downloads/(LanGYou-Archive-[0-9]+-full-([0-9a-f]{12})[.]zip)$")
var hash = regexp.MustCompile("^[a-f0-9]{64}$")

type part struct {
	SHA   string
	Size  int64
	start int64
}

type manifest struct {
	Version     int
	SHA         string
	Size, Mtime int64
	Parts       []part
}

// One file descriptor per transfer, including for seeks across object boundaries.
type stream struct {
	root    string
	parts   []part
	current *os.File
	index   int
}

func (s *stream) close() {
	if s.current != nil {
		s.current.Close()
		s.current = nil
	}
}

func (s *stream) ReadAt(b []byte, pos int64) (int, error) {
	n := 0
	for len(b) > 0 {
		i := sort.Search(len(s.parts), func(i int) bool { return s.parts[i].start+s.parts[i].Size > pos })
		if i == len(s.parts) {
			return n, io.EOF
		}
		p := s.parts[i]
		if s.current == nil || s.index != i {
			s.close()
			f, err := os.Open(filepath.Join(s.root, "objects", p.SHA[:2], p.SHA))
			if err != nil {
				return n, err
			}
			s.current = f
			s.index = i
		}
		offset := pos - p.start
		m, err := s.current.ReadAt(b[:min(int64(len(b)), p.Size-offset)], offset)
		n += m
		if err != nil {
			return n, err
		}
		pos += int64(m)
		b = b[m:]
	}
	return n, nil
}

func handler(root string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if r.Method != "GET" && r.Method != "HEAD" {
			w.Header().Set("Allow", "GET, HEAD")
			http.Error(w, "Method not allowed", 405)
			return
		}
		match := download.FindStringSubmatch(r.URL.Path)
		if match == nil {
			http.NotFound(w, r)
			return
		}
		data, err := os.ReadFile(filepath.Join(root, "manifests", match[1]+".json"))
		if os.IsNotExist(err) {
			http.NotFound(w, r)
			return
		}
		var doc manifest
		if err != nil || json.Unmarshal(data, &doc) != nil || doc.Version != 1 || doc.Size <= 0 || !hash.MatchString(doc.SHA) || !strings.HasPrefix(doc.SHA, match[2]) {
			http.Error(w, "Invalid collection", 503)
			return
		}
		var offset int64
		for i, p := range doc.Parts {
			if p.Size <= 0 || p.Size > doc.Size-offset || !hash.MatchString(p.SHA) {
				http.Error(w, "Invalid segment", 503)
				return
			}
			doc.Parts[i].start = offset
			offset += p.Size
		}
		if offset != doc.Size {
			http.Error(w, "Incomplete collection", 503)
			return
		}
		body := stream{root: root, parts: doc.Parts}
		defer body.close()
		w.Header().Set("Content-Type", "application/zip")
		w.Header().Set("ETag", fmt.Sprintf("\"%x-%x\"", doc.Mtime, doc.Size))
		http.ServeContent(w, r, match[1], time.Unix(doc.Mtime, 0), io.NewSectionReader(&body, 0, doc.Size))
	}
}

func main() {
	socket := os.NewFile(3, "systemd")
	ln, err := net.FileListener(socket)
	if err != nil {
		log.Fatal(err)
	}
	socket.Close()
	srv := &http.Server{Handler: handler("/var/lib/langyou-archive"), ReadHeaderTimeout: 10 * time.Second, IdleTimeout: 30 * time.Second, MaxHeaderBytes: 32768}
	log.Fatal(srv.Serve(ln))
}
