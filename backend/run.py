from pathlib import Path

from app import create_app


app = create_app()


if __name__ == "__main__":
    print(f"Starting Flask app from: {Path(__file__).resolve()}")
    print(f"Flask app import name: {app.import_name}")
    app.run(debug=True, use_reloader=False)
