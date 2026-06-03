# Smart Expense Analyzer

Smart Expense Analyzer is a full-stack personal finance application for tracking expenses, uploading bank CSVs, visualizing spending patterns, predicting future expenses, and generating AI-style financial insights.

## Features

- Expense tracking system with create, list, delete, and export workflows
- CSV upload support for bank transactions
- Export expenses as CSV
- ML-based categorization using TF-IDF and Logistic Regression
- ML prediction for future expense estimates
- AI-powered insights with natural-language recommendations
- AI financial assistant chat for expense questions and saving suggestions
- Confidence-based recommendations and category prediction scores
- Budget goals and alert workflows
- Monthly PDF reports with category breakdowns and top expenses
- Dashboard with monthly charts, category charts, and spending prediction
- Dark Mode support
- Multi-user authentication and user-specific expense data

## Internship Features

- AI Chatbot powered by Groq API and Llama 3.1 for financial questions and saving guidance
- ML Prediction for forecasting likely future expenses from historical data
- Auto-Categorizer using TF-IDF and Logistic Regression for uploaded and entered transactions
- AI-Based Insights that summarize trends, category concentration, and savings opportunities
- Budget Goals & Alerts for tracking limits and warning users about overspending
- Monthly PDF Reports generated with ReportLab for downloadable expense summaries

## AI Capabilities

- NLP-based transaction categorization
- Personalized insights based on user spending behavior
- Chat assistant with intent detection, temporary memory, and follow-up context
- Confidence scoring for recommendations
- Trend analysis across monthly spending
- Saving suggestions based on top spending categories
- Recurring category behavior detection

## Tech Stack

### Frontend

- React
- Tailwind CSS
- Plotly / React Plotly
- Axios

### Backend

- Flask
- SQLite
- Flask-CORS
- Groq API
- ReportLab

### Machine Learning

- scikit-learn
- TF-IDF vectorization
- Logistic Regression
- Joblib
- Pandas

## Key Highlights

- Approximately 98% held-out classification accuracy on the included training dataset
- Real-time insights generation from user expense history
- User-specific data handling across expense, analytics, prediction, and export APIs
- Scalable layout with top navigation, sidebar navigation, and flexible content area
- Lightweight rule-based financial recommendations with confidence scores
- Downloadable CSV export for personal records and offline analysis

## Project Structure

```text
smart expence/
|-- backend/
|   |-- app/
|   |   |-- routes/
|   |   |-- services/
|   |   |-- db.py
|   |   `-- __init__.py
|   |-- ml/
|   |-- requirements.txt
|   |-- run.py
|   `-- seed_expenses.py
|-- database/
|   |-- expenses.db
|   `-- schema.sql
|-- frontend/
|   |-- public/
|   |-- src/
|   |-- package.json
|   `-- tailwind.config.js
`-- README.md
```

## How to Run

### Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
echo GROQ_API_KEY=your_key_here > .env
python -m flask --app run.py init-db
python run.py
```

Create `backend/.env` before starting the backend:

```text
GROQ_API_KEY=your_key_here
```

The Flask API runs at:

```text
http://127.0.0.1:5000
```

### Frontend

```bash
cd frontend
npm install
npm start
```

The React app runs at:

```text
http://localhost:3000
```

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/expenses` | Fetch the logged-in user's expenses |
| POST | `/api/expenses` | Add a new expense |
| DELETE | `/api/expenses/<id>` | Delete an expense |
| DELETE | `/api/expenses/clear` | Clear all expenses for the logged-in user |
| GET | `/api/expenses/export` | Download user expenses as CSV |
| POST | `/api/upload` | Upload bank transactions from CSV |
| GET | `/api/monthly` | Get monthly spending totals |
| GET | `/api/categories` | Get category-wise spending totals |
| GET | `/api/insights` | Generate AI-style insights and recommendations |
| GET | `/api/predict` | Predict future expense |
| GET | `/api/reports/monthly-pdf` | Download a monthly PDF expense report |
| POST | `/api/login` | Authenticate an existing user |
| POST | `/api/register` | Register a new user |
| POST | `/api/chat` | Ask the AI financial assistant about expenses |

### Chat API

`POST /api/chat`

Request:

```json
{
  "message": "Where am I spending most?",
  "user_id": 1
}
```

Response:

```json
{
  "reply": "Based on your recent expenses, Shopping is currently your highest spending category.",
  "intent": "highest_category",
  "confidence": 0.92
}
```

The chat route is implemented as a single Flask Blueprint in `backend/app/routes/chat.py`.
Business logic lives in `backend/app/services/chat_service.py`, which keeps the module ready for OpenAI, Gemini, LangChain, vector memory, or user-personalized prompt orchestration later.

Supported chat intents:

- `total_expense`
- `highest_category`
- `spending_trend`
- `saving_advice`
- `category_advice`
- `prediction`
- `greetings`
- `unknown`

The current assistant uses lightweight NLP, SQLite expense aggregation, and temporary dictionary-backed memory. It remembers the previous category so follow-up questions like "How can I reduce that?" can refer back to the last spending category.

## ML Categorization

CSV uploads use a trained NLP classifier to categorize transaction descriptions. The model uses `TfidfVectorizer` for text features, `LabelEncoder` for category labels, and `LogisticRegression` for fast multi-class prediction.

Train the classifier from the backend folder:

```bash
python ml/train_model.py
```

Evaluate the classifier:

```bash
python ml/evaluate_model.py
```

Current held-out evaluation on the included dataset:

- Accuracy: `0.9808`
- Weighted precision: `0.9816`
- Weighted recall: `0.9808`
- Weighted F1-score: `0.9807`

Predictions below 60% confidence are treated as `Other` and highlighted in the frontend.

## AI-Based Insights

The insights system analyzes each user's expense history and returns natural-language recommendations with structured metadata:

```json
{
  "message": "You could potentially save around ₹750 per month by cutting down on Travel expenses.",
  "type": "suggestion",
  "confidence": 0.82
}
```

Insights cover:

- top spending categories
- heavy category concentration
- recurring category behavior
- month-over-month increases or decreases
- potential monthly savings

## Future Improvements

- Budget tracking and spending limits
- Mobile app
- Bank API integration
- GPT/Gemini provider adapters for richer financial conversations
- LangChain tools for structured expense queries
- Vector memory for long-term personalized financial context
- Persistent chat history per user
- PDF report export
- Advanced forecasting models

## License

This project is intended for educational and portfolio use.
