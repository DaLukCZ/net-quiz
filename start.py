"""Spustí NetQuiz na http://localhost:8000/net-quiz/ a otevře ho v prohlížeči."""
import http.server
import os
import platform
import sys
import webbrowser

PORT = 8000
URL = f"http://localhost:{PORT}/net-quiz/"
ROOT = os.path.dirname(os.path.abspath(__file__))


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        # Prohlížeč se vždy zeptá na novou verzi, po aktualizaci tak není potřeba mazat cache.
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, *args):
        pass


class Server(http.server.ThreadingHTTPServer):
    # Na Windows by jinak šly na stejném portu spustit dva servery najednou.
    allow_reuse_address = os.name != "nt"


def create_server(port=PORT):
    # Jen pro tento počítač, složka projektu se nesdílí do sítě.
    return Server(("127.0.0.1", port), Handler)


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")  # starší konzole na Windows neumí emoji
    print("\n=== NetQuiz ===\n")
    print(f"✓ Python {sys.version.split()[0]} ({platform.system()})")

    try:
        server = create_server()
    except OSError as e:
        print(f"\n❌ Server nejde spustit: {e}")
        print(f"   Port {PORT} je nejspíš obsazený. Neběží už NetQuiz v jiném okně?")
        print(f"   Zkus otevřít {URL}")
        input("\nStiskni Enter pro zavření...")
        sys.exit(1)

    print(f"📍 Otevři v prohlížeči: {URL}")
    print("ℹ️  Zavřít server: Ctrl+C\n")
    webbrowser.open(URL)

    with server:
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("\nServer zastaven.")


if __name__ == "__main__":
    main()
