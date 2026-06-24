from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


HOST = "192.168.0.38"
PORT = 8001
DIRECTORY = Path(__file__).parent


def main() -> None:
    handler = lambda *args, **kwargs: SimpleHTTPRequestHandler(
        *args, directory=str(DIRECTORY), **kwargs
    )
    server = ThreadingHTTPServer((HOST, PORT), handler)

    print(f"Serving {DIRECTORY} at http://{HOST}:{PORT}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping server.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()