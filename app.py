from flask import Flask, render_template, jsonify, request
from flask_cors import CORS
import pandas as pd
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
import json

app = Flask(__name__)
CORS(app)

# Global variables to store model and scaler
global_model = None
global_scaler = None
global_feature_names = None
global_categories = None

# Helper function to extract category name from JSON string
def extract_category_name(cat_json_str):
    """Extract the 'name' field from category JSON string"""
    try:
        cat_dict = json.loads(str(cat_json_str))
        # Use the parent_name for broader category grouping, or name if parent not exists
        return cat_dict.get('parent_name', cat_dict.get('name', 'Unknown')).strip().lower().replace(' ', '_')
    except:
        return 'unknown'

# Load and process data
def load_and_analyze_data():
    global global_model, global_scaler, global_feature_names, global_categories
    
    # Read CSV
    ks = pd.read_csv("ks.csv")
    
    # Parse category JSON to extract readable names
    ks['category_clean'] = ks['category'].apply(extract_category_name)
    
    # Remove non-final states
    ks = ks[~ks['state'].isin(['live', 'canceled', 'suspended'])].copy()
    
    # Calculate success rate
    success_count = (ks['state'] == 'successful').sum()
    total_count = len(ks)
    success_rate = (success_count / total_count) * 100
    
    # Goal analysis
    successful_goals = ks[ks['state'] == 'successful']['goal'].mean()
    failed_goals = ks[ks['state'] == 'failed']['goal'].mean()
    
    # Funding analysis
    successful_pledged = ks[ks['state'] == 'successful']['usd_pledged'].mean()
    failed_pledged = ks[ks['state'] == 'failed']['usd_pledged'].mean()
    
    # Category analysis using parsed category names
    category_success = ks.groupby('category_clean').agg({
        'state': lambda x: ((x == 'successful').sum() / len(x) * 100) if len(x) > 0 else 0,
        'goal': 'mean',
        'usd_pledged': 'mean'
    }).round(2)
    category_success.columns = ['success_rate', 'avg_goal', 'avg_pledged']
    category_success = category_success.sort_values('success_rate', ascending=False)
    
    # Convert to dict with proper category name formatting
    category_dict = {
        'success_rate': {},
        'avg_goal': {},
        'avg_pledged': {}
    }
    
    for cat_name, row in category_success.iterrows():
        clean_cat = str(cat_name).strip().lower().replace(' ', '_')
        category_dict['success_rate'][f'is_{clean_cat}'] = float(row['success_rate'])
        category_dict['avg_goal'][f'is_{clean_cat}'] = float(row['avg_goal'])
        category_dict['avg_pledged'][f'is_{clean_cat}'] = float(row['avg_pledged'])
    
    # Create feature set for modeling
    ks['is_successful'] = (ks['state'] == 'successful').astype(int)
    
    # Create category dummy variables using parsed category names
    category_dummies = pd.get_dummies(ks['category_clean'], prefix='is')
    global_categories = [col.replace('is_', '') for col in category_dummies.columns]
    
    ks_model = pd.concat([ks[['backers_count', 'goal', 'usd_pledged', 'staff_pick', 'is_successful']], 
                          category_dummies], axis=1)
    
    # Fill NaN values
    ks_model = ks_model.fillna(0)
    
    # Model training
    X = ks_model.drop('is_successful', axis=1)
    y = ks_model['is_successful']
    global_feature_names = X.columns.tolist()
    
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    global_scaler = StandardScaler()
    X_train_scaled = global_scaler.fit_transform(X_train)
    X_test_scaled = global_scaler.transform(X_test)
    
    global_model = LogisticRegression(max_iter=1000, random_state=42)
    global_model.fit(X_train_scaled, y_train)
    
    accuracy = global_model.score(X_test_scaled, y_test)
    mse = np.mean((y_test - global_model.predict(X_test_scaled))**2)
    
    return {
        'success_rate': float(success_rate),
        'total_projects': int(total_count),
        'successful_projects': int(success_count),
        'successful_avg_goal': float(successful_goals),
        'failed_avg_goal': float(failed_goals),
        'successful_avg_pledged': float(successful_pledged),
        'failed_avg_pledged': float(failed_pledged),
        'category_stats': category_dict,
        'model_accuracy': float(accuracy),
        'model_mse': float(mse),
        'categories': global_categories
    }

# Cache the analysis
analysis_data = load_and_analyze_data()
print("Available categories:", global_categories)
print("Total categories:", len(global_categories))

@app.route('/')
def index():
    return render_template('home.html')

@app.route('/dashboard')
def dashboard():
    return render_template('dashboard.html')

@app.route('/prediction')
def prediction_page():
    return render_template('prediction.html')

@app.route('/api/analysis')
def get_analysis():
    return jsonify(analysis_data)

@app.route('/api/category-stats')
def get_category_stats():
    category_data = analysis_data['category_stats']
    return jsonify(category_data)

@app.route('/api/predict', methods=['POST'])
def predict():
    try:
        data = request.json
        
        # Conversion rate (sample)
        INR_TO_USD = 1 / 50
        
        # Extract input data (in INR) and convert to USD for model
        backers_count = float(data.get('backers_count', 0))
        goal_inr = float(data.get('goal', 0))
        usd_pledged_inr = float(data.get('usd_pledged', 0))
        staff_pick = int(data.get('staff_pick', 0))
        category = data.get('category', '').strip().lower()
        
        # Validate inputs
        if backers_count < 0 or goal_inr <= 0 or usd_pledged_inr < 0:
            return jsonify({'error': 'Invalid input values'}), 400
        
        if not category or category not in global_categories:
            return jsonify({'error': f'Invalid category. Available: {global_categories}'}), 400
        
        # Convert INR to USD for model prediction
        goal = goal_inr * INR_TO_USD
        usd_pledged = usd_pledged_inr * INR_TO_USD
        
        # Create feature array matching the model's expected features
        features = [backers_count, goal, usd_pledged, staff_pick]
        
        # Add category dummy variables in exact order
        for cat in global_categories:
            features.append(1 if cat == category else 0)
        
        # Convert to numpy array and reshape
        features_array = np.array(features).reshape(1, -1)
        
        # Verify feature array length matches model
        if features_array.shape[1] != len(global_feature_names):
            return jsonify({'error': f'Feature mismatch: expected {len(global_feature_names)}, got {features_array.shape[1]}'}), 400
        
        # Scale features
        features_scaled = global_scaler.transform(features_array)
        
        # Make prediction
        prediction = global_model.predict(features_scaled)[0]
        probability = global_model.predict_proba(features_scaled)[0]
        
        success_probability = float(probability[1]) * 100
        
        # Determine funding ratio
        funding_ratio = (usd_pledged / goal * 100) if goal > 0 else 0
        
        # Generate detailed recommendation
        if success_probability >= 80:
            recommendation = "Excellent! Your project has a very high chance of success. ✅"
            status = "HIGHLY LIKELY TO SUCCEED"
        elif success_probability >= 70:
            recommendation = "Good! Your project shows strong indicators for success. 👍"
            status = "LIKELY TO SUCCEED"
        elif success_probability >= 50:
            recommendation = "Moderate chance. Consider increasing backer engagement. 📊"
            status = "MODERATE SUCCESS CHANCE"
        elif success_probability >= 30:
            recommendation = "Lower chance. Consider adjusting goals or marketing strategy. 🎯"
            status = "LOWER SUCCESS CHANCE"
        else:
            recommendation = "Very low chance. Significant strategy changes recommended. ⚠️"
            status = "HIGH RISK"
        
        return jsonify({
            'success': bool(prediction == 1),
            'success_probability': float(probability[1]) * 100,
            'failure_probability': float(probability[0]) * 100,
            'message': f"{success_probability:.1f}% chance of success!",
            'status': status,
            'recommendation': recommendation,
            'backers_count': int(backers_count),
            'goal_inr': float(goal_inr),
            'pledged_inr': float(usd_pledged_inr),
            'funding_ratio': float(funding_ratio),
            'category': category
        })
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e), 'details': 'Check server logs'}), 400

if __name__ == '__main__':
    app.run(debug=True, port=5000)
