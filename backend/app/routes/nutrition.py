"""
Nutrition & Food Recommender API routes.
"""

from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from ..services.nutrition_service import NutritionService
from ..utils.decorators import role_required

nutrition_bp = Blueprint('nutrition', __name__, url_prefix='/api/nutrition')

@nutrition_bp.route('/recommendations', methods=['GET'])
@jwt_required()
@role_required('patient', 'staff', 'admin')
def get_recommendations():
    """
    Get personalized ML nutrition recommendations for current logged in patient.
    """
    current_user_id = int(get_jwt_identity())
    data, err = NutritionService.get_recommendations(current_user_id)
    if err:
        return err
    return jsonify(data), 200

@nutrition_bp.route('/foods', methods=['GET'])
@jwt_required()
def get_food_database():
    """
    Get full categorized food database.
    """
    data, err = NutritionService.get_food_database()
    if err:
        return err
    return jsonify(data), 200
