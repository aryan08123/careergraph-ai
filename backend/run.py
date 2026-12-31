import os

from app import create_app

app = create_app()

if __name__ == "__main__":
    # Debug mode is for your own computer only. Set FLASK_DEBUG=1 in your .env to turn it on.
    app.run(port=5000, debug=os.getenv("FLASK_DEBUG") == "1")

    