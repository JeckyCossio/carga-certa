#!/usr/bin/env python3
"""Serve a CA em HTTP :8000 e o app em HTTPS :8443."""
import http.server
import os
import ssl
import sys
import threading

raiz = os.path.join(os.path.dirname(os.path.abspath(__file__)), "app")
os.chdir(raiz)

def http():
    http.server.ThreadingHTTPServer(("0.0.0.0", 8000), http.server.SimpleHTTPRequestHandler).serve_forever()

threading.Thread(target=http, daemon=True).start()
https = http.server.ThreadingHTTPServer(("0.0.0.0", 8443), http.server.SimpleHTTPRequestHandler)
ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
ctx.load_cert_chain(os.path.join(os.path.dirname(raiz), ".cert", "cert.pem"), os.path.join(os.path.dirname(raiz), ".cert", "key.pem"))
https.socket = ctx.wrap_socket(https.socket, server_side=True)
print("servindo", sys.argv[1] if len(sys.argv) > 1 else "", flush=True)
https.serve_forever()
