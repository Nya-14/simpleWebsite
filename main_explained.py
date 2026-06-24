# Import the classes we need from Python's built-in http.server module.
# SimpleHTTPRequestHandler knows how to serve files from a folder.
# ThreadingHTTPServer runs the web server and can handle multiple requests at once.
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

# Import Path from pathlib.
# Path helps us work with file and folder paths in a clean, cross-platform way.
from pathlib import Path


# HOST is the address where the server will run.
# "127.0.0.1" means "this computer only", also called localhost.
# Other devices on the network will not be able to access this server.
HOST = "127.0.0.1"

# PORT is the communication number the server listens on.
# You will visit the server in a browser using this port number.
# Example: http://127.0.0.1:8000
PORT = 8000

# DIRECTORY is the folder that will be served by the web server.
# __file__ is the path to this Python file.
# Path(__file__).parent means "the folder this Python file is inside."
DIRECTORY = Path(__file__).parent


# Define the main function.
# This keeps the server setup organized and only runs it when we call main().
def main() -> None:
    # Create a request handler.
    #
    # SimpleHTTPRequestHandler normally serves files from the current working directory.
    # Here, we tell it exactly which directory to serve by passing:
    # directory=str(DIRECTORY)
    #
    # The lambda lets us customize SimpleHTTPRequestHandler while still giving it
    # the arguments that the server automatically provides.
    handler = lambda *args, **kwargs: SimpleHTTPRequestHandler(
        *args,
        directory=str(DIRECTORY),
        **kwargs
    )

    # Create the actual web server.
    #
    # ThreadingHTTPServer needs two things:
    # 1. The address and port where it should run: (HOST, PORT)
    # 2. The handler that decides how to respond to requests
    #
    # Because this is a ThreadingHTTPServer, it can handle more than one request
    # at the same time using threads.
    server = ThreadingHTTPServer((HOST, PORT), handler)

    # Print a message so the user knows the server started successfully.
    # This also shows the folder being served and the URL to open in a browser.
    print(f"Serving {DIRECTORY} at http://{HOST}:{PORT}")

    try:
        # Start the server and keep it running forever.
        # The program will stay here until it is stopped manually,
        # usually by pressing Ctrl+C in the terminal.
        server.serve_forever()

    except KeyboardInterrupt:
        # This block runs if the user presses Ctrl+C.
        # KeyboardInterrupt is Python's way of saying,
        # "The user asked the program to stop."
        print("\nStopping server.")

    finally:
        # This block runs no matter what:
        # - if the server stops normally
        # - if Ctrl+C is pressed
        # - if an error happens
        #
        # server_close() frees the network port and cleans up the server.
        server.server_close()


# This checks whether the file is being run directly.
#
# If this file is run with:
# python server.py
# then __name__ will be "__main__", so main() will run.
#
# If this file is imported into another Python file,
# main() will not run automatically.
if __name__ == "__main__":
    main()