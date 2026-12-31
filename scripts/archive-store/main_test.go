package main

import (
	"encoding/json"
	"fmt"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestDownload(t *testing.T) {
	t.Setenv("GODEBUG", "httpservecontentmaxranges=8")
	root := t.TempDir()
	must := func(e error) {
		if e != nil {
			t.Fatal(e)
		}
	}
	name := "LanGYou-Archive-68-full-aabbcc123456.zip"
	doc := manifest{Version: 1, Mtime: 1700000000, SHA: "aabbcc123456" + strings.Repeat("0", 52)}
	for i, chunk := range []string{"abc", "123456", "XYZ"} {
		id := fmt.Sprintf("%064x", i)
		dir := filepath.Join(root, "objects", id[:2])
		must(os.MkdirAll(dir, 0755))
		must(os.WriteFile(filepath.Join(dir, id), []byte(chunk), 0644))
		doc.Parts = append(doc.Parts, part{SHA: id, Size: int64(len(chunk))})
		doc.Size += int64(len(chunk))
	}
	raw, e := json.Marshal(doc)
	must(e)
	must(os.MkdirAll(filepath.Join(root, "manifests"), 0755))
	must(os.WriteFile(filepath.Join(root, "manifests", name+".json"), raw, 0644))
	h := handler(root)
	for _, c := range []struct {
		method, rng, etag string
		code              int
		body              string
	}{
		{"GET", "", "", 200, "abc123456XYZ"}, {"HEAD", "", "", 200, ""},
		{"GET", "bytes=2-9", "", 206, "c123456X"}, {"GET", "bytes=-3", "", 206, "XYZ"},
		{"GET", "bytes=12-", "", 416, ""}, {"GET", "", "\"6553f100-c\"", 304, ""},
		{"POST", "", "", 405, ""}, {"GET", "bytes=0-0,8-9", "", 206, ""},
	} {
		req := httptest.NewRequest(c.method, "/downloads/"+name, nil)
		req.Header.Set("Range", c.rng)
		req.Header.Set("If-None-Match", c.etag)
		w := httptest.NewRecorder()
		h(w, req)
		if w.Code != c.code || (c.body != "" && w.Body.String() != c.body) || (c.method == "HEAD" && (w.Body.Len() != 0 || w.Header().Get("Content-Length") != "12")) {
			t.Fatalf("%+v: %d %q", c, w.Code, w.Body.String())
		}
	}
	for _, path := range []string{"/downloads/../objects/key", "/downloads/other.zip", "/downloads/LanGYou-Archive-63-full-abcdef123456.zip"} {
		w := httptest.NewRecorder()
		h(w, httptest.NewRequest("GET", path, nil))
		if w.Code != 404 {
			t.Fatal(path)
		}
	}
}
