TRAINING_DATA = [
    # FOOD
    ("swiggy", "Food"), ("zomato", "Food"), ("blinkit", "Food"),
    ("zepto", "Food"), ("instamart", "Food"), ("bigbasket", "Food"),
    ("dunzo", "Food"), ("swiggy order", "Food"), ("zomato delivery", "Food"),
    ("dominos pizza", "Food"), ("mcdonalds", "Food"), ("kfc", "Food"),
    ("burger king", "Food"), ("subway sandwich", "Food"), ("pizza hut", "Food"),
    ("starbucks coffee", "Food"), ("starbucks", "Food"), ("cafe coffee day", "Food"),
    ("chaayos tea", "Food"), ("chai point", "Food"), ("barista", "Food"),
    ("restaurant dinner", "Food"), ("lunch at restaurant", "Food"),
    ("breakfast cafe", "Food"), ("coffee shop", "Food"), ("juice bar", "Food"),
    ("grocery store", "Food"), ("vegetable market", "Food"), ("fruit shop", "Food"),
    ("milk and bread", "Food"), ("bakery items", "Food"), ("haldirams", "Food"),
    ("biryani order", "Food"), ("food delivery", "Food"), ("meal order", "Food"),
    ("dining out", "Food"), ("eating out", "Food"), ("hotel food", "Food"),
    ("canteen food", "Food"), ("snacks purchase", "Food"), ("ice cream", "Food"),
    ("barbeque nation", "Food"), ("social restaurant", "Food"),
    ("paradise biryani", "Food"), ("natural ice cream", "Food"),

    # SHOPPING
    ("amazon", "Shopping"), ("flipkart", "Shopping"), ("myntra", "Shopping"),
    ("meesho", "Shopping"), ("nykaa", "Shopping"), ("ajio", "Shopping"),
    ("snapdeal", "Shopping"), ("tata cliq", "Shopping"), ("reliance digital", "Shopping"),
    ("croma electronics", "Shopping"), ("vijay sales", "Shopping"),
    ("boat earphones", "Shopping"), ("realme mobile", "Shopping"),
    ("new shoes", "Shopping"), ("shirt buy", "Shopping"), ("clothes shopping", "Shopping"),
    ("jeans purchase", "Shopping"), ("dress bought", "Shopping"),
    ("decathlon sports", "Shopping"), ("nike shoes", "Shopping"),
    ("adidas shoes", "Shopping"), ("puma shoes", "Shopping"),
    ("watches purchase", "Shopping"), ("sunglasses buy", "Shopping"),
    ("h&m clothes", "Shopping"), ("zara outfit", "Shopping"),
    ("westside shopping", "Shopping"), ("lifestyle store", "Shopping"),
    ("big bazaar", "Shopping"), ("dmart purchase", "Shopping"),
    ("home decor", "Shopping"), ("furniture buy", "Shopping"),
    ("ikea purchase", "Shopping"), ("kitchen items", "Shopping"),
    ("stationery shop", "Shopping"), ("pen notebook", "Shopping"),

    # TRAVEL
    ("uber", "Travel"), ("ola", "Travel"), ("rapido", "Travel"),
    ("petrol", "Travel"), ("fuel", "Travel"), ("diesel", "Travel"),
    ("metro", "Travel"), ("metro card recharge", "Travel"),
    ("bus ticket", "Travel"), ("auto rickshaw", "Travel"),
    ("train ticket", "Travel"), ("irctc booking", "Travel"),
    ("flight booking", "Travel"), ("indigo flight", "Travel"),
    ("air india", "Travel"), ("spicejet", "Travel"), ("goibibo", "Travel"),
    ("makemytrip", "Travel"), ("cleartrip booking", "Travel"),
    ("hotel booking", "Travel"), ("oyo rooms", "Travel"),
    ("taxi fare", "Travel"), ("cab ride", "Travel"), ("toll charge", "Travel"),
    ("parking fee", "Travel"), ("vehicle service", "Travel"),
    ("car wash", "Travel"), ("bike repair", "Travel"),
    ("redbus ticket", "Travel"), ("abhibus booking", "Travel"),

    # ENTERTAINMENT
    ("netflix", "Entertainment"), ("spotify", "Entertainment"),
    ("hotstar", "Entertainment"), ("prime", "Entertainment"),
    ("youtube", "Entertainment"), ("bookmyshow", "Entertainment"),
    ("amazon prime", "Entertainment"), ("disney hotstar", "Entertainment"),
    ("jiocinema", "Entertainment"), ("sonyliv", "Entertainment"),
    ("zee5", "Entertainment"), ("mxplayer", "Entertainment"),
    ("movie ticket", "Entertainment"), ("cinema ticket", "Entertainment"),
    ("pvr cinemas", "Entertainment"), ("inox movie", "Entertainment"),
    ("concert ticket", "Entertainment"), ("concert", "Entertainment"),
    ("live show ticket", "Entertainment"), ("comedy show", "Entertainment"),
    ("gaming recharge", "Entertainment"), ("steam games", "Entertainment"),
    ("playstation", "Entertainment"), ("xbox game", "Entertainment"),
    ("amusement park", "Entertainment"), ("wonderla ticket", "Entertainment"),
    ("escape room", "Entertainment"), ("bowling", "Entertainment"),
    ("arcade games", "Entertainment"), ("theme park", "Entertainment"),
    ("event ticket", "Entertainment"), ("music concert", "Entertainment"),
    ("standup comedy", "Entertainment"), ("ipl ticket", "Entertainment"),

    # BILLS
    ("jio", "Bills"), ("airtel", "Bills"), ("bsnl", "Bills"),
    ("vodafone", "Bills"), ("vi recharge", "Bills"),
    ("electricity", "Bills"), ("electricity bill", "Bills"),
    ("wifi", "Bills"), ("internet bill", "Bills"), ("broadband bill", "Bills"),
    ("rent", "Bills"), ("rent payment", "Bills"), ("house rent", "Bills"),
    ("water bill", "Bills"), ("gas cylinder", "Bills"), ("lpg refill", "Bills"),
    ("dth recharge", "Bills"), ("tata sky", "Bills"), ("dish tv", "Bills"),
    ("mobile recharge", "Bills"), ("postpaid bill", "Bills"),
    ("insurance premium", "Bills"), ("lic premium", "Bills"),
    ("credit card bill", "Bills"), ("emi payment", "Bills"),
    ("loan emi", "Bills"), ("society maintenance", "Bills"),
    ("property tax", "Bills"), ("municipal tax", "Bills"),

    # HEALTH
    ("pharmacy", "Health"), ("hospital", "Health"), ("doctor", "Health"),
    ("gym", "Health"), ("apollo", "Health"), ("medplus", "Health"),
    ("1mg medicines", "Health"), ("netmeds", "Health"), ("pharmeasy", "Health"),
    ("cult fit membership", "Health"), ("cult fit", "Health"),
    ("fitness membership", "Health"), ("yoga class", "Health"),
    ("gym membership", "Health"), ("protein powder", "Health"),
    ("doctor consultation", "Health"), ("clinic visit", "Health"),
    ("diagnostic test", "Health"), ("blood test", "Health"),
    ("dental clinic", "Health"), ("eye checkup", "Health"),
    ("health checkup", "Health"), ("hospital bill", "Health"),
    ("medicine purchase", "Health"), ("health insurance", "Health"),
    ("physiotherapy", "Health"), ("therapy session", "Health"),
    ("ayurveda treatment", "Health"), ("spa massage", "Health"),

    # EDUCATION
    ("udemy", "Education"), ("coursera", "Education"), ("college", "Education"),
    ("school", "Education"), ("tuition", "Education"), ("coaching", "Education"),
    ("college fees", "Education"), ("school fees", "Education"),
    ("exam fees", "Education"), ("course purchase", "Education"),
    ("workshop registration", "Education"), ("seminar fee", "Education"),
    ("books stationery", "Education"), ("textbook purchase", "Education"),
    ("unacademy subscription", "Education"), ("byju subscription", "Education"),
    ("whitehat jr", "Education"), ("skillshare", "Education"),
    ("linkedin learning", "Education"), ("nptel course", "Education"),
    ("certification exam", "Education"), ("ielts fee", "Education"),
    ("upsc coaching", "Education"), ("gate coaching", "Education"),
]


def train_category_model():
    from sklearn.pipeline import Pipeline
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.linear_model import LogisticRegression
    import joblib, os

    texts = [t for t, _ in TRAINING_DATA]
    labels = [l for _, l in TRAINING_DATA]

    model = Pipeline([
        (
            "tfidf",
            TfidfVectorizer(
                ngram_range=(1, 2),
                lowercase=True,
                sublinear_tf=True,
                min_df=1,
            ),
        ),
        ("clf", LogisticRegression(max_iter=1000))
    ])
    model.fit(texts, labels)

    save_path = os.path.join(os.path.dirname(__file__), "models", "category_model.pkl")
    os.makedirs(os.path.dirname(save_path), exist_ok=True)
    joblib.dump(model, save_path)
    return model


def load_category_model():
    import joblib, os
    path = os.path.join(os.path.dirname(__file__), "models", "category_model.pkl")
    if not os.path.exists(path):
        return train_category_model()
    return joblib.load(path)


def predict_category(title: str) -> dict:
    """
    Returns {"category": "Food", "confidence": 0.87}
    If confidence < 0.22 returns {"category": None, "confidence": 0.0}
    """
    model = load_category_model()
    proba = model.predict_proba([title.lower()])[0]
    max_prob = float(max(proba))
    if max_prob < 0.22:
        return {"category": None, "confidence": 0.0}
    category = str(model.classes_[proba.argmax()])
    return {"category": category, "confidence": round(max_prob, 2)}
