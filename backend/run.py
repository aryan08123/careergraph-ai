from app import create_app

app = create_app()

if __name__ == "__main__":
    app.run(port=5000, debug=True)  # debug is for your computer only

    